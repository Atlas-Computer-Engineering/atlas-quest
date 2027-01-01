-- Run this entire file in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.atlas_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  github_username text not null,
  display_name text not null,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  question_ids integer[] not null,
  answer_key integer[] not null,
  score integer,
  answers integer[],
  duration_seconds integer,
  created_at timestamptz not null default now()
);

alter table public.atlas_attempts enable row level security;
revoke all on public.atlas_attempts from anon, authenticated;
grant select, insert, update on public.atlas_attempts to service_role;

create index if not exists atlas_attempts_user_idx on public.atlas_attempts(user_id);
create index if not exists atlas_attempts_submitted_idx on public.atlas_attempts(submitted_at desc);

create or replace view public.atlas_leaderboard as
select
  user_id,
  display_name,
  github_username,
  max(score) as best_score,
  count(*) filter (where submitted_at is not null)::int as attempt_count,
  max(started_at) as last_started_at
from public.atlas_attempts
where submitted_at is not null
group by user_id, display_name, github_username;

grant select on public.atlas_leaderboard to anon, authenticated;
alter view public.atlas_leaderboard set (security_invoker = true);
