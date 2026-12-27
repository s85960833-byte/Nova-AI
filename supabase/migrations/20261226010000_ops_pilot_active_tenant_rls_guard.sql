-- Enforce active tenant status at the database boundary as well as API preflight.
-- Membership alone is insufficient after a tenant is suspended.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

drop policy if exists ops_pilot_approvals_scope_select on public.ops_pilot_approvals;
create policy ops_pilot_approvals_scope_select on public.ops_pilot_approvals
for select to authenticated
using (
  (tenant_id is null and owner_id = (select auth.uid()))
  or (tenant_id is not null and exists (
    select 1 from public.ops_pilot_tenants t
    join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
    where t.id = ops_pilot_approvals.tenant_id
      and t.status = 'active'
      and m.user_id = (select auth.uid())
  ))
);

drop policy if exists ops_pilot_approvals_scope_insert on public.ops_pilot_approvals;
create policy ops_pilot_approvals_scope_insert on public.ops_pilot_approvals
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and (
    tenant_id is null
    or exists (
      select 1 from public.ops_pilot_tenants t
      join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
      where t.id = ops_pilot_approvals.tenant_id
        and t.status = 'active'
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin', 'operator')
    )
  )
);

drop policy if exists ops_pilot_approvals_scope_update on public.ops_pilot_approvals;
create policy ops_pilot_approvals_scope_update on public.ops_pilot_approvals
for update to authenticated
using (
  status = 'pending'
  and (
    (tenant_id is null and owner_id = (select auth.uid()))
    or (tenant_id is not null and exists (
      select 1 from public.ops_pilot_tenants t
      join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
      where t.id = ops_pilot_approvals.tenant_id
        and t.status = 'active'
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
      select 1 from public.ops_pilot_tenants t
      join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
      where t.id = ops_pilot_approvals.tenant_id
        and t.status = 'active'
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin', 'operator')
    ))
  )
);

drop policy if exists ops_pilot_audit_scope_select on public.ops_pilot_audit_events;
create policy ops_pilot_audit_scope_select on public.ops_pilot_audit_events
for select to authenticated
using (
  (tenant_id is null and owner_id = (select auth.uid()))
  or (tenant_id is not null and exists (
    select 1 from public.ops_pilot_tenants t
    join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
    where t.id = ops_pilot_audit_events.tenant_id
      and t.status = 'active'
      and m.user_id = (select auth.uid())
  ))
);

drop policy if exists ops_pilot_specialist_runs_scope_select on public.ops_pilot_specialist_runs;
create policy ops_pilot_specialist_runs_scope_select on public.ops_pilot_specialist_runs
for select to authenticated
using (
  (tenant_id is null and owner_id = (select auth.uid()))
  or (tenant_id is not null and exists (
    select 1 from public.ops_pilot_tenants t
    join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
    where t.id = ops_pilot_specialist_runs.tenant_id
      and t.status = 'active'
      and m.user_id = (select auth.uid())
  ))
);

drop policy if exists ops_pilot_specialist_runs_scope_insert on public.ops_pilot_specialist_runs;
create policy ops_pilot_specialist_runs_scope_insert on public.ops_pilot_specialist_runs
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and (
    tenant_id is null
    or exists (
      select 1 from public.ops_pilot_tenants t
      join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
      where t.id = ops_pilot_specialist_runs.tenant_id
        and t.status = 'active'
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin', 'operator')
    )
  )
);

commit;
