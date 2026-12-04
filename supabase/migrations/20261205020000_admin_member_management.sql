-- Admins add a single member by hand and change membership status.
-- Deleting a member is a plain DELETE on public.members (admins only, via RLS);
-- affiliations, memberships and activity areas go with it (ON DELETE CASCADE).

create or replace function public.admin_add_member(p jsonb)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_first text := private.clean(p ->> 'first_name');
  v_last text := private.clean(p ->> 'last_name');
  v_email text := lower(private.clean(p ->> 'email'));
  v_no text := private.clean(p ->> 'membership_number');
  v_company text := private.clean(p ->> 'company');
  v_status text := coalesce(private.clean(p ->> 'status'), 'active');
  v_member uuid;
  v_company_id uuid;
  v_user uuid;
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if v_first is null or v_last is null then
    raise exception 'First and last name are required';
  end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'The e-mail address is not valid';
  end if;
  if v_email is not null and exists (select 1 from public.members where lower(email) = v_email) then
    raise exception 'A member with this e-mail already exists';
  end if;
  if v_no is not null and (exists (select 1 from public.members where external_ref = v_no)
                           or exists (select 1 from public.memberships where membership_number = v_no)) then
    raise exception 'Membership number % is already in use', v_no;
  end if;
  if v_status not in ('pending', 'active', 'suspended', 'ended') then
    raise exception 'Unknown status %', v_status;
  end if;

  insert into public.members (first_name, last_name, email, phone, mobile, city, external_ref)
  values (v_first, v_last, v_email, private.clean(p ->> 'phone'), private.clean(p ->> 'mobile'),
          private.clean(p ->> 'city'), v_no)
  returning id into v_member;

  insert into public.memberships (member_id, membership_number, status, start_date)
  values (v_member, v_no, v_status, current_date);

  if v_company is not null then
    select id into v_company_id from public.companies
    where public.normalize_search(name) = public.normalize_search(v_company)
    order by created_at limit 1;
    if v_company_id is null then
      insert into public.companies (name, city) values (v_company, private.clean(p ->> 'city'))
      returning id into v_company_id;
    end if;
    insert into public.affiliations (member_id, company_id, title, is_primary)
    values (v_member, v_company_id, private.clean(p ->> 'title'), true);
  end if;

  -- Someone may already have an account with this e-mail: link it now.
  if v_email is not null then
    select u.id into v_user from auth.users u
    where lower(u.email) = v_email and u.email_confirmed_at is not null
      and not exists (select 1 from public.members m where m.user_id = u.id);
    if v_user is not null then
      update public.members set user_id = v_user where id = v_member;
    end if;
  end if;

  return v_member;
end;
$$;

revoke execute on function public.admin_add_member(jsonb) from public, anon;
grant execute on function public.admin_add_member(jsonb) to authenticated;

create or replace function public.admin_set_membership_status(p_member_id uuid, p_status text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_status not in ('pending', 'active', 'suspended', 'ended') then
    raise exception 'Unknown status %', p_status;
  end if;
  update public.memberships
  set status = p_status,
      end_date = case when p_status = 'ended' then current_date else null end
  where member_id = p_member_id;
  if not found then
    insert into public.memberships (member_id, membership_number, status, start_date)
    select id, external_ref, p_status, current_date from public.members where id = p_member_id;
  end if;
end;
$$;

revoke execute on function public.admin_set_membership_status(uuid, text) from public, anon;
grant execute on function public.admin_set_membership_status(uuid, text) to authenticated;
