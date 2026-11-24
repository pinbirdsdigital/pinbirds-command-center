-- Pinbirds Command Center: persistent Social Intelligence, Client Accounts and Team Directory.
-- HubSpot remains the source of truth for companies, contacts, deals and tasks.
-- Run once in Supabase SQL Editor. No existing contact_inquiries or CRM tables are modified.

create extension if not exists pgcrypto;

create table if not exists public.pb_social_accounts (
  id uuid primary key default gen_random_uuid(),
  pb_id text not null unique default public.pb_generate_id('SOC'),
  company_hubspot_id text not null,
  company_pb_id text,
  company_name text not null,
  platform text not null check (platform in ('Instagram', 'Facebook', 'YouTube', 'LinkedIn')),
  username text not null,
  profile_url text,
  biography text,
  website text,
  followers_count bigint,
  following_count bigint,
  media_count bigint,
  average_engagement_rate numeric(10,4),
  last_post_at timestamptz,
  latest_media jsonb not null default '[]'::jsonb,
  source text not null default 'manual',
  sync_status text not null default 'manual',
  sync_error text,
  last_synced_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pb_social_accounts_platform_username_key unique (platform, username)
);

create index if not exists pb_social_accounts_company_idx
  on public.pb_social_accounts(company_hubspot_id);

create table if not exists public.pb_social_metric_snapshots (
  id uuid primary key default gen_random_uuid(),
  social_account_id uuid not null references public.pb_social_accounts(id) on delete cascade,
  followers_count bigint,
  following_count bigint,
  media_count bigint,
  engagement_rate numeric(10,4),
  captured_at timestamptz not null default now()
);

create index if not exists pb_social_metric_snapshots_account_time_idx
  on public.pb_social_metric_snapshots(social_account_id, captured_at desc);

create table if not exists public.pb_client_accounts (
  id uuid primary key default gen_random_uuid(),
  pb_id text not null unique default public.pb_generate_id('CLI'),
  hubspot_company_id text not null unique,
  company_pb_id text,
  company_name text not null,
  status text not null default 'Onboarding'
    check (status in ('Onboarding', 'Active', 'Paused', 'Completed', 'Former')),
  services text[] not null default '{}',
  monthly_retainer numeric(14,2) not null default 0 check (monthly_retainer >= 0),
  one_time_fee numeric(14,2) not null default 0 check (one_time_fee >= 0),
  contract_start date,
  contract_end date,
  renewal_date date,
  payment_status text not null default 'Not set'
    check (payment_status in ('Not set', 'Pending', 'Paid', 'Overdue', 'Part-paid')),
  account_manager text,
  notes text,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pb_client_accounts_status_idx
  on public.pb_client_accounts(status);

create table if not exists public.pb_team_directory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text,
  designation text,
  department text,
  responsibilities text[] not null default '{}',
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pb_social_accounts enable row level security;
alter table public.pb_social_metric_snapshots enable row level security;
alter table public.pb_client_accounts enable row level security;
alter table public.pb_team_directory enable row level security;

revoke all on public.pb_social_accounts from anon, authenticated;
revoke all on public.pb_social_metric_snapshots from anon, authenticated;
revoke all on public.pb_client_accounts from anon, authenticated;
revoke all on public.pb_team_directory from anon, authenticated;

grant all on public.pb_social_accounts to service_role;
grant all on public.pb_social_metric_snapshots to service_role;
grant all on public.pb_client_accounts to service_role;
grant all on public.pb_team_directory to service_role;
