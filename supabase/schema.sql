-- Run this once in Supabase → SQL Editor.
-- Creates the table that stores contact-form enquiries.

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

-- Row Level Security: the public website may only INSERT.
-- Nobody can read enquiries with the public (anon) key — view them in the Supabase dashboard.
alter table public.enquiries enable row level security;

drop policy if exists "Website can submit enquiries" on public.enquiries;
create policy "Website can submit enquiries"
  on public.enquiries
  for insert
  to anon
  with check (status = 'new');
