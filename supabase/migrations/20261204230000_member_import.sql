-- Admin import of the legacy member list.
-- Input: a JSON array of rows with keys
--   uye_no, ad, soyad, sirket, unvan, sehir, telefon, eposta
-- Rules:
--   * uye_no is the permanent key (members.external_ref and memberships.membership_number),
--     so re-running an import updates the same people instead of duplicating them.
--   * Empty cells never overwrite existing values.
--   * Companies are matched by name, ignoring case and Turkish letters; a new name creates
--     a company, and look-alike existing names are reported so they can be merged by hand.
--   * The company in the file is the member's current (primary) company.
--   * Each row runs on its own: a bad row is reported and skipped, the others continue.
--   * p_dry_run => true does all the work, returns the report, then rolls everything back.

create extension if not exists pg_trgm with schema extensions;

create table public.import_runs (
  id uuid primary key default gen_random_uuid(),
  run_by uuid references auth.users (id) on delete set null,
  run_at timestamptz not null default now(),
  file_name text,
  summary jsonb not null
);
alter table public.import_runs enable row level security;
create policy import_runs_admin_read on public.import_runs for select to authenticated
  using ((select private.is_admin()));

create or replace function private.clean(t text)
returns text language sql immutable set search_path = '' as $$
  select nullif(btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g')), '');
$$;

create or replace function public.admin_import_members(
  p_rows jsonb,
  p_dry_run boolean default true,
  p_file_name text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_rows jsonb := '[]'::jsonb;
  v_row jsonb;
  v_idx int := 0;
  v_no text; v_first text; v_last text; v_company text; v_title text;
  v_city text; v_phone text; v_email text;
  v_member_id uuid; v_company_id uuid; v_old_primary uuid; v_other_no text;
  v_member_action text; v_company_action text; v_notes text[]; v_similar text[];
  v_seen text[] := '{}';
  v_changed boolean;
  v_summary jsonb;
begin
  if not private.is_admin() then
    raise exception 'Only admins can import members' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'p_rows must be a JSON array';
  end if;
  if jsonb_array_length(p_rows) > 5000 then
    raise exception 'Too many rows in one import (max 5000)';
  end if;

  begin -- outer block: undone at the end of a dry run
    for v_row in select value from jsonb_array_elements(p_rows) loop
      v_idx := v_idx + 1;
      v_notes := '{}';
      v_member_action := null;
      v_company_action := null;
      v_member_id := null;
      v_company_id := null;
      v_changed := false;
      v_no      := private.clean(v_row ->> 'uye_no');
      v_first   := private.clean(v_row ->> 'ad');
      v_last    := private.clean(v_row ->> 'soyad');
      v_company := private.clean(v_row ->> 'sirket');
      v_title   := private.clean(v_row ->> 'unvan');
      v_city    := private.clean(v_row ->> 'sehir');
      v_phone   := private.clean(v_row ->> 'telefon');
      v_email   := lower(private.clean(v_row ->> 'eposta'));

      -- Checks that need no database access
      if v_no is null then
        v_rows := v_rows || jsonb_build_object('row', v_idx, 'status', 'error',
          'message', 'Uye no is empty');
        continue;
      end if;
      if v_no = any (v_seen) then
        v_rows := v_rows || jsonb_build_object('row', v_idx, 'uye_no', v_no, 'status', 'error',
          'message', 'Uye no appears more than once in the file');
        continue;
      end if;
      v_seen := v_seen || v_no;
      if v_first is null or v_last is null then
        v_rows := v_rows || jsonb_build_object('row', v_idx, 'uye_no', v_no, 'status', 'error',
          'message', 'Ad and Soyad are required');
        continue;
      end if;
      if v_email is not null and v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
        v_notes := v_notes || ('E-posta looks invalid and was not imported: ' || v_email);
        v_email := null;
      end if;

      begin -- per-row block: an error here undoes only this row
        select id into v_member_id from public.members where external_ref = v_no;

        if v_email is not null then
          select coalesce(m.external_ref, m.first_name || ' ' || m.last_name) into v_other_no
          from public.members m
          where lower(m.email) = v_email and m.id is distinct from v_member_id
          limit 1;
          if found then
            v_rows := v_rows || jsonb_build_object('row', v_idx, 'uye_no', v_no, 'status', 'error',
              'message', 'E-posta ' || v_email || ' already belongs to another member (uye no ' || v_other_no || ')');
            continue;
          end if;
        end if;

        -- Member
        if v_member_id is null then
          insert into public.members (first_name, last_name, city, phone, email, external_ref)
          values (v_first, v_last, v_city, v_phone, v_email, v_no)
          returning id into v_member_id;
          v_member_action := 'created';
        else
          update public.members m set
            first_name = v_first,
            last_name  = v_last,
            city       = coalesce(v_city, m.city),
            phone      = coalesce(v_phone, m.phone),
            email      = coalesce(v_email, m.email)
          where m.id = v_member_id
            and (m.first_name, m.last_name, m.city, m.phone, m.email)
                is distinct from
                (v_first, v_last, coalesce(v_city, m.city), coalesce(v_phone, m.phone), coalesce(v_email, m.email));
          v_member_action := case when found then 'updated' else 'unchanged' end;
        end if;

        -- Company and affiliation
        if v_company is not null then
          select id into v_company_id from public.companies
          where public.normalize_search(name) = public.normalize_search(v_company)
          order by created_at
          limit 1;
          if v_company_id is null then
            insert into public.companies (name) values (v_company) returning id into v_company_id;
            v_company_action := 'created';
            select array_agg(name) into v_similar from (
              select c.name from public.companies c
              where c.id <> v_company_id
                and extensions.similarity(public.normalize_search(c.name), public.normalize_search(v_company)) >= 0.5
              order by extensions.similarity(public.normalize_search(c.name), public.normalize_search(v_company)) desc
              limit 3
            ) s;
            if v_similar is not null then
              v_notes := v_notes || ('New company "' || v_company || '" looks like: ' || array_to_string(v_similar, ', '));
            end if;
          else
            v_company_action := 'matched';
          end if;

          select company_id into v_old_primary from public.affiliations
          where member_id = v_member_id and is_primary;

          if v_old_primary is distinct from v_company_id then
            update public.affiliations set is_primary = false
            where member_id = v_member_id and is_primary;
            v_changed := true;
            if v_old_primary is not null then
              v_notes := v_notes || 'Primary company changed; the previous one is kept as history'::text;
            end if;
          end if;

          if exists (select 1 from public.affiliations where member_id = v_member_id and company_id = v_company_id) then
            update public.affiliations set
              is_primary = true,
              title = coalesce(v_title, title)
            where member_id = v_member_id and company_id = v_company_id
              and (not is_primary or title is distinct from coalesce(v_title, title));
            if found then v_changed := true; end if;
          else
            v_changed := true;
            insert into public.affiliations (member_id, company_id, title, is_primary)
            values (v_member_id, v_company_id, v_title, true);
          end if;
        elsif v_title is not null then
          v_notes := v_notes || 'Unvan ignored because Sirket is empty'::text;
        end if;

        -- Membership
        if not exists (select 1 from public.memberships where membership_number = v_no) then
          insert into public.memberships (member_id, membership_number, status)
          values (v_member_id, v_no, 'active');
          v_changed := true;
        end if;

        if v_member_action = 'unchanged' and v_changed then
          v_member_action := 'updated';
        end if;

        v_rows := v_rows || jsonb_build_object(
          'row', v_idx, 'uye_no', v_no, 'name', v_first || ' ' || v_last,
          'status', v_member_action, 'company', v_company, 'company_status', v_company_action,
          'notes', to_jsonb(v_notes));
      exception when others then
        v_rows := v_rows || jsonb_build_object('row', v_idx, 'uye_no', v_no, 'status', 'error',
          'message', sqlerrm);
      end;
    end loop;

    select jsonb_build_object(
      'total', jsonb_array_length(v_rows),
      'created', count(*) filter (where r ->> 'status' = 'created'),
      'updated', count(*) filter (where r ->> 'status' = 'updated'),
      'unchanged', count(*) filter (where r ->> 'status' = 'unchanged'),
      'errors', count(*) filter (where r ->> 'status' = 'error'),
      'companies_created', count(*) filter (where r ->> 'company_status' = 'created'),
      'with_notes', count(*) filter (where jsonb_array_length(coalesce(r -> 'notes', '[]')) > 0)
    ) into v_summary
    from jsonb_array_elements(v_rows) r;

    if p_dry_run then
      raise exception using errcode = 'GBDRY', message = 'dry run';
    end if;

    insert into public.import_runs (run_by, file_name, summary)
    values ((select auth.uid()), p_file_name, v_summary);
  exception when sqlstate 'GBDRY' then
    null; -- dry run: every change above is undone, the report is kept
  end;

  return jsonb_build_object('dry_run', p_dry_run, 'summary', v_summary, 'rows', v_rows);
end;
$$;

revoke execute on function public.admin_import_members(jsonb, boolean, text) from public, anon;
grant execute on function public.admin_import_members(jsonb, boolean, text) to authenticated;
