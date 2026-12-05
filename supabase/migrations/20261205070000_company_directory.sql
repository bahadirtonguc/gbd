-- Company directory: members link themselves to companies (GBD admin approves),
-- suggest new companies, and company managers keep the company page up to date.

-- ---------------------------------------------------------------------------
-- Companies: type, approval state for member suggestions.
-- ---------------------------------------------------------------------------
alter table public.companies
  add column types text[] not null default '{}' check (cardinality(types) <= 8),
  add column status text not null default 'approved' check (status in ('pending', 'approved')),
  add column suggested_by uuid references public.members (id) on delete set null,
  add column linkedin_url text check (linkedin_url is null or linkedin_url ~* '^https?://');

drop policy companies_read on public.companies;
create policy companies_read on public.companies for select to authenticated
  using ((select private.is_active_member()) and (status = 'approved' or suggested_by = (select private.current_member_id()))
         or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Affiliations: a member's request waits for a GBD admin. A pending or
-- rejected link is never primary, so every query that reads a member's
-- current company (a.is_primary) only sees approved links.
-- ---------------------------------------------------------------------------
alter table public.affiliations
  add column status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  add column wants_primary boolean not null default false,
  add column requested_at timestamptz,
  add column reviewed_at timestamptz,
  add column reviewed_by uuid references auth.users (id) on delete set null,
  add column review_note text check (review_note is null or length(review_note) <= 300),
  add constraint only_approved_primary check (status = 'approved' or not is_primary);

create unique index affiliations_one_open_link on public.affiliations (member_id, company_id)
  where status <> 'rejected' and end_date is null;

drop policy affiliations_read on public.affiliations;
drop policy affiliations_write on public.affiliations;
create policy affiliations_read on public.affiliations for select to authenticated
  using ((status = 'approved' and (select private.is_active_member()))
         or member_id = (select private.current_member_id())
         or (select private.is_admin()));
create policy affiliations_admin on public.affiliations for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
-- Members change their own links only through the functions below, except
-- withdrawing a request that is still pending.
create policy affiliations_withdraw on public.affiliations for delete to authenticated
  using (member_id = (select private.current_member_id()) and status <> 'approved');

-- ---------------------------------------------------------------------------
-- Company managers, appointed by GBD admins.
-- ---------------------------------------------------------------------------
create table public.company_managers (
  company_id uuid not null references public.companies (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (company_id, member_id)
);
create index company_managers_member_idx on public.company_managers (member_id);
alter table public.company_managers enable row level security;
create policy company_managers_read on public.company_managers for select to authenticated
  using ((select private.is_active_member()));
create policy company_managers_admin on public.company_managers for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create or replace function private.can_manage_company(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin() or exists (
    select 1 from public.company_managers cm
    where cm.company_id = p_company_id and cm.member_id = private.current_member_id()
  );
$$;
grant execute on function private.can_manage_company(uuid) to authenticated;

-- Company logos: members can see them; managers and admins upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('company-logos', 'company-logos', false, 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

create or replace function private.logo_company(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(p_name, '/', 1)::uuid end;
$$;
grant execute on function private.logo_company(text) to authenticated;

create policy company_logos_read on storage.objects for select to authenticated
  using (bucket_id = 'company-logos' and (select private.is_active_member()));
create policy company_logos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'company-logos' and private.can_manage_company(private.logo_company(name)));
create policy company_logos_update on storage.objects for update to authenticated
  using (bucket_id = 'company-logos' and private.can_manage_company(private.logo_company(name)));
create policy company_logos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'company-logos' and private.can_manage_company(private.logo_company(name)));

-- ---------------------------------------------------------------------------
-- Member actions.
-- ---------------------------------------------------------------------------

-- Ask to be linked to an existing company.
create or replace function public.request_affiliation(p_company_id uuid, p_title text default null,
  p_start_date date default null, p_current boolean default true)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.current_member_id();
  v_id uuid;
begin
  if v_me is null then
    raise exception 'No member record for this account';
  end if;
  if not exists (select 1 from public.companies c where c.id = p_company_id
                 and (c.status = 'approved' or c.suggested_by = v_me)) then
    raise exception 'Unknown company';
  end if;
  if exists (select 1 from public.affiliations a where a.member_id = v_me and a.company_id = p_company_id
             and a.status <> 'rejected' and a.end_date is null) then
    raise exception 'You are already linked to this company, or a request is waiting';
  end if;
  insert into public.affiliations (member_id, company_id, title, start_date, status, wants_primary, requested_at)
  values (v_me, p_company_id, private.clean(p_title), p_start_date, 'pending', coalesce(p_current, true), now())
  returning id into v_id;
  return v_id;
end;
$$;

-- Suggest a company that is not in the directory yet, and ask to be linked.
create or replace function public.suggest_company(p jsonb)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.current_member_id();
  v_name text := private.clean(p ->> 'name');
  v_web text := private.clean(p ->> 'website');
  v_company uuid;
begin
  if v_me is null then
    raise exception 'No member record for this account';
  end if;
  if v_name is null or length(v_name) < 2 then
    raise exception 'Enter the company name';
  end if;
  if v_web is not null and v_web !~* '^https?://' then
    v_web := 'https://' || v_web;
  end if;
  if exists (select 1 from public.companies c where public.normalize_search(c.name) = public.normalize_search(v_name)) then
    raise exception 'A company with this name is already in the directory. Search for it and choose it from the list.';
  end if;
  insert into public.companies (name, city, website, types, status, suggested_by)
  values (v_name, private.clean(p ->> 'city'), v_web,
          coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'types', '[]')) x), '{}'),
          'pending', v_me)
  returning id into v_company;
  perform public.request_affiliation(v_company, p ->> 'title', nullif(p ->> 'start_date', '')::date, true);
  return v_company;
end;
$$;

-- Change the title or dates of one of my links, or mark that I left.
create or replace function public.update_my_affiliation(p_id uuid, p_title text, p_start_date date, p_end_date date)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_end_date is not null and p_start_date is not null and p_end_date < p_start_date then
    raise exception 'The end date is before the start date';
  end if;
  update public.affiliations
  set title = private.clean(p_title),
      start_date = p_start_date,
      end_date = p_end_date,
      is_primary = case when p_end_date is not null then false else is_primary end
  where id = p_id and member_id = private.current_member_id();
  if not found then
    raise exception 'Link not found';
  end if;
end;
$$;

-- Make an approved, current link my current (primary) company.
create or replace function public.set_my_primary_affiliation(p_id uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.current_member_id();
begin
  if not exists (select 1 from public.affiliations where id = p_id and member_id = v_me
                 and status = 'approved' and end_date is null) then
    raise exception 'Only an approved, current company can be your main company';
  end if;
  update public.affiliations set is_primary = false where member_id = v_me and is_primary and id <> p_id;
  update public.affiliations set is_primary = true where id = p_id;
end;
$$;

-- Company managers (and admins) edit the company page.
create or replace function public.update_company(p_company_id uuid, p jsonb)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_web text := private.clean(p ->> 'website');
  v_li text := private.clean(p ->> 'linkedin_url');
begin
  if not private.can_manage_company(p_company_id) then
    raise exception 'Only company managers and GBD admins can edit this company' using errcode = '42501';
  end if;
  if private.clean(p ->> 'name') is null then
    raise exception 'The company name is required';
  end if;
  if v_web is not null and v_web !~* '^https?://' then v_web := 'https://' || v_web; end if;
  if v_li is not null and v_li !~* '^https?://' then
    raise exception 'The LinkedIn address must start with https://';
  end if;
  update public.companies set
    name = private.clean(p ->> 'name'),
    legal_name = private.clean(p ->> 'legal_name'),
    description = private.clean(p ->> 'description'),
    address = private.clean(p ->> 'address'),
    city = private.clean(p ->> 'city'),
    country = coalesce(private.clean(p ->> 'country'), 'Turkey'),
    phone = private.clean(p ->> 'phone'),
    email = lower(private.clean(p ->> 'email')),
    website = v_web,
    linkedin_url = v_li,
    types = coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'types', '[]')) x), '{}'),
    logo_path = case when p ? 'logo_path' then private.clean(p ->> 'logo_path') else logo_path end,
    updated_at = now()
  where id = p_company_id;
  if p ? 'areas' then
    delete from public.company_activity_areas where company_id = p_company_id;
    insert into public.company_activity_areas (company_id, area_id)
    select p_company_id, x::smallint from jsonb_array_elements_text(p -> 'areas') x
    on conflict do nothing;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Directory reads.
-- ---------------------------------------------------------------------------
create or replace function public.search_companies(p_query text default null, p_city text default null,
  p_type text default null, p_area text default null)
returns table (id uuid, name text, city text, types text[], logo_path text, website text, members int, areas text[])
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := nullif(public.normalize_search(p_query), '');
  v_city text := nullif(public.normalize_search(p_city), '');
begin
  if not private.is_active_member() then
    raise exception 'Only active members can see the company directory' using errcode = '42501';
  end if;
  return query
  select c.id, c.name, c.city, c.types, c.logo_path, c.website,
    (select count(*)::int from public.affiliations a join public.members m on m.id = a.member_id
      where a.company_id = c.id and a.status = 'approved' and a.end_date is null and m.is_listed),
    coalesce((select array_agg(ar.name order by ar.sort_order) from public.company_activity_areas ca
      join public.activity_areas ar on ar.id = ca.area_id where ca.company_id = c.id), '{}')
  from public.companies c
  where c.status = 'approved'
    and (v_q is null or public.normalize_search(c.name) like '%' || v_q || '%'
         or public.normalize_search(c.legal_name) like '%' || v_q || '%')
    and (v_city is null or public.normalize_search(c.city) like '%' || v_city || '%')
    and (p_type is null or p_type = any(c.types))
    and (p_area is null or exists (select 1 from public.company_activity_areas ca join public.activity_areas ar
         on ar.id = ca.area_id where ca.company_id = c.id and ar.slug = p_area))
  order by c.name
  limit 500;
end;
$$;

create or replace function public.company_profile(p_company_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  if not private.is_active_member() then
    raise exception 'Only active members can see the company directory' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'company', to_jsonb(c) - 'tax_number' - 'external_ref' - 'suggested_by',
    'areas', coalesce((select jsonb_agg(ca.area_id) from public.company_activity_areas ca where ca.company_id = c.id), '[]'),
    'area_names', coalesce((select jsonb_agg(ar.name order by ar.sort_order) from public.company_activity_areas ca
                    join public.activity_areas ar on ar.id = ca.area_id where ca.company_id = c.id), '[]'),
    'can_edit', private.can_manage_company(c.id),
    'managers', coalesce((select jsonb_agg(cm.member_id) from public.company_managers cm where cm.company_id = c.id), '[]'),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('member_id', m.id, 'first_name', m.first_name, 'last_name', m.last_name,
               'photo_path', m.photo_path, 'title', a.title, 'headline', m.headline, 'current', a.end_date is null)
             order by a.end_date is not null, m.last_name, m.first_name)
      from public.affiliations a join public.members m on m.id = a.member_id
      where a.company_id = c.id and a.status = 'approved' and (m.is_listed or private.is_admin())), '[]')
  ) into v
  from public.companies c
  where c.id = p_company_id and (c.status = 'approved' or private.is_admin());
  return v;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin review.
-- ---------------------------------------------------------------------------
create or replace function public.admin_review_affiliation(p_id uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_a public.affiliations;
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  select * into v_a from public.affiliations where id = p_id;
  if not found then
    raise exception 'Request not found';
  end if;
  if p_approve then
    -- A suggested company is approved together with its first link.
    update public.companies set status = 'approved' where id = v_a.company_id and status = 'pending';
    if v_a.wants_primary and v_a.end_date is null then
      update public.affiliations set is_primary = false where member_id = v_a.member_id and is_primary;
    end if;
    update public.affiliations set status = 'approved', is_primary = (v_a.wants_primary and v_a.end_date is null),
      reviewed_at = now(), reviewed_by = auth.uid(), review_note = private.clean(p_note)
    where id = p_id;
  else
    update public.affiliations set status = 'rejected', is_primary = false,
      reviewed_at = now(), reviewed_by = auth.uid(), review_note = private.clean(p_note)
    where id = p_id;
  end if;
end;
$$;

-- Move everything from one company record into another, then delete it.
create or replace function public.admin_merge_companies(p_from uuid, p_into uuid)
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
  if p_from = p_into then
    raise exception 'Choose two different companies';
  end if;
  -- Drop links that would duplicate an open link to the target.
  delete from public.affiliations a
  where a.company_id = p_from and a.end_date is null and a.status <> 'rejected'
    and exists (select 1 from public.affiliations b where b.company_id = p_into and b.member_id = a.member_id
                and b.end_date is null and b.status <> 'rejected');
  update public.affiliations set company_id = p_into where company_id = p_from;
  insert into public.company_activity_areas (company_id, area_id)
    select p_into, area_id from public.company_activity_areas where company_id = p_from on conflict do nothing;
  insert into public.company_managers (company_id, member_id)
    select p_into, member_id from public.company_managers where company_id = p_from on conflict do nothing;
  update public.memberships set company_id = p_into where company_id = p_from;
  update public.companies set status = 'approved' where id = p_into;
  delete from public.companies where id = p_from;
end;
$$;

revoke execute on function public.request_affiliation(uuid, text, date, boolean) from public, anon;
revoke execute on function public.suggest_company(jsonb) from public, anon;
revoke execute on function public.update_my_affiliation(uuid, text, date, date) from public, anon;
revoke execute on function public.set_my_primary_affiliation(uuid) from public, anon;
revoke execute on function public.update_company(uuid, jsonb) from public, anon;
revoke execute on function public.search_companies(text, text, text, text) from public, anon;
revoke execute on function public.company_profile(uuid) from public, anon;
revoke execute on function public.admin_review_affiliation(uuid, boolean, text) from public, anon;
revoke execute on function public.admin_merge_companies(uuid, uuid) from public, anon;
grant execute on function public.request_affiliation(uuid, text, date, boolean) to authenticated;
grant execute on function public.suggest_company(jsonb) to authenticated;
grant execute on function public.update_my_affiliation(uuid, text, date, date) to authenticated;
grant execute on function public.set_my_primary_affiliation(uuid) to authenticated;
grant execute on function public.update_company(uuid, jsonb) to authenticated;
grant execute on function public.search_companies(text, text, text, text) to authenticated;
grant execute on function public.company_profile(uuid) to authenticated;
grant execute on function public.admin_review_affiliation(uuid, boolean, text) to authenticated;
grant execute on function public.admin_merge_companies(uuid, uuid) to authenticated;
