-- Run this in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.learners (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  whatsapp text not null,
  country text not null,
  course_name text not null,
  payment_status text not null default 'pending' check (payment_status in ('pending','submitted','verified','rejected')),
  created_at timestamptz not null default now()
);

-- Browser clients must not be able to read or write learner records.
alter table public.learners enable row level security;
revoke all on table public.learners from anon, authenticated;
-- Server API uses SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS. Never expose it in NEXT_PUBLIC_* variables.
