-- ============================================================================
-- Nitish Construction Services (NCS) — Supabase Schema
-- Run this script in Supabase Dashboard → SQL Editor
-- Includes public website enquiries + full NCS Account Dashboard tables & seeds
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 0. Website Contact Form Enquiries (preserved from public website)
-- ----------------------------------------------------------------------------
create table if not exists public.enquiries (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 120),
  phone       text not null check (char_length(phone) between 7 and 20),
  email       text check (email is null or char_length(email) <= 200),
  service     text check (service is null or char_length(service) <= 100),
  location    text check (location is null or char_length(location) <= 200),
  message     text check (message is null or char_length(message) <= 2000),
  status      text not null default 'new'
);

alter table public.enquiries enable row level security;

drop policy if exists "Website can submit enquiries" on public.enquiries;
create policy "Website can submit enquiries"
  on public.enquiries
  for insert
  to anon
  with check (status = 'new');

-- ----------------------------------------------------------------------------
-- 1. Sites / Projects
-- ----------------------------------------------------------------------------
create table if not exists public.sites (
  id                  uuid primary key default gen_random_uuid(),
  created_at          timestamptz default now(),
  site_name           text unique not null,
  client_name         text,
  location            text,
  contract_value      numeric default 0,
  start_date          date,
  expected_completion date,
  actual_completion   date,
  status              text default 'Ongoing',
  notes               text
);

-- ----------------------------------------------------------------------------
-- 2. Receipts (Client Payments Received)
-- ----------------------------------------------------------------------------
create table if not exists public.receipts (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz default now(),
  date          date not null,
  site_name     text,
  amount        numeric not null,
  payment_mode  text,
  received_by   text,
  reference_no  text,
  notes         text
);

-- ----------------------------------------------------------------------------
-- 3. Expenses (Site-Tagged & Shared/General Business Spend)
-- ----------------------------------------------------------------------------
create table if not exists public.expenses (
  id                 uuid primary key default gen_random_uuid(),
  created_at         timestamptz default now(),
  date               date not null,
  site_name          text,
  category           text not null,
  description        text,
  amount             numeric not null,
  payment_mode       text,
  paid_by            text,
  vendor_labour_name text,
  notes              text
);

-- ----------------------------------------------------------------------------
-- 4. Loans & Liabilities
-- ----------------------------------------------------------------------------
create table if not exists public.loans (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz default now(),
  loan_id       text unique not null,
  lender        text not null,
  loan_type     text,
  amount_taken  numeric not null,
  date_taken    date,
  interest_rate numeric default 0,
  notes         text
);

-- ----------------------------------------------------------------------------
-- 5. Loan Repayments
-- ----------------------------------------------------------------------------
create table if not exists public.loan_repayments (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz default now(),
  date         date not null,
  loan_id      text not null references public.loans(loan_id) on update cascade on delete cascade,
  amount_paid  numeric not null,
  paid_by      text,
  payment_mode text,
  notes        text
);

-- ----------------------------------------------------------------------------
-- 6. Partner Ledger (Capital Introduced & Drawings)
-- ----------------------------------------------------------------------------
create table if not exists public.partner_ledger (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz default now(),
  date             date not null,
  partner          text not null,
  transaction_type text not null,
  amount           numeric not null,
  payment_mode     text,
  notes            text
);

-- ----------------------------------------------------------------------------
-- 7. Fund Transfers (Partner Expense Tracker / Sheet2)
-- ----------------------------------------------------------------------------
create table if not exists public.fund_transfers (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz default now(),
  date         date,
  from_partner text not null,
  to_partner   text not null,
  amount       numeric not null,
  payment_mode text,
  notes        text
);

-- ----------------------------------------------------------------------------
-- 8. Rambol Expenses (Rolling Cash Book)
-- ----------------------------------------------------------------------------
create table if not exists public.rambol_expenses (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz default now(),
  date        date,
  description text,
  by_whom     text,
  receipts    numeric default 0,
  expenses    numeric default 0,
  sort_order  int
);

-- ----------------------------------------------------------------------------
-- 9. Labour Workers
-- ----------------------------------------------------------------------------
create table if not exists public.labour_workers (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz default now(),
  s_no        int,
  name        text unique not null,
  designation text,
  daily_rate  numeric not null default 500
);

-- ----------------------------------------------------------------------------
-- 10. Labour Attendance & Daily Cash Advances
-- ----------------------------------------------------------------------------
create table if not exists public.labour_attendance (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz default now(),
  worker_id     uuid not null references public.labour_workers(id) on delete cascade,
  work_date     date not null,
  hours_worked  numeric default 0,
  advance_taken numeric default 0,
  unique (worker_id, work_date)
);

-- ----------------------------------------------------------------------------
-- 11. Other Received Amount
-- ----------------------------------------------------------------------------
create table if not exists public.other_received (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  date       date,
  source     text not null,
  amount     numeric not null
);

-- ----------------------------------------------------------------------------
-- 12. Party / Worker Balances
-- ----------------------------------------------------------------------------
create table if not exists public.party_balances (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  name       text not null,
  amount     numeric not null,
  notes      text
);

-- ----------------------------------------------------------------------------
-- 13. Settings Options (Dropdown Lists & Profit Deduction Flags)
-- ----------------------------------------------------------------------------
create table if not exists public.settings_options (
  id                 uuid primary key default gen_random_uuid(),
  created_at         timestamptz default now(),
  list_type          text not null,
  value              text not null,
  deduct_from_profit boolean default true,
  unique (list_type, value)
);

-- ----------------------------------------------------------------------------
-- 14. App Config (Key-Value Settings)
-- ----------------------------------------------------------------------------
create table if not exists public.app_config (
  key        text primary key,
  value      text not null,
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- Useful Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_receipts_date on public.receipts(date);
create index if not exists idx_receipts_site on public.receipts(site_name);
create index if not exists idx_expenses_date on public.expenses(date);
create index if not exists idx_expenses_site on public.expenses(site_name);
create index if not exists idx_expenses_category on public.expenses(category);
create index if not exists idx_loan_repayments_loan_id on public.loan_repayments(loan_id);
create index if not exists idx_rambol_sort_order on public.rambol_expenses(sort_order);
create index if not exists idx_labour_attendance_date on public.labour_attendance(work_date);

-- ----------------------------------------------------------------------------
-- Row Level Security (Permissive policies for immediate anon/authenticated use)
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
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
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "ncs_full_access_%s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "ncs_full_access_%s" on public.%I for all to anon, authenticated using (true) with check (true);',
      tbl, tbl
    );
    execute format('grant all on table public.%I to anon, authenticated, service_role;', tbl);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Default Seed Data for settings_options & app_config
-- ----------------------------------------------------------------------------
insert into public.settings_options (list_type, value, deduct_from_profit) values
  -- Expense Categories
  ('expense_category', 'Labour Wages', true),
  ('expense_category', 'Shuttering Material - Purchase', false),
  ('expense_category', 'Shuttering Material - Rental', true),
  ('expense_category', 'Transport & Loading', true),
  ('expense_category', 'Site Rent', true),
  ('expense_category', 'Equipment Purchase', false),
  ('expense_category', 'Fuel & Diesel', true),
  ('expense_category', 'Site Food & Misc', true),
  ('expense_category', 'Office & Admin', true),
  ('expense_category', 'Other', true),
  ('expense_category', 'Equipment Maintenance & Repair', true),
  -- Payment Modes
  ('payment_mode', 'Cash', true),
  ('payment_mode', 'Bank Transfer', true),
  ('payment_mode', 'UPI', true),
  ('payment_mode', 'Cheque', true),
  ('payment_mode', 'Other', true),
  -- Partners
  ('partner', 'Investor', true),
  ('partner', 'Manager', true),
  -- Site Status
  ('site_status', 'Ongoing', true),
  ('site_status', 'Completed', true),
  ('site_status', 'On Hold', true),
  -- Loan Type
  ('loan_type', 'Bank Loan', true),
  ('loan_type', 'Private Loan', true),
  ('loan_type', 'Supplier Credit', true),
  ('loan_type', 'Other', true),
  -- Ledger Txn Type
  ('ledger_txn_type', 'Capital Introduced', true),
  ('ledger_txn_type', 'Drawing', true),
  ('ledger_txn_type', 'Other', true)
on conflict (list_type, value) do update
  set deduct_from_profit = excluded.deduct_from_profit;

insert into public.app_config (key, value) values
  ('cash_flow_start_month', '2026-04-01'),
  ('opening_cash_balance', '0'),
  ('manager_profit_share_pct', '50')
on conflict (key) do nothing;
