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
