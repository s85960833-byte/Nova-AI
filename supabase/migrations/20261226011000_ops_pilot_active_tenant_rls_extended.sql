-- Defense in depth: suspended tenants must be blocked by RLS, not only API preflight.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

drop policy if exists ops_pilot_connectors_member_select on public.ops_pilot_connectors;
create policy ops_pilot_connectors_member_select on public.ops_pilot_connectors
for select to authenticated
using (exists (
  select 1 from public.ops_pilot_tenants t
  join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
  where t.id = ops_pilot_connectors.tenant_id
    and t.status = 'active'
    and m.user_id = (select auth.uid())
));

drop policy if exists ops_pilot_connectors_admin_insert on public.ops_pilot_connectors;
create policy ops_pilot_connectors_admin_insert on public.ops_pilot_connectors
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.ops_pilot_tenants t
    join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
    where t.id = ops_pilot_connectors.tenant_id
      and t.status = 'active'
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin')
  )
);

drop policy if exists ops_pilot_connectors_admin_update on public.ops_pilot_connectors;
create policy ops_pilot_connectors_admin_update on public.ops_pilot_connectors
for update to authenticated
using (exists (
  select 1 from public.ops_pilot_tenants t
  join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
  where t.id = ops_pilot_connectors.tenant_id
    and t.status = 'active'
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin')
))
with check (exists (
  select 1 from public.ops_pilot_tenants t
  join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
  where t.id = ops_pilot_connectors.tenant_id
    and t.status = 'active'
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin')
));

drop policy if exists ops_pilot_connectors_admin_delete on public.ops_pilot_connectors;
create policy ops_pilot_connectors_admin_delete on public.ops_pilot_connectors
for delete to authenticated
using (exists (
  select 1 from public.ops_pilot_tenants t
  join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
  where t.id = ops_pilot_connectors.tenant_id
    and t.status = 'active'
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin')
));

drop policy if exists ops_pilot_incidents_member_select on public.ops_pilot_incidents;
create policy ops_pilot_incidents_member_select on public.ops_pilot_incidents
for select to authenticated
using (exists (
  select 1 from public.ops_pilot_tenants t
  join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
  where t.id = ops_pilot_incidents.tenant_id
    and t.status = 'active'
    and m.user_id = (select auth.uid())
));

drop policy if exists ops_pilot_incidents_operator_insert on public.ops_pilot_incidents;
create policy ops_pilot_incidents_operator_insert on public.ops_pilot_incidents
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.ops_pilot_tenants t
    join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
    where t.id = ops_pilot_incidents.tenant_id
      and t.status = 'active'
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin', 'operator')
  )
);

drop policy if exists ops_pilot_incidents_operator_update on public.ops_pilot_incidents;
create policy ops_pilot_incidents_operator_update on public.ops_pilot_incidents
for update to authenticated
using (exists (
  select 1 from public.ops_pilot_tenants t
  join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
  where t.id = ops_pilot_incidents.tenant_id
    and t.status = 'active'
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin', 'operator')
))
with check (exists (
  select 1 from public.ops_pilot_tenants t
  join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
  where t.id = ops_pilot_incidents.tenant_id
    and t.status = 'active'
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin', 'operator')
));

drop policy if exists ops_pilot_incident_events_member_select on public.ops_pilot_incident_events;
create policy ops_pilot_incident_events_member_select on public.ops_pilot_incident_events
for select to authenticated
using (exists (
  select 1 from public.ops_pilot_tenants t
  join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
  where t.id = ops_pilot_incident_events.tenant_id
    and t.status = 'active'
    and m.user_id = (select auth.uid())
));

drop policy if exists ops_pilot_tenant_invitations_select on public.ops_pilot_tenant_invitations;
create policy ops_pilot_tenant_invitations_select on public.ops_pilot_tenant_invitations
for select to authenticated
using (
  exists (
    select 1 from public.ops_pilot_tenants t
    where t.id = ops_pilot_tenant_invitations.tenant_id and t.status = 'active'
  )
  and (
    exists (
      select 1 from public.ops_pilot_tenant_memberships m
      where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin')
    )
    or (
      email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
      and revoked_at is null
      and (accepted_at is null or accepted_by = (select auth.uid()))
    )
  )
);

drop policy if exists ops_pilot_tenant_invitations_insert on public.ops_pilot_tenant_invitations;
drop policy if exists ops_pilot_invites_admin_insert on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_admin_insert on public.ops_pilot_tenant_invitations
for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and exists (
    select 1 from public.ops_pilot_tenants t
    join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
    where t.id = ops_pilot_tenant_invitations.tenant_id
      and t.status = 'active'
      and m.user_id = (select auth.uid())
      and (m.role = 'owner' or (m.role = 'admin' and ops_pilot_tenant_invitations.role <> 'admin'))
  )
);

drop policy if exists ops_pilot_invites_update on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_update on public.ops_pilot_tenant_invitations
for update to authenticated
using (
  exists (
    select 1 from public.ops_pilot_tenants t
    where t.id = ops_pilot_tenant_invitations.tenant_id and t.status = 'active'
  )
  and (
    (
      accepted_at is null and revoked_at is null
      and exists (
        select 1 from public.ops_pilot_tenant_memberships m
        where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
          and m.user_id = (select auth.uid())
          and (m.role = 'owner' or (m.role = 'admin' and ops_pilot_tenant_invitations.role <> 'admin'))
      )
    )
    or (
      email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
      and accepted_at is null and revoked_at is null and expires_at > now()
    )
  )
)
with check (
  exists (
    select 1 from public.ops_pilot_tenants t
    where t.id = ops_pilot_tenant_invitations.tenant_id and t.status = 'active'
  )
  and (
    (
      accepted_at is null and revoked_at is not null
      and exists (
        select 1 from public.ops_pilot_tenant_memberships m
        where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
          and m.user_id = (select auth.uid())
          and (m.role = 'owner' or (m.role = 'admin' and ops_pilot_tenant_invitations.role <> 'admin'))
      )
    )
    or (
      email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
      and accepted_at is not null
      and accepted_by = (select auth.uid())
      and revoked_at is null
    )
  )
);

drop policy if exists ops_pilot_tenant_membership_audit_admin_select on public.ops_pilot_tenant_membership_audit;
create policy ops_pilot_tenant_membership_audit_admin_select on public.ops_pilot_tenant_membership_audit
for select to authenticated
using (
  exists (
    select 1 from public.ops_pilot_tenants t
    join public.ops_pilot_tenant_memberships m on m.tenant_id = t.id
    where t.id = ops_pilot_tenant_membership_audit.tenant_id
      and t.status = 'active'
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin')
  )
);

commit;
