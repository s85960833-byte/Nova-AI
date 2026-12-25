-- Tenant-aware isolation for operational records.
-- Legacy rows retain strict owner-only access (tenant_id IS NULL).
-- Tenant rows are shared only with active tenant members through RLS.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter table public.ops_pilot_approvals
  add column if not exists tenant_id uuid references public.ops_pilot_tenants(id) on delete restrict;
alter table public.ops_pilot_audit_events
  add column if not exists tenant_id uuid references public.ops_pilot_tenants(id) on delete restrict;
alter table public.ops_pilot_specialist_runs
  add column if not exists tenant_id uuid references public.ops_pilot_tenants(id) on delete restrict;

create index if not exists ops_pilot_approvals_tenant_created_idx
  on public.ops_pilot_approvals (tenant_id, created_at desc) where tenant_id is not null;
create index if not exists ops_pilot_audit_tenant_created_idx
  on public.ops_pilot_audit_events (tenant_id, created_at desc) where tenant_id is not null;
create index if not exists ops_pilot_specialist_runs_tenant_created_idx
  on public.ops_pilot_specialist_runs (tenant_id, created_at desc) where tenant_id is not null;

alter table public.ops_pilot_approvals enable row level security;
alter table public.ops_pilot_approvals force row level security;
alter table public.ops_pilot_audit_events enable row level security;
alter table public.ops_pilot_audit_events force row level security;
alter table public.ops_pilot_specialist_runs enable row level security;
alter table public.ops_pilot_specialist_runs force row level security;

drop policy if exists ops_pilot_approvals_owner_select on public.ops_pilot_approvals;
drop policy if exists ops_pilot_approvals_owner_insert on public.ops_pilot_approvals;
drop policy if exists ops_pilot_approvals_owner_pending_update on public.ops_pilot_approvals;
create policy ops_pilot_approvals_scope_select on public.ops_pilot_approvals
for select to authenticated
using (
  (tenant_id is null and owner_id = (select auth.uid()))
  or (tenant_id is not null and exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = ops_pilot_approvals.tenant_id
      and m.user_id = (select auth.uid())
  ))
);
create policy ops_pilot_approvals_scope_insert on public.ops_pilot_approvals
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and (
    tenant_id is null
    or exists (
      select 1 from public.ops_pilot_tenant_memberships m
      where m.tenant_id = ops_pilot_approvals.tenant_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin', 'operator')
    )
  )
);
create policy ops_pilot_approvals_scope_update on public.ops_pilot_approvals
for update to authenticated
using (
  status = 'pending'
  and (
    (tenant_id is null and owner_id = (select auth.uid()))
    or (tenant_id is not null and exists (
      select 1 from public.ops_pilot_tenant_memberships m
      where m.tenant_id = ops_pilot_approvals.tenant_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin', 'operator')
    ))
  )
)
with check (
  status in ('approved', 'rejected', 'cancelled')
  and (
    (tenant_id is null and owner_id = (select auth.uid()))
    or (tenant_id is not null and exists (
      select 1 from public.ops_pilot_tenant_memberships m
      where m.tenant_id = ops_pilot_approvals.tenant_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin', 'operator')
    ))
  )
);

drop policy if exists ops_pilot_audit_owner_select on public.ops_pilot_audit_events;
create policy ops_pilot_audit_scope_select on public.ops_pilot_audit_events
for select to authenticated
using (
  (tenant_id is null and owner_id = (select auth.uid()))
  or (tenant_id is not null and exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = ops_pilot_audit_events.tenant_id
      and m.user_id = (select auth.uid())
  ))
);

drop policy if exists ops_pilot_specialist_runs_owner_select on public.ops_pilot_specialist_runs;
drop policy if exists ops_pilot_specialist_runs_owner_insert on public.ops_pilot_specialist_runs;
create policy ops_pilot_specialist_runs_scope_select on public.ops_pilot_specialist_runs
for select to authenticated
using (
  (tenant_id is null and owner_id = (select auth.uid()))
  or (tenant_id is not null and exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = ops_pilot_specialist_runs.tenant_id
      and m.user_id = (select auth.uid())
  ))
);
create policy ops_pilot_specialist_runs_scope_insert on public.ops_pilot_specialist_runs
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and (
    tenant_id is null
    or exists (
      select 1 from public.ops_pilot_tenant_memberships m
      where m.tenant_id = ops_pilot_specialist_runs.tenant_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin', 'operator')
    )
  )
);

create or replace function private.ops_pilot_record_approval_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.ops_pilot_audit_events
      (owner_id, tenant_id, agent_id, event_type, approval_id, action, metadata)
    values
      (new.owner_id, new.tenant_id, new.agent_id, 'approval.requested', new.id, new.action, '{}'::jsonb);
  elsif tg_op = 'UPDATE'
    and old.status = 'pending'
    and new.status in ('approved', 'rejected', 'cancelled') then
    insert into public.ops_pilot_audit_events
      (owner_id, tenant_id, agent_id, event_type, approval_id, action, metadata)
    values
      (new.owner_id, new.tenant_id, new.agent_id, 'approval.' || new.status, new.id, new.action, '{}'::jsonb);
  end if;
  return new;
end;
$$;
revoke all on function private.ops_pilot_record_approval_audit() from public, anon, authenticated;

comment on column public.ops_pilot_approvals.tenant_id is
  'Nullable for legacy personal records; non-null records are visible to tenant members under RLS.';
comment on column public.ops_pilot_audit_events.tenant_id is
  'Inherited from approval by trusted trigger; nullable for legacy personal records.';
comment on column public.ops_pilot_specialist_runs.tenant_id is
  'Nullable for legacy personal runs; non-null records are visible to tenant members under RLS.';
commit;
