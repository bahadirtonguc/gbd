-- Birthdays (greeting on the member's dashboard, optional list for others)
-- and a public digital business card behind an unguessable token (QR code).

create extension if not exists pgcrypto with schema extensions;

alter table public.members
  add column birth_date date check (birth_date is null or birth_date >= '1920-01-01'),
  add column birthday_visible boolean not null default false,
  add column card_enabled boolean not null default false,
  add column card_fields text[] not null default '{}' check (card_fields <@ array[
    'photo', 'email', 'mobile', 'phone', 'whatsapp', 'telegram', 'wechat', 'signal', 'teams', 'skype',
    'linkedin', 'website', 'office_address', 'bio']::text[]),
  add column card_token text unique
    default translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/', '-_');

update public.members set card_token = translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/', '-_')
where card_token is null;
alter table public.members alter column card_token set not null;

grant update (birth_date, birthday_visible, card_enabled, card_fields) on public.members to authenticated;

-- A new token makes old QR codes stop working.
create or replace function public.regenerate_card_token()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v text := translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/', '-_');
begin
  update public.members set card_token = v where id = private.current_member_id();
  if not found then
    raise exception 'No member record for this account';
  end if;
  return v;
end;
$$;
revoke execute on function public.regenerate_card_token() from public, anon;
grant execute on function public.regenerate_card_token() to authenticated;

-- The public card: only what the member chose to show. Anyone with the link.
create or replace function public.public_card(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'first_name', m.first_name,
    'last_name', m.last_name,
    'headline', m.headline,
    'city', m.city,
    'company', c.name,
    'title', a.title,
    'gbd_member', exists (select 1 from public.memberships ms where ms.member_id = m.id and ms.status = 'active'),
    'photo_path', case when 'photo' = any(m.card_fields) then m.photo_path end,
    'email', case when 'email' = any(m.card_fields) then m.email end,
    'mobile', case when 'mobile' = any(m.card_fields) then m.mobile end,
    'phone', case when 'phone' = any(m.card_fields) then m.phone end,
    'whatsapp', case when 'whatsapp' = any(m.card_fields) then m.whatsapp end,
    'telegram', case when 'telegram' = any(m.card_fields) then m.telegram end,
    'wechat', case when 'wechat' = any(m.card_fields) then m.wechat end,
    'signal', case when 'signal' = any(m.card_fields) then m.signal end,
    'teams', case when 'teams' = any(m.card_fields) then m.teams end,
    'skype', case when 'skype' = any(m.card_fields) then m.skype end,
    'linkedin_url', case when 'linkedin' = any(m.card_fields) then m.linkedin_url end,
    'website_url', case when 'website' = any(m.card_fields) then m.website_url end,
    'office_address', case when 'office_address' = any(m.card_fields) then m.office_address end,
    'bio', case when 'bio' = any(m.card_fields) then m.bio end
  ))
  from public.members m
  left join public.affiliations a on a.member_id = m.id and a.is_primary
  left join public.companies c on c.id = a.company_id
  where m.card_token = p_token and m.card_enabled
  limit 1;
$$;
revoke execute on function public.public_card(text) from public;
grant execute on function public.public_card(text) to anon, authenticated;

-- Anyone may read a photo the member put on their public card.
create or replace function private.is_public_card_photo(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where m.photo_path = p_name and m.card_enabled and 'photo' = any(m.card_fields)
  );
$$;
grant execute on function private.is_public_card_photo(text) to anon, authenticated;
grant usage on schema private to anon;

create policy member_photos_public_card on storage.objects for select to anon, authenticated
  using (bucket_id = 'member-photos' and (select private.is_public_card_photo(name)));

-- Members whose birthday is today (Istanbul time). Members see themselves and
-- those who chose to share; admins see everyone. 29 February counts on
-- 28 February in other years.
create or replace function public.birthdays_today()
returns table (member_id uuid, first_name text, last_name text, photo_path text, company_name text, is_me boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_admin boolean := private.is_admin();
  v_me uuid := private.current_member_id();
  v_leap boolean := extract(day from (date_trunc('year', v_today) + interval '2 months' - interval '1 day')) = 29;
begin
  if not (private.is_active_member() or v_me is not null) then
    return;
  end if;
  return query
  select m.id, m.first_name, m.last_name, m.photo_path, c.name, m.id = v_me
  from public.members m
  left join public.affiliations a on a.member_id = m.id and a.is_primary
  left join public.companies c on c.id = a.company_id
  where m.birth_date is not null
    and (
      (extract(month from m.birth_date) = extract(month from v_today) and extract(day from m.birth_date) = extract(day from v_today))
      or (not v_leap and extract(month from m.birth_date) = 2 and extract(day from m.birth_date) = 29
          and extract(month from v_today) = 2 and extract(day from v_today) = 28)
    )
    and (m.id = v_me or v_admin or (private.is_active_member() and m.birthday_visible and m.is_listed))
  order by m.last_name, m.first_name;
end;
$$;
revoke execute on function public.birthdays_today() from public, anon;
grant execute on function public.birthdays_today() to authenticated;
