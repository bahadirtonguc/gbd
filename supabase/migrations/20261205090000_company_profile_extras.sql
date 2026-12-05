-- Company page extras: year founded, size, memberships and other offices.
-- The member who suggests a company may edit it (and upload its logo) while
-- it waits for GBD approval.

alter table public.companies
  add column founded_year smallint check (founded_year is null or founded_year between 1800 and 2100),
  add column employee_range text check (employee_range is null or employee_range in ('1-10', '11-50', '51-200', '201-500', '500+')),
  add column memberships text[] not null default '{}' check (cardinality(memberships) <= 15),
  add column branches text check (branches is null or length(branches) <= 300);

create or replace function private.latin_companies()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name := private.latin(new.name);
  new.legal_name := private.latin(new.legal_name);
  new.description := private.latin(new.description);
  new.address := private.latin(new.address);
  new.city := private.latin(new.city);
  new.country := private.latin(new.country);
  new.branches := private.latin(new.branches);
  return new;
end;
$$;

create or replace function private.can_manage_company(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin()
    or exists (
      select 1 from public.company_managers cm
      where cm.company_id = p_company_id and cm.member_id = private.current_member_id())
    or exists (
      select 1 from public.companies c
      where c.id = p_company_id and c.status = 'pending' and c.suggested_by = private.current_member_id())
    or (
      not exists (select 1 from public.company_managers cm where cm.company_id = p_company_id)
      and exists (
        select 1 from public.affiliations a
        where a.company_id = p_company_id and a.member_id = private.current_member_id()
          and a.status = 'approved' and a.end_date is null)
    );
$$;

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
  v_mail text := lower(private.clean(p ->> 'email'));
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
  if v_mail is not null and v_mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'The company e-mail address is not valid';
  end if;
  update public.companies set
    name = private.clean(p ->> 'name'),
    legal_name = private.clean(p ->> 'legal_name'),
    description = private.clean(p ->> 'description'),
    address = private.clean(p ->> 'address'),
    city = private.clean(p ->> 'city'),
    country = coalesce(private.clean(p ->> 'country'), 'Turkey'),
    phone = private.clean(p ->> 'phone'),
    email = v_mail,
    website = v_web,
    linkedin_url = v_li,
    types = coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'types', '[]')) x), '{}'),
    founded_year = nullif(p ->> 'founded_year', '')::smallint,
    employee_range = private.clean(p ->> 'employee_range'),
    memberships = coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'memberships', '[]')) x), '{}'),
    branches = private.clean(p ->> 'branches'),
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

-- Set or clear a company's logo after uploading it to the company-logos bucket.
create or replace function public.set_company_logo(p_company_id uuid, p_path text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.can_manage_company(p_company_id) then
    raise exception 'Only company managers and GBD admins can edit this company' using errcode = '42501';
  end if;
  if p_path is not null and split_part(p_path, '/', 1) <> p_company_id::text then
    raise exception 'The logo must be stored in the company''s folder';
  end if;
  update public.companies set logo_path = p_path, updated_at = now() where id = p_company_id;
end;
$$;

revoke execute on function public.set_company_logo(uuid, text) from public, anon;
grant execute on function public.set_company_logo(uuid, text) to authenticated;

-- suggest_company also takes the year founded and the size.
create or replace function public.suggest_company(p jsonb)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := private.current_member_id();
  v_name text := private.latin(private.clean(p ->> 'name'));
  v_web text := private.clean(p ->> 'website');
  v_mail text := lower(private.clean(p ->> 'email'));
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
  if v_mail is not null and v_mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'The company e-mail address is not valid';
  end if;
  if exists (select 1 from public.companies c where public.normalize_search(c.name) = public.normalize_search(v_name)) then
    raise exception 'A company with this name is already in the directory. Search for it and choose it from the list.';
  end if;
  insert into public.companies (name, city, website, types, status, suggested_by, address, phone, email, linkedin_url,
                                founded_year, employee_range)
  values (v_name, private.clean(p ->> 'city'), v_web,
          coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'types', '[]')) x), '{}'),
          'pending', v_me, private.clean(p ->> 'address'), private.clean(p ->> 'phone'), v_mail,
          case when private.clean(p ->> 'linkedin_url') ~* '^https?://' then private.clean(p ->> 'linkedin_url') end,
          nullif(p ->> 'founded_year', '')::smallint, private.clean(p ->> 'employee_range'))
  returning id into v_company;
  perform public.request_affiliation(v_company, p ->> 'title', nullif(p ->> 'start_date', '')::date, true);
  return v_company;
end;
$$;
