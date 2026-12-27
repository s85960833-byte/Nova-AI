-- Final production hardening: enforce RLS for the OAuth token table and cover the composite agent ownership FK.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
alter table public.ops_pilot_google_connections force row level security;
create index if not exists nova_agent_runs_agent_owner_idx
  on public.nova_agent_runs (agent_id, owner_id);
commit;
