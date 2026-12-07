-- Pinbirds Social Intelligence: public Facebook and YouTube metrics.
-- Run once in Supabase SQL Editor before deploying the updated Edge Function.

alter table public.pb_social_accounts
  add column if not exists youtube_channel_id text,
  add column if not exists total_views bigint,
  add column if not exists platform_data_updated_at timestamptz;

alter table public.pb_social_metric_snapshots
  add column if not exists total_views bigint;

create index if not exists pb_social_accounts_youtube_channel_idx
  on public.pb_social_accounts(youtube_channel_id)
  where youtube_channel_id is not null;
