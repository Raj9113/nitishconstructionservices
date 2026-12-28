-- ============================================================================
-- Nitish Construction Services (NCS) — Strict Private RLS Lockdown Migration
-- ============================================================================
-- BEFORE RUNNING IN SUPABASE SQL EDITOR:
--   1. Replace 'nitishconstructionservices@gmail.com' below with your actual admin email(s),
--      e.g. ('nitish@gmail.com') or ('owner@gmail.com', 'partner@gmail.com').
--   2. In Supabase Dashboard → Authentication → Providers → Email:
--      Disable "Allow new users to sign up" so zero public sign-ups can occur,
--      and create your admin user under Authentication → Users → Add User.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Drop ALL existing policies on all 14 NCS Account tables & revoke anon
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
  pol record;
begin
  foreach tbl in array array[
    'sites',
    'receipts',
    'expenses',
    'loans',
    'loan_repayments',
    'partner_ledger',
    'fund_transfers',
    'rambol_expenses',
    'labour_workers',
    'labour_attendance',
    'other_received',
    'party_balances',
    'settings_options',
    'app_config'
  ]
  loop
    -- Drop every old permissive / anon / legacy policy on this table
    for pol in
      select policyname
      from pg_policies
      where schemaname = 'public' and tablename = tbl
    loop
      execute format('drop policy if exists %I on public.%I;', pol.policyname, tbl);
    end loop;

    -- Enable strict Row Level Security
    execute format('alter table public.%I enable row level security;', tbl);

    -- Revoke all direct public & anon privileges so the public anon key cannot access anything
    execute format('revoke all on table public.%I from anon, public;', tbl);

    -- Grant DML strictly to authenticated role (enforced by RLS below) and service_role
    execute format('grant select, insert, update, delete on table public.%I to authenticated;', tbl);
    execute format('grant all on table public.%I to service_role;', tbl);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 2. Strict Admin-Only Policies (1 policy per table — JWT email allowlist)
--    Replace 'nitishconstructionservices@gmail.com' with your authorized admin email(s).
-- ----------------------------------------------------------------------------

create policy "ncs_strict_admin_sites"
  on public.sites
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_receipts"
  on public.receipts
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_expenses"
  on public.expenses
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_loans"
  on public.loans
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_loan_repayments"
  on public.loan_repayments
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_partner_ledger"
  on public.partner_ledger
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_fund_transfers"
  on public.fund_transfers
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_rambol_expenses"
  on public.rambol_expenses
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_labour_workers"
  on public.labour_workers
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_labour_attendance"
  on public.labour_attendance
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_other_received"
  on public.other_received
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_party_balances"
  on public.party_balances
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_settings_options"
  on public.settings_options
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));

create policy "ncs_strict_admin_app_config"
  on public.app_config
  for all
  to authenticated
  using (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'))
  with check (auth.role() = 'authenticated' and lower(auth.jwt() ->> 'email') in ('nitishconstructionservices@gmail.com'));
