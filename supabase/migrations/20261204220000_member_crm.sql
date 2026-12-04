-- Member CRM: individuals (members), organisations (companies), the links between them,
-- activity areas and memberships. Membership is its own table so that company
-- membership can start later without changing the rest of the schema.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Search normalisation: case and Turkish-letter insensitive
-- ("Iskenderun", "iskenderun" and the dotted-I spelling all match).
-- ---------------------------------------------------------------------------
create or replace function public.normalize_search(t text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(translate(coalesce(t, ''),
    U&'\0130I\0131\015E\015F\011E\011F\00DC\00FC\00D6\00F6\00C7\00E7\00C2\00E2\00CE\00EE\00DB\00FB',
    'iiissgguuooccaaiiuu'));
$$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.activity_areas (
  id smallint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort_order smallint not null default 0
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  logo_path text,
  description text,
  address text,
  city text,
  country text not null default 'Turkey',
  phone text,
  email text,
  website text,
  tax_number text,
  external_ref text unique, -- id in the legacy data, so imports can be re-run safely
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  first_name text not null,
  last_name text not null,
  photo_path text,
  email text,
  phone text,
  mobile text,
  city text,
  country text not null default 'Turkey',
  bio text,
  cv_path text,
  linkedin_url text,
  email_visibility text not null default 'members' check (email_visibility in ('members', 'admins')),
  phone_visibility text not null default 'admins' check (phone_visibility in ('members', 'admins')),
  is_listed boolean not null default false, -- shown in member search
  kvkk_consent_at timestamptz,
  kvkk_consent_version text,
  external_ref text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listing_requires_consent check (not is_listed or kvkk_consent_at is not null)
);
create unique index members_email_unique on public.members (lower(email)) where email is not null;

-- A member can be linked to several companies (current and past); one is primary.
create table public.affiliations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  title text,
  start_date date,
  end_date date,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint dates_in_order check (end_date is null or start_date is null or end_date >= start_date)
);
create unique index affiliations_one_primary on public.affiliations (member_id) where is_primary;
create index affiliations_member_idx on public.affiliations (member_id);
create index affiliations_company_idx on public.affiliations (company_id);

create table public.member_activity_areas (
  member_id uuid not null references public.members (id) on delete cascade,
  area_id smallint not null references public.activity_areas (id) on delete cascade,
  primary key (member_id, area_id)
);
create index member_activity_areas_area_idx on public.member_activity_areas (area_id);

create table public.company_activity_areas (
  company_id uuid not null references public.companies (id) on delete cascade,
  area_id smallint not null references public.activity_areas (id) on delete cascade,
  primary key (company_id, area_id)
);
create index company_activity_areas_area_idx on public.company_activity_areas (area_id);

-- Exactly one of member_id / company_id: individual now, company membership later.
create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references public.members (id) on delete cascade,
  company_id uuid references public.companies (id) on delete cascade,
  membership_number text unique,
  status text not null default 'active' check (status in ('pending', 'active', 'suspended', 'ended')),
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  constraint one_holder check (num_nonnulls(member_id, company_id) = 1)
);
create index memberships_member_idx on public.memberships (member_id);
create index memberships_company_idx on public.memberships (company_id);

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create trigger companies_updated_at before update on public.companies
  for each row execute function private.set_updated_at();
create trigger members_updated_at before update on public.members
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Access helpers (private schema: not callable through the API)
-- ---------------------------------------------------------------------------
create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

create or replace function private.current_member_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.members where user_id = (select auth.uid());
$$;

create or replace function private.is_active_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1
    from public.members m
    join public.memberships ms on ms.member_id = m.id
    where m.user_id = (select auth.uid()) and ms.status = 'active'
  );
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_admin(), private.current_member_id(), private.is_active_member() to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.activity_areas enable row level security;
alter table public.companies enable row level security;
alter table public.members enable row level security;
alter table public.affiliations enable row level security;
alter table public.member_activity_areas enable row level security;
alter table public.company_activity_areas enable row level security;
alter table public.memberships enable row level security;
alter table public.admins enable row level security;

-- Activity areas: readable by any signed-in user, managed by admins.
create policy activity_areas_read on public.activity_areas for select to authenticated using (true);
create policy activity_areas_admin on public.activity_areas for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Companies: readable by active members, managed by admins.
create policy companies_read on public.companies for select to authenticated
  using ((select private.is_active_member()));
create policy companies_admin on public.companies for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Members: a member reads and edits their own row; admins everything.
-- Other members are seen only through public.search_members(), which hides
-- contact details according to each member's visibility settings.
create policy members_read_own on public.members for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy members_update_own on public.members for update to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));
create policy members_admin_insert on public.members for insert to authenticated
  with check ((select private.is_admin()));
create policy members_admin_delete on public.members for delete to authenticated
  using ((select private.is_admin()));

-- Members may not re-link their account or rewrite the import key.
revoke update on public.members from authenticated;
grant update (first_name, last_name, photo_path, email, phone, mobile, city, country, bio, cv_path,
  linkedin_url, email_visibility, phone_visibility, is_listed, kvkk_consent_at, kvkk_consent_version)
  on public.members to authenticated;

-- Affiliations and member areas: readable by active members; a member manages their own.
create policy affiliations_read on public.affiliations for select to authenticated
  using ((select private.is_active_member()));
create policy affiliations_write on public.affiliations for all to authenticated
  using (member_id = (select private.current_member_id()) or (select private.is_admin()))
  with check (member_id = (select private.current_member_id()) or (select private.is_admin()));

create policy member_areas_read on public.member_activity_areas for select to authenticated
  using ((select private.is_active_member()));
create policy member_areas_write on public.member_activity_areas for all to authenticated
  using (member_id = (select private.current_member_id()) or (select private.is_admin()))
  with check (member_id = (select private.current_member_id()) or (select private.is_admin()));

create policy company_areas_read on public.company_activity_areas for select to authenticated
  using ((select private.is_active_member()));
create policy company_areas_admin on public.company_activity_areas for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Memberships: own rows readable; admins manage.
create policy memberships_read on public.memberships for select to authenticated
  using (member_id = (select private.current_member_id()) or (select private.is_admin()));
create policy memberships_admin on public.memberships for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy admins_read_own on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Member search
-- Example: search_members(p_city => 'Iskenderun', p_area => 'tanker')
-- City matches the member's own city or their primary company's city.
-- Area matches the member's areas or their primary company's areas.
-- ---------------------------------------------------------------------------
create or replace function public.search_members(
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
  areas text[]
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
    w.bio, w.linkedin_url, w.c_id, w.c_name, w.c_city, w.a_title, w.area_names
  from with_areas w
  where (v_city is null
         or public.normalize_search(w.city) like '%' || v_city || '%'
         or public.normalize_search(w.c_city) like '%' || v_city || '%')
    and (v_area is null
         or exists (select 1 from unnest(w.area_slugs) s where public.normalize_search(s) like '%' || v_area || '%')
         or exists (select 1 from unnest(w.area_names) n where public.normalize_search(n) like '%' || v_area || '%'))
    and (v_q is null
         or public.normalize_search(w.first_name || ' ' || w.last_name) like '%' || v_q || '%'
         or public.normalize_search(w.c_name) like '%' || v_q || '%'
         or public.normalize_search(w.a_title) like '%' || v_q || '%'
         or public.normalize_search(w.bio) like '%' || v_q || '%')
  order by w.last_name, w.first_name
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

revoke execute on function public.search_members(text, text, text, uuid, int, int) from public, anon;
grant execute on function public.search_members(text, text, text, uuid, int, int) to authenticated;

-- ---------------------------------------------------------------------------
-- Activity areas (names can be edited later by admins)
-- ---------------------------------------------------------------------------
insert into public.activity_areas (slug, name, sort_order) values
  ('dry-bulk', 'Dry Bulk', 10),
  ('tanker', 'Tanker', 20),
  ('container', 'Container', 30),
  ('gas', 'LPG / LNG', 40),
  ('project-cargo', 'Project & Heavy Lift', 50),
  ('sale-purchase', 'Sale & Purchase', 60),
  ('newbuilding', 'Newbuilding', 70),
  ('demolition', 'Demolition', 80),
  ('chartering', 'Chartering', 90),
  ('ship-agency', 'Ship Agency', 100),
  ('ship-management', 'Ship Management', 110),
  ('bunkering', 'Bunkering', 120),
  ('insurance', 'Marine Insurance', 130),
  ('legal', 'Maritime Law', 140),
  ('logistics', 'Logistics & Forwarding', 150);
