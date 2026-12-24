-- Shared Ops Pilot Official approval and append-only audit foundation.
-- Apply only after confirming the dedicated project and reviewing the complete migration set.
-- This migration does not enable any external-action executor.

create table if not exists public.ops_pilot_approvals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  agent_id text not null check (agent_id in ('opspilot', 'marketing', 'revops')),
  action text not null check (action ~ '^[a-z][a-z0-9_]{1,63}$'),
  payload_sha256 text not null check (payload_sha256 ~ '^[0-9a-f]{64}  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  expires_at timestamptz not null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at),
  check ((status = 'pending' and decided_at is null) or (status <> 'pending' and decided_at is not null))
);

create index if not exists ops_pilot_approvals_owner_created_idx
  on public.ops_pilot_approvals (owner_id, created_at desc);
create index if not exists ops_pilot_approvals_pending_idx
  on public.ops_pilot_approvals (owner_id, expires_at)
  where status = 'pending';

create table if not exists public.ops_pilot_audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  agent_id text not null check (agent_id in ('opspilot', 'marketing', 'revops')),
  event_type text not null check (event_type in ('approval.requested', 'approval.approved', 'approval.rejected', 'approval.cancelled')),
  approval_id uuid not null references public.ops_pilot_approvals(id) on delete restrict,
  action text not null check (action ~ '^[a-z][a-z0-9_]{1,63}$'),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists ops_pilot_audit_owner_created_idx
  on public.ops_pilot_audit_events (owner_id, created_at desc);
create index if not exists ops_pilot_audit_approval_idx
  on public.ops_pilot_audit_events (approval_id, created_at);

alter table public.ops_pilot_approvals enable row level security;
alter table public.ops_pilot_audit_events enable row level security;

revoke all on public.ops_pilot_approvals from anon, authenticated, public;
revoke all on public.ops_pilot_audit_events from anon, authenticated, public;
grant select, insert, update on public.ops_pilot_approvals to authenticated;
grant select, insert on public.ops_pilot_audit_events to authenticated;

drop policy if exists ops_pilot_approvals_owner_select on public.ops_pilot_approvals;
create policy ops_pilot_approvals_owner_select on public.ops_pilot_approvals
for select to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists ops_pilot_approvals_owner_insert on public.ops_pilot_approvals;
create policy ops_pilot_approvals_owner_insert on public.ops_pilot_approvals
for insert to authenticated with check ((select auth.uid()) = owner_id);

drop policy if exists ops_pilot_approvals_owner_pending_update on public.ops_pilot_approvals;
create policy ops_pilot_approvals_owner_pending_update on public.ops_pilot_approvals
for update to authenticated
using ((select auth.uid()) = owner_id and status = 'pending')
with check ((select auth.uid()) = owner_id and status in ('approved', 'rejected', 'cancelled'));

drop policy if exists ops_pilot_audit_owner_select on public.ops_pilot_audit_events;
create policy ops_pilot_audit_owner_select on public.ops_pilot_audit_events
for select to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists ops_pilot_audit_owner_insert on public.ops_pilot_audit_events;
create policy ops_pilot_audit_owner_insert on public.ops_pilot_audit_events
for insert to authenticated with check (
  (select auth.uid()) = owner_id and exists (
    select 1 from public.ops_pilot_approvals a
    where a.id = ops_pilot_audit_events.approval_id and a.owner_id = (select auth.uid())
      and a.agent_id = ops_pilot_audit_events.agent_id and a.action = ops_pilot_audit_events.action
  )
);

comment on table public.ops_pilot_approvals is
  'Owner-scoped approval decisions; approval records do not execute external actions.';
comment on table public.ops_pilot_audit_events is
  'Append-only owner-scoped audit trail for approval lifecycle events; no update/delete grants.';
),
  payload_ciphertext text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  expires_at timestamptz not null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at),
  check ((status = 'pending' and decided_at is null) or (status <> 'pending' and decided_at is not null))
);

create index if not exists ops_pilot_approvals_owner_created_idx
  on public.ops_pilot_approvals (owner_id, created_at desc);
create index if not exists ops_pilot_approvals_pending_idx
  on public.ops_pilot_approvals (owner_id, expires_at)
  where status = 'pending';

create table if not exists public.ops_pilot_audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  agent_id text not null check (agent_id in ('opspilot', 'marketing', 'revops')),
  event_type text not null check (event_type in ('approval.requested', 'approval.approved', 'approval.rejected', 'approval.cancelled')),
  approval_id uuid not null references public.ops_pilot_approvals(id) on delete restrict,
  action text not null check (action ~ '^[a-z][a-z0-9_]{1,63}$'),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists ops_pilot_audit_owner_created_idx
  on public.ops_pilot_audit_events (owner_id, created_at desc);
create index if not exists ops_pilot_audit_approval_idx
  on public.ops_pilot_audit_events (approval_id, created_at);

alter table public.ops_pilot_approvals enable row level security;
alter table public.ops_pilot_audit_events enable row level security;

revoke all on public.ops_pilot_approvals from anon, authenticated, public;
revoke all on public.ops_pilot_audit_events from anon, authenticated, public;
grant select, insert, update on public.ops_pilot_approvals to authenticated;
grant select, insert on public.ops_pilot_audit_events to authenticated;

drop policy if exists ops_pilot_approvals_owner_select on public.ops_pilot_approvals;
create policy ops_pilot_approvals_owner_select on public.ops_pilot_approvals
for select to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists ops_pilot_approvals_owner_insert on public.ops_pilot_approvals;
create policy ops_pilot_approvals_owner_insert on public.ops_pilot_approvals
for insert to authenticated with check ((select auth.uid()) = owner_id);

drop policy if exists ops_pilot_approvals_owner_pending_update on public.ops_pilot_approvals;
create policy ops_pilot_approvals_owner_pending_update on public.ops_pilot_approvals
for update to authenticated
using ((select auth.uid()) = owner_id and status = 'pending')
with check ((select auth.uid()) = owner_id and status in ('approved', 'rejected', 'cancelled'));

drop policy if exists ops_pilot_audit_owner_select on public.ops_pilot_audit_events;
create policy ops_pilot_audit_owner_select on public.ops_pilot_audit_events
for select to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists ops_pilot_audit_owner_insert on public.ops_pilot_audit_events;
create policy ops_pilot_audit_owner_insert on public.ops_pilot_audit_events
for insert to authenticated with check (
  (select auth.uid()) = owner_id and exists (
    select 1 from public.ops_pilot_approvals a
    where a.id = ops_pilot_audit_events.approval_id and a.owner_id = (select auth.uid())
      and a.agent_id = ops_pilot_audit_events.agent_id and a.action = ops_pilot_audit_events.action
  )
);

comment on table public.ops_pilot_approvals is
  'Owner-scoped approval decisions; approval records do not execute external actions.';
comment on table public.ops_pilot_audit_events is
  'Append-only owner-scoped audit trail for approval lifecycle events; no update/delete grants.';
