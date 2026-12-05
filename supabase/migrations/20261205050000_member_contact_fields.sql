-- More profile fields: messaging IDs, website, languages, segments, experience.
-- Messaging numbers follow the member's phone visibility; Teams and Skype
-- (usually an e-mail address) follow the e-mail visibility.

alter table public.members
  add column whatsapp text check (whatsapp is null or length(whatsapp) <= 40),
  add column telegram text check (telegram is null or length(telegram) <= 60),
  add column wechat text check (wechat is null or length(wechat) <= 60),
  add column signal text check (signal is null or length(signal) <= 40),
  add column teams text check (teams is null or length(teams) <= 120),
  add column skype text check (skype is null or length(skype) <= 120),
  add column website_url text check (website_url is null or (length(website_url) <= 200 and website_url ~* '^https?://')),
  add column office_address text check (office_address is null or length(office_address) <= 300),
  add column languages text[] not null default '{}' check (cardinality(languages) <= 12),
  add column segments text[] not null default '{}' check (cardinality(segments) <= 20),
  add column in_shipping_since int check (in_shipping_since is null or in_shipping_since between 1950 and 2100),
  add column preferred_contact text check (preferred_contact is null or preferred_contact in
    ('email', 'phone', 'mobile', 'whatsapp', 'telegram', 'wechat', 'signal', 'teams', 'skype'));

grant update (whatsapp, telegram, wechat, signal, teams, skype, website_url, office_address,
              languages, segments, in_shipping_since, preferred_contact) on public.members to authenticated;

drop function public.search_members(text, text, text, uuid, int, int);

create function public.search_members(
  p_query text default null,
  p_city text default null,
  p_area text default null,
  p_member_id uuid default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  member_id uuid,
  first_name text,
  last_name text,
  photo_path text,
  city text,
  country text,
  email text,
  phone text,
  mobile text,
  bio text,
  linkedin_url text,
  company_id uuid,
  company_name text,
  company_city text,
  title text,
  areas text[],
  headline text,
  whatsapp text,
  telegram text,
  wechat text,
  signal text,
  teams text,
  skype text,
  website_url text,
  office_address text,
  languages text[],
  segments text[],
  in_shipping_since int,
  preferred_contact text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_admin boolean := private.is_admin();
  v_q text := nullif(public.normalize_search(p_query), '');
  v_city text := nullif(public.normalize_search(p_city), '');
  v_area text := nullif(public.normalize_search(p_area), '');
begin
  if not private.is_active_member() then
    raise exception 'Only active members can search the directory' using errcode = '42501';
  end if;

  return query
  with base as (
    select m.*, a.company_id as c_id, a.title as a_title, c.name as c_name, c.city as c_city
    from public.members m
    left join public.affiliations a on a.member_id = m.id and a.is_primary
    left join public.companies c on c.id = a.company_id
    where (m.is_listed or v_admin)
      and (p_member_id is null or m.id = p_member_id)
  ),
  with_areas as (
    select b.*,
      coalesce((
        select array_agg(distinct ar.name order by ar.name)
        from public.activity_areas ar
        where ar.id in (
          select maa.area_id from public.member_activity_areas maa where maa.member_id = b.id
          union
          select caa.area_id from public.company_activity_areas caa where caa.company_id = b.c_id
        )
      ), '{}') as area_names,
      coalesce((
        select array_agg(ar.slug)
        from public.activity_areas ar
        where ar.id in (
          select maa.area_id from public.member_activity_areas maa where maa.member_id = b.id
          union
          select caa.area_id from public.company_activity_areas caa where caa.company_id = b.c_id
        )
      ), '{}') as area_slugs
    from base b
  )
  select w.id, w.first_name, w.last_name, w.photo_path, w.city, w.country,
    case when v_admin or w.email_visibility = 'members' then w.email end,
    case when v_admin or w.phone_visibility = 'members' then w.phone end,
    case when v_admin or w.phone_visibility = 'members' then w.mobile end,
    w.bio, w.linkedin_url, w.c_id, w.c_name, w.c_city, w.a_title, w.area_names,
    w.headline,
    case when v_admin or w.phone_visibility = 'members' then w.whatsapp end,
    case when v_admin or w.phone_visibility = 'members' then w.telegram end,
    case when v_admin or w.phone_visibility = 'members' then w.wechat end,
    case when v_admin or w.phone_visibility = 'members' then w.signal end,
    case when v_admin or w.email_visibility = 'members' then w.teams end,
    case when v_admin or w.email_visibility = 'members' then w.skype end,
    w.website_url, w.office_address, w.languages, w.segments, w.in_shipping_since, w.preferred_contact
  from with_areas w
  where (v_city is null
         or public.normalize_search(w.city) like '%' || v_city || '%'
         or public.normalize_search(w.c_city) like '%' || v_city || '%')
    and (v_area is null
         or exists (select 1 from unnest(w.area_slugs) s where public.normalize_search(s) like '%' || v_area || '%')
         or exists (select 1 from unnest(w.area_names) n where public.normalize_search(n) like '%' || v_area || '%')
         or exists (select 1 from unnest(w.segments) g where public.normalize_search(g) like '%' || v_area || '%'))
    and (v_q is null
         or public.normalize_search(w.first_name || ' ' || w.last_name) like '%' || v_q || '%'
         or public.normalize_search(w.c_name) like '%' || v_q || '%'
         or public.normalize_search(w.a_title) like '%' || v_q || '%'
         or public.normalize_search(w.headline) like '%' || v_q || '%'
         or public.normalize_search(w.bio) like '%' || v_q || '%'
         or public.normalize_search(array_to_string(w.segments, ' ')) like '%' || v_q || '%'
         or public.normalize_search(array_to_string(w.languages, ' ')) like '%' || v_q || '%')
  order by w.last_name, w.first_name
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

revoke execute on function public.search_members(text, text, text, uuid, int, int) from public, anon;
grant execute on function public.search_members(text, text, text, uuid, int, int) to authenticated;
