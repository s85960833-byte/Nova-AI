-- Tenant-scoped incident registry. No machine-control or external execution surface.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create table if not exists public.ops_pilot_incidents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.ops_pilot_tenants(id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  idempotency_key text not null check (char_length(btrim(idempotency_key)) between 1 and 240),
  asset_id text not null check (char_length(btrim(asset_id)) between 1 and 240),
  title text not null check (char_length(btrim(title)) between 1 and 240),
  summary text not null check (char_length(btrim(summary)) between 1 and 240),
  source text not null check (source in ('authorized_connector','customer_operator','approved_gateway')),
  occurred_at timestamptz not null,
  severity text not null check (severity in ('P0','P1','P2','P3')),
  status text not null default 'detected' check (status in ('detected','triaged','diagnosing','monitoring','awaiting_human','escalated','resolved','closed')),
  automation text not null check (automation in ('stop_and_escalate','read_only_diagnostics')),
  human_acknowledgement_required boolean not null default false,
  customer_consent_at timestamptz not null,
  scope_verified_at timestamptz not null,
  observations jsonb not null default '[]'::jsonb check (jsonb_typeof(observations) = 'array'),
  resolution_evidence_ref text,
  verified_at timestamptz,
  resolved_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, idempotency_key),
  check ((status in ('resolved','closed') and verified_at is not null) or status not in ('resolved','closed'))
);

create index if not exists ops_pilot_incidents_tenant_status_idx
  on public.ops_pilot_incidents (tenant_id, status, severity, created_at desc);

alter table public.ops_pilot_incidents enable row level security;
alter table public.ops_pilot_incidents force row level security;
revoke all on public.ops_pilot_incidents from public, anon, authenticated;
grant select, insert on public.ops_pilot_incidents to authenticated;
grant update (status, observations, updated_at, verified_at, resolution_evidence_ref, resolved_by)
  on public.ops_pilot_incidents to authenticated;

drop policy if exists ops_pilot_incidents_member_select on public.ops_pilot_incidents;
create policy ops_pilot_incidents_member_select on public.ops_pilot_incidents
for select to authenticated using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_incidents.tenant_id and m.user_id = (select auth.uid())
));

drop policy if exists ops_pilot_incidents_operator_insert on public.ops_pilot_incidents;
create policy ops_pilot_incidents_operator_insert on public.ops_pilot_incidents
for insert to authenticated with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = ops_pilot_incidents.tenant_id
      and m.user_id = (select auth.uid())
      and m.role in ('owner','admin','operator')
  )
);

drop policy if exists ops_pilot_incidents_operator_update on public.ops_pilot_incidents;
create policy ops_pilot_incidents_operator_update on public.ops_pilot_incidents
for update to authenticated
using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_incidents.tenant_id
    and m.user_id = (select auth.uid())
    and m.role in ('owner','admin','operator')
))
with check (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_incidents.tenant_id
    and m.user_id = (select auth.uid())
    and m.role in ('owner','admin','operator')
));

comment on table public.ops_pilot_incidents is
  'Tenant-scoped incident tracking only. This table does not authorize or execute machine, PLC, robot, service, or external actions.';
commit;
