-- Allow a creator to see their own tenant row during atomic owner-membership bootstrap.
-- This avoids SECURITY DEFINER privileges: tenant creation stays SECURITY INVOKER.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

drop policy if exists ops_pilot_tenants_member_select on public.ops_pilot_tenants;
create policy ops_pilot_tenants_member_select on public.ops_pilot_tenants
for select to authenticated
using (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = ops_pilot_tenants.id
      and m.user_id = (select auth.uid())
  )
);

comment on policy ops_pilot_tenants_member_select on public.ops_pilot_tenants is
  'Tenant members can read their tenant; creator can read the just-created row to bootstrap the initial owner membership without elevated function privileges.';
commit;
