-- NOVA Agent Studio core schema.
-- Apply only to the dedicated NOVA Agent Studio Supabase project.
-- Every public table has RLS enabled; access is restricted to the signed-in owner.

create table if not exists public.nova_agents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  template_id text not null check (template_id in ('support', 'sales', 'research', 'operations', 'content', 'custom')),
  task text not null check (char_length(task) between 8 and 2000),
  audience text not null default '' check (char_length(audience) <= 300),
  guardrail text not null check (char_length(guardrail) between 5 and 1000),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table if not exists public.nova_agent_runs (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null,
  owner_id uuid not null default auth.uid(),
  input text not null check (char_length(input) between 2 and 8000),
  output text not null check (char_length(output) between 1 and 12000),
  status text not null check (status in ('succeeded')),
  model text not null check (char_length(model) between 1 and 120),
  prompt_tokens integer check (prompt_tokens is null or prompt_tokens >= 0),
  completion_tokens integer check (completion_tokens is null or completion_tokens >= 0),
  created_at timestamptz not null default now(),
  constraint nova_agent_runs_agent_owner_fk
    foreign key (agent_id, owner_id)
    references public.nova_agents (id, owner_id)
    on delete cascade
);

create index if not exists nova_agents_owner_created_idx
  on public.nova_agents (owner_id, created_at desc);
create index if not exists nova_agent_runs_owner_created_idx
  on public.nova_agent_runs (owner_id, created_at desc);
create index if not exists nova_agent_runs_agent_created_idx
  on public.nova_agent_runs (agent_id, created_at desc);

create or replace function public.nova_set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists nova_agents_set_updated_at on public.nova_agents;
create trigger nova_agents_set_updated_at
before update on public.nova_agents
for each row execute function public.nova_set_updated_at();

alter table public.nova_agents enable row level security;
alter table public.nova_agent_runs enable row level security;

revoke all on public.nova_agents from anon, public;
revoke all on public.nova_agent_runs from anon, public;
grant select, insert, update, delete on public.nova_agents to authenticated;
grant select, insert, delete on public.nova_agent_runs to authenticated;

drop policy if exists nova_agents_owner_all on public.nova_agents;
create policy nova_agents_owner_all
on public.nova_agents
for all
to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

drop policy if exists nova_agent_runs_owner_select on public.nova_agent_runs;
create policy nova_agent_runs_owner_select
on public.nova_agent_runs
for select
to authenticated
using ((select auth.uid()) = owner_id);

drop policy if exists nova_agent_runs_owner_insert on public.nova_agent_runs;
create policy nova_agent_runs_owner_insert
on public.nova_agent_runs
for insert
to authenticated
with check ((select auth.uid()) = owner_id);

drop policy if exists nova_agent_runs_owner_delete on public.nova_agent_runs;
create policy nova_agent_runs_owner_delete
on public.nova_agent_runs
for delete
to authenticated
using ((select auth.uid()) = owner_id);

comment on table public.nova_agents is
  'User-owned NOVA Agent Studio workflow definitions; no external execution permissions are stored.';
comment on table public.nova_agent_runs is
  'User-owned NOVA model outputs for human review; the initial runtime performs no external actions.';


-- A private, atomic UTC-day usage ledger keeps the initial free runtime bounded.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;

create table if not exists private.nova_agent_daily_usage (
  owner_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  run_count integer not null check (run_count between 0 and 10),
  primary key (owner_id, usage_date)
);
revoke all on table private.nova_agent_daily_usage from public, anon, authenticated, service_role;

-- Safe readiness probe: returns only whether the required tables exist.
create or replace function public.nova_agent_studio_health()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select
    pg_catalog.to_regclass('public.nova_agents') is not null
    and pg_catalog.to_regclass('public.nova_agent_runs') is not null;
$$;
revoke all on function public.nova_agent_studio_health() from public;
grant execute on function public.nova_agent_studio_health() to anon, authenticated;

-- Atomic per-user daily run claim. Secrets and usage rows stay server-side.
create or replace function public.nova_claim_agent_run()
returns table (allowed boolean, runs_used integer, daily_limit integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  current_count integer;
begin
  if actor is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;

  insert into private.nova_agent_daily_usage (owner_id, usage_date, run_count)
  values (actor, (pg_catalog.now() at time zone 'utc')::date, 1)
  on conflict (owner_id, usage_date)
  do update
    set run_count = private.nova_agent_daily_usage.run_count + 1
    where private.nova_agent_daily_usage.run_count < 10
  returning run_count into current_count;

  if not found then
    select usage.run_count into current_count
    from private.nova_agent_daily_usage as usage
    where usage.owner_id = actor
      and usage.usage_date = (pg_catalog.now() at time zone 'utc')::date;
    return query select false, current_count, 10;
  else
    return query select true, current_count, 10;
  end if;
end;
$$;
revoke all on function public.nova_claim_agent_run() from public, anon;
grant execute on function public.nova_claim_agent_run() to authenticated;

comment on function public.nova_agent_studio_health() is
  'Returns only whether the NOVA Agent Studio schema exists; exposes no user data.';
comment on function public.nova_claim_agent_run() is
  'Atomically limits each authenticated user to ten text-only agent run attempts per UTC day.';
