-- Require an active tenant for every tenant-scoped approval insert.
-- The dual-approval workflow must not let suspended tenant members create proposals.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

drop policy if exists ops_pilot_approvals_scope_insert on public.ops_pilot_approvals;
create policy ops_pilot_approvals_scope_insert on public.ops_pilot_approvals
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and (
    tenant_id is null
    or exists (
      select 1
      from public.ops_pilot_tenant_memberships m
      join public.ops_pilot_tenants t on t.id = m.tenant_id
      where m.tenant_id = ops_pilot_approvals.tenant_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin', 'manager', 'operator')
        and t.status = 'active'
    )
  )
);

commit;
