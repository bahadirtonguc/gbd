-- Bunker prices entered by GBD admins, and membership dues per member.

-- ---------------------------------------------------------------------------
-- Bunker prices (USD per metric tonne), one value per port, grade and day.
-- ---------------------------------------------------------------------------
create table public.bunker_prices (
  id bigint generated always as identity primary key,
  port text not null check (length(port) between 2 and 40),
  grade text not null check (grade in ('VLSFO', 'HSFO', 'MGO', 'ULSFO')),
  as_of date not null,
  price numeric(10, 2) not null check (price > 0 and price < 10000),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (port, grade, as_of)
);
create index bunker_prices_date_idx on public.bunker_prices (as_of desc);

alter table public.bunker_prices enable row level security;
create policy bunker_prices_read on public.bunker_prices for select to authenticated
  using ((select private.is_active_member()));
create policy bunker_prices_admin on public.bunker_prices for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Dues: what each member owes and has paid. A member sees only their own
-- lines, even when their membership is suspended; admins see and edit all.
-- ---------------------------------------------------------------------------
create table public.dues (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  kind text not null default 'annual' check (kind in ('annual', 'entrance', 'other')),
  year int not null check (year between 1990 and 2100),
  description text check (description is null or length(description) <= 200),
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'TRY' check (currency ~ '^[A-Z]{3}$'),
  due_date date,
  paid_amount numeric(12, 2) not null default 0 check (paid_amount >= 0),
  paid_at date,
  payment_ref text check (payment_ref is null or length(payment_ref) <= 120),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index dues_member_idx on public.dues (member_id);
create unique index dues_one_annual_per_year on public.dues (member_id, year) where kind = 'annual';

alter table public.dues enable row level security;
create policy dues_read_own on public.dues for select to authenticated
  using (member_id = (select private.current_member_id()) or (select private.is_admin()));
create policy dues_admin on public.dues for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Charge the annual fee to every member (or only active ones) who has no
-- annual line for that year yet. Returns how many lines were added.
create or replace function public.admin_generate_dues(
  p_year int,
  p_amount numeric,
  p_currency text default 'TRY',
  p_due_date date default null,
  p_only_active boolean default true
)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_amount is null or p_amount < 0 then
    raise exception 'Enter a valid amount';
  end if;

  insert into public.dues (member_id, kind, year, amount, currency, due_date)
  select m.id, 'annual', p_year, p_amount, upper(coalesce(p_currency, 'TRY')), p_due_date
  from public.members m
  where not p_only_active
     or exists (select 1 from public.memberships ms where ms.member_id = m.id and ms.status = 'active')
  on conflict (member_id, year) where kind = 'annual' do nothing;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.admin_generate_dues(int, numeric, text, date, boolean) from public, anon;
grant execute on function public.admin_generate_dues(int, numeric, text, date, boolean) to authenticated;

-- One row per member (and currency): total charged, paid and outstanding.
create or replace function public.admin_dues_summary()
returns table (
  member_id uuid,
  first_name text,
  last_name text,
  membership_number text,
  status text,
  currency text,
  charged numeric,
  paid numeric,
  balance numeric,
  open_items int,
  oldest_open_year int
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  return query
  select m.id, m.first_name, m.last_name,
         coalesce(ms.membership_number, m.external_ref),
         coalesce(ms.status, 'none'),
         d.currency,
         coalesce(sum(d.amount), 0),
         coalesce(sum(d.paid_amount), 0),
         coalesce(sum(greatest(d.amount - d.paid_amount, 0)), 0),
         count(*) filter (where d.paid_amount < d.amount)::int,
         min(d.year) filter (where d.paid_amount < d.amount)
  from public.members m
  left join lateral (
    select x.membership_number, x.status from public.memberships x
    where x.member_id = m.id order by x.created_at desc limit 1
  ) ms on true
  left join public.dues d on d.member_id = m.id
  group by m.id, m.first_name, m.last_name, ms.membership_number, m.external_ref, ms.status, d.currency
  order by m.last_name, m.first_name;
end;
$$;

revoke execute on function public.admin_dues_summary() from public, anon;
grant execute on function public.admin_dues_summary() to authenticated;
