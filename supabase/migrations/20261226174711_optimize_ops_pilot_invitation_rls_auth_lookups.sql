-- Optimize invitation RLS JWT lookups by evaluating request claims once per statement.
-- This preserves the existing owner/admin and invited-user visibility and decision rules.

drop policy if exists ops_pilot_invites_select on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_select
on public.ops_pilot_tenant_invitations
for select
to authenticated
using (
  exists (
    select 1 from public.ops_pilot_tenants t
    where t.id = ops_pilot_tenant_invitations.tenant_id
      and t.status = 'active'
  )
  and (
    exists (
      select 1 from public.ops_pilot_tenant_memberships m
      where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
        and m.user_id = (select auth.uid())
        and m.role in ('owner', 'admin')
    )
    or (
      email = lower(coalesce((select auth.jwt()) ->> 'email', ''))
      and revoked_at is null
      and (accepted_at is null or accepted_by = (select auth.uid()))
    )
  )
);

drop policy if exists ops_pilot_invites_update on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_update
on public.ops_pilot_tenant_invitations
for update
to authenticated
using (
  exists (
    select 1 from public.ops_pilot_tenants t
    where t.id = ops_pilot_tenant_invitations.tenant_id
      and t.status = 'active'
  )
  and (
    (
      accepted_at is null and revoked_at is null
      and exists (
        select 1 from public.ops_pilot_tenant_memberships m
        where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
          and m.user_id = (select auth.uid())
          and (
            m.role = 'owner'
            or (m.role = 'admin' and ops_pilot_tenant_invitations.role <> 'admin')
          )
      )
    )
    or (
      email = lower(coalesce((select auth.jwt()) ->> 'email', ''))
      and accepted_at is null
      and revoked_at is null
      and expires_at > now()
    )
  )
)
with check (
  exists (
    select 1 from public.ops_pilot_tenants t
    where t.id = ops_pilot_tenant_invitations.tenant_id
      and t.status = 'active'
  )
  and (
    (
      accepted_at is null and revoked_at is not null
      and exists (
        select 1 from public.ops_pilot_tenant_memberships m
        where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
          and m.user_id = (select auth.uid())
          and (
            m.role = 'owner'
            or (m.role = 'admin' and ops_pilot_tenant_invitations.role <> 'admin')
          )
      )
    )
    or (
      email = lower(coalesce((select auth.jwt()) ->> 'email', ''))
      and accepted_at is not null
      and accepted_by = (select auth.uid())
      and revoked_at is null
    )
  )
);
