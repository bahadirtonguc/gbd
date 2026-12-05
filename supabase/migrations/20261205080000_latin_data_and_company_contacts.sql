-- 1) Member and company data is stored in English letters only, so the same
--    name is never saved twice with and without Turkish letters
--    (e.g. "Denizcilik" vs "Denizcilik" with a dotless i). The site's own
--    texts stay Turkish; only data typed by members and admins is converted.
-- 2) A company without a page manager can be kept up to date by its approved,
--    current employees. Once GBD appoints a manager, only managers edit.
-- 3) Members suggesting a company can give its contact details.

create or replace function private.latin(t text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select translate(t, U&'\00E7\011F\0131\0130\00F6\015F\00FC\00C7\011E\00D6\015E\00DC\00E2\00EE\00FB\00C2\00CE\00DB',
                      'cgiIosuCGOSUaiuAIU');
$$;

create or replace function private.latin_members()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.first_name := private.latin(new.first_name);
  new.last_name := private.latin(new.last_name);
  new.headline := private.latin(new.headline);
  new.bio := private.latin(new.bio);
  new.city := private.latin(new.city);
  new.country := private.latin(new.country);
  new.office_address := private.latin(new.office_address);
  new.telegram := private.latin(new.telegram);
  new.wechat := private.latin(new.wechat);
  new.teams := private.latin(new.teams);
  new.skype := private.latin(new.skype);
  return new;
end;
$$;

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
  return new;
end;
$$;

create or replace function private.latin_affiliations()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.title := private.latin(new.title);
  return new;
end;
$$;

create trigger members_latin before insert or update on public.members
  for each row execute function private.latin_members();
create trigger companies_latin before insert or update on public.companies
  for each row execute function private.latin_companies();
create trigger affiliations_latin before insert or update on public.affiliations
  for each row execute function private.latin_affiliations();

-- Convert what is already stored.
update public.members set first_name = first_name
where concat_ws(' ', first_name, last_name, headline, bio, city, country, office_address, telegram, wechat, teams, skype)
      <> private.latin(concat_ws(' ', first_name, last_name, headline, bio, city, country, office_address, telegram, wechat, teams, skype));
update public.companies set name = name
where concat_ws(' ', name, legal_name, description, address, city, country)
      <> private.latin(concat_ws(' ', name, legal_name, description, address, city, country));
update public.affiliations set title = title where title <> private.latin(title);

-- Company editing rights.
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
    or (
      not exists (select 1 from public.company_managers cm where cm.company_id = p_company_id)
      and exists (
        select 1 from public.affiliations a
        where a.company_id = p_company_id and a.member_id = private.current_member_id()
          and a.status = 'approved' and a.end_date is null)
    );
$$;

-- Suggest a company with its contact details.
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
  insert into public.companies (name, city, website, types, status, suggested_by, address, phone, email, linkedin_url)
  values (v_name, private.clean(p ->> 'city'), v_web,
          coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'types', '[]')) x), '{}'),
          'pending', v_me, private.clean(p ->> 'address'), private.clean(p ->> 'phone'), v_mail,
          case when private.clean(p ->> 'linkedin_url') ~* '^https?://' then private.clean(p ->> 'linkedin_url') end)
  returning id into v_company;
  perform public.request_affiliation(v_company, p ->> 'title', nullif(p ->> 'start_date', '')::date, true);
  return v_company;
end;
$$;
