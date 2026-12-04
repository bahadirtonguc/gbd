-- Self-service member accounts.
-- A member signs up with the e-mail address on their member record. Once that
-- address is confirmed, the account is linked to the record. Accounts whose
-- e-mail matches no member stay unlinked and can see nothing.
-- Admin accounts are separate: listed in public.admins, no member record needed.

create or replace function private.link_member_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and new.email is not null
     and not exists (select 1 from public.members where user_id = new.id) then
    update public.members
    set user_id = new.id
    where lower(email) = lower(new.email) and user_id is null;
  end if;
  return new;
end;
$$;

create trigger link_member_on_confirm
  after insert or update of email_confirmed_at, email on auth.users
  for each row execute function private.link_member_account();

-- Called by the portal after sign-in, for accounts confirmed before their
-- member record was imported. Returns the caller's member id, or null.
create or replace function public.link_my_member()
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_member uuid;
begin
  if v_uid is null then
    return null;
  end if;
  select id into v_member from public.members where user_id = v_uid;
  if v_member is not null then
    return v_member;
  end if;
  select email into v_email from auth.users where id = v_uid and email_confirmed_at is not null;
  if v_email is null then
    return null;
  end if;
  update public.members set user_id = v_uid
  where lower(email) = lower(v_email) and user_id is null
  returning id into v_member;
  return v_member;
end;
$$;

revoke execute on function public.link_my_member() from public, anon;
grant execute on function public.link_my_member() to authenticated;

-- What the signed-in user is: admin, linked member (and whether active), or neither.
create or replace function public.my_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'is_admin', private.is_admin(),
    'member_id', private.current_member_id(),
    'is_active_member', exists (
      select 1 from public.members m
      join public.memberships ms on ms.member_id = m.id
      where m.user_id = (select auth.uid()) and ms.status = 'active'
    )
  );
$$;

revoke execute on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;
