-- Owner-scoped run history for the three isolated Ops Pilot Official specialists.
-- Apply only to the confirmed dedicated project after migration review.

create table if not exists public.ops_pilot_specialist_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  agent_id text not null check (agent_id in ('opspilot', 'marketing', 'revops')),
  input text not null check (char_length(input) between 2 and 8000),
  output text not null check (char_length(output) between 1 and 12000),
  model text not null check (char_length(model) between 1 and 120),
  prompt_tokens integer check (prompt_tokens is null or prompt_tokens >= 0),
  completion_tokens integer check (completion_tokens is null or completion_tokens >= 0),
  created_at timestamptz not null default now()
);

create index if not exists ops_pilot_specialist_runs_owner_created_idx
  on public.ops_pilot_specialist_runs (owner_id, created_at desc);
create index if not exists ops_pilot_specialist_runs_agent_created_idx
  on public.ops_pilot_specialist_runs (owner_id, agent_id, created_at desc);

alter table public.ops_pilot_specialist_runs enable row level security;
revoke all on public.ops_pilot_specialist_runs from anon, authenticated, public;
grant select, insert on public.ops_pilot_specialist_runs to authenticated;

drop policy if exists ops_pilot_specialist_runs_owner_select on public.ops_pilot_specialist_runs;
create policy ops_pilot_specialist_runs_owner_select on public.ops_pilot_specialist_runs
for select to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists ops_pilot_specialist_runs_owner_insert on public.ops_pilot_specialist_runs;
create policy ops_pilot_specialist_runs_owner_insert on public.ops_pilot_specialist_runs
for insert to authenticated with check ((select auth.uid()) = owner_id);

comment on table public.ops_pilot_specialist_runs is
  'Owner-scoped model drafts from OpsPilot, Marketing Agent, and RevOps AI Studio; no external actions.';
