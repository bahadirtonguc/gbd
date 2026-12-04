-- Portal dashboard content: announcements, events, market indices,
-- member photos and the members-only CV bank, plus an admin overview.

-- ---------------------------------------------------------------------------
-- Announcements and events (written by admins, read by active members)
-- ---------------------------------------------------------------------------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  body text,
  link_url text,
  pinned boolean not null default false,
  published_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index announcements_published_idx on public.announcements (pinned desc, published_at desc);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  description text,
  link_url text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint event_dates check (ends_at is null or ends_at >= starts_at)
);
create index events_starts_idx on public.events (starts_at);

-- ---------------------------------------------------------------------------
-- Freight market indices (Baltic Exchange data is licensed, so admins enter
-- the published closing values; the portal shows the latest and the trend)
-- ---------------------------------------------------------------------------
create table public.market_indices (
  id bigint generated always as identity primary key,
  code text not null check (code ~ '^[A-Z0-9_]{2,12}$'),
  as_of date not null,
  value numeric(12, 2) not null check (value >= 0),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (code, as_of)
);
create index market_indices_code_date_idx on public.market_indices (code, as_of desc);

alter table public.announcements enable row level security;
alter table public.events enable row level security;
alter table public.market_indices enable row level security;

create policy announcements_read on public.announcements for select to authenticated
  using ((select private.is_active_member()) and published_at <= now());
create policy announcements_admin on public.announcements for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy events_read on public.events for select to authenticated
  using ((select private.is_active_member()));
create policy events_admin on public.events for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy market_indices_read on public.market_indices for select to authenticated
  using ((select private.is_active_member()));
create policy market_indices_admin on public.market_indices for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- CV bank: a member uploads a CV and chooses to share it with other members.
-- ---------------------------------------------------------------------------
alter table public.members
  add column cv_shared boolean not null default false,
  add column cv_updated_at timestamptz,
  add column open_to_work boolean not null default false,
  add column headline text check (headline is null or length(headline) <= 160);

grant update (cv_shared, cv_updated_at, open_to_work, headline) on public.members to authenticated;

-- Storage: one private bucket for photos, one for CVs. Files live under
-- "<member id>/...", so the first folder says whose file it is.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('member-photos', 'member-photos', false, 2 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp']),
  ('member-cvs', 'member-cvs', false, 5 * 1024 * 1024, array['application/pdf'])
on conflict (id) do nothing;

-- Is this storage path in the folder of the signed-in member?
create or replace function private.owns_member_folder(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select (storage.foldername(p_name))[1] = private.current_member_id()::text;
$$;

-- May the signed-in user read the CV stored at this path?
create or replace function private.can_read_cv(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_admin()
    or (storage.foldername(p_name))[1] = private.current_member_id()::text
    or (private.is_active_member() and exists (
      select 1 from public.members m
      where m.id::text = (storage.foldername(p_name))[1]
        and m.cv_shared and m.is_listed and m.cv_path = p_name
    ));
$$;

grant execute on function private.owns_member_folder(text), private.can_read_cv(text) to authenticated;

create policy member_photos_read on storage.objects for select to authenticated
  using (bucket_id = 'member-photos' and ((select private.is_active_member()) or (select private.owns_member_folder(name))));
create policy member_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'member-photos' and (select private.owns_member_folder(name)));
create policy member_photos_update on storage.objects for update to authenticated
  using (bucket_id = 'member-photos' and (select private.owns_member_folder(name)))
  with check (bucket_id = 'member-photos' and (select private.owns_member_folder(name)));
create policy member_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'member-photos' and ((select private.owns_member_folder(name)) or (select private.is_admin())));

create policy member_cvs_read on storage.objects for select to authenticated
  using (bucket_id = 'member-cvs' and (select private.can_read_cv(name)));
create policy member_cvs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'member-cvs' and (select private.owns_member_folder(name)));
create policy member_cvs_update on storage.objects for update to authenticated
  using (bucket_id = 'member-cvs' and (select private.owns_member_folder(name)))
  with check (bucket_id = 'member-cvs' and (select private.owns_member_folder(name)));
create policy member_cvs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'member-cvs' and ((select private.owns_member_folder(name)) or (select private.is_admin())));

-- The CV bank list: listed members who share a CV. Contact details follow the
-- same visibility rules as the directory.
create or replace function public.cv_bank(
  p_query text default null,
  p_area text default null,
  p_open_only boolean default false
)
returns table (
  member_id uuid,
  first_name text,
  last_name text,
  photo_path text,
  headline text,
  city text,
  email text,
  company_name text,
  title text,
  areas text[],
  open_to_work boolean,
  cv_path text,
  cv_updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_admin boolean := private.is_admin();
  v_q text := nullif(public.normalize_search(p_query), '');
  v_area text := nullif(public.normalize_search(p_area), '');
begin
  if not private.is_active_member() then
    raise exception 'Only active members can open the CV bank' using errcode = '42501';
  end if;

  return query
  select m.id, m.first_name, m.last_name, m.photo_path, m.headline, m.city,
    case when v_admin or m.email_visibility = 'members' then m.email end,
    c.name, a.title,
    coalesce((
      select array_agg(ar.name order by ar.name)
      from public.member_activity_areas maa
      join public.activity_areas ar on ar.id = maa.area_id
      where maa.member_id = m.id
    ), '{}'),
    m.open_to_work, m.cv_path, m.cv_updated_at
  from public.members m
  left join public.affiliations a on a.member_id = m.id and a.is_primary
  left join public.companies c on c.id = a.company_id
  where m.cv_path is not null and m.cv_shared and (m.is_listed or v_admin)
    and (not p_open_only or m.open_to_work)
    and (v_q is null
         or public.normalize_search(m.first_name || ' ' || m.last_name) like '%' || v_q || '%'
         or public.normalize_search(m.headline) like '%' || v_q || '%'
         or public.normalize_search(m.bio) like '%' || v_q || '%'
         or public.normalize_search(c.name) like '%' || v_q || '%'
         or public.normalize_search(a.title) like '%' || v_q || '%')
    and (v_area is null or exists (
      select 1 from public.member_activity_areas maa
      join public.activity_areas ar on ar.id = maa.area_id
      where maa.member_id = m.id
        and (ar.slug = p_area or public.normalize_search(ar.name) like '%' || v_area || '%')))
  order by m.open_to_work desc, m.cv_updated_at desc nulls last
  limit 200;
end;
$$;

revoke execute on function public.cv_bank(text, text, boolean) from public, anon;
grant execute on function public.cv_bank(text, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin overview: the numbers and lists on the admin dashboard.
-- ---------------------------------------------------------------------------
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'counts', jsonb_build_object(
      'members', (select count(*) from public.members),
      'active_members', (select count(distinct member_id) from public.memberships where status = 'active' and member_id is not null),
      'with_account', (select count(*) from public.members where user_id is not null),
      'listed', (select count(*) from public.members where is_listed),
      'kvkk', (select count(*) from public.members where kvkk_consent_at is not null),
      'cvs', (select count(*) from public.members where cv_path is not null and cv_shared),
      'companies', (select count(*) from public.companies),
      'accounts', (select count(*) from auth.users),
      'unlinked_accounts', (
        select count(*) from auth.users u
        where not exists (select 1 from public.members m where m.user_id = u.id)
          and not exists (select 1 from public.admins a where a.user_id = u.id))
    ),
    'recent_accounts', coalesce((
      select jsonb_agg(x order by x.created_at desc) from (
        select u.email, u.created_at, u.last_sign_in_at,
          u.email_confirmed_at is not null as confirmed,
          (select m.first_name || ' ' || m.last_name from public.members m where m.user_id = u.id) as member_name,
          exists (select 1 from public.admins a where a.user_id = u.id) as is_admin
        from auth.users u order by u.created_at desc limit 10
      ) x), '[]'),
    'unlinked_accounts', coalesce((
      select jsonb_agg(x order by x.created_at desc) from (
        select u.email, u.created_at
        from auth.users u
        where not exists (select 1 from public.members m where m.user_id = u.id)
          and not exists (select 1 from public.admins a where a.user_id = u.id)
        order by u.created_at desc limit 20
      ) x), '[]'),
    'top_cities', coalesce((
      select jsonb_agg(x) from (
        select coalesce(nullif(m.city, ''), c.city) as city, count(*) as n
        from public.members m
        left join public.affiliations a on a.member_id = m.id and a.is_primary
        left join public.companies c on c.id = a.company_id
        where coalesce(nullif(m.city, ''), c.city) is not null
        group by 1 order by 2 desc limit 8
      ) x), '[]'),
    'imports', coalesce((
      select jsonb_agg(jsonb_build_object('run_at', r.run_at, 'file_name', r.file_name, 'summary', r.summary)
        order by r.run_at desc)
      from (select * from public.import_runs order by run_at desc limit 5) r), '[]')
  );
end;
$$;

revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;
