-- Consolidate equivalent tenant RLS policies to avoid repeated permissive-policy evaluation.
-- Add covering indexes for invitation and membership-audit foreign keys.
-- No data is changed; authorization predicates remain fail-closed.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create index if not exists ops_pilot_invites_accepted_by_idx
  on public.ops_pilot_tenant_invitations (accepted_by);
create index if not exists ops_pilot_invites_invited_by_idx
  on public.ops_pilot_tenant_invitations (invited_by);
create index if not exists ops_pilot_membership_audit_actor_idx
  on public.ops_pilot_tenant_membership_audit (actor_id);
create index if not exists ops_pilot_membership_audit_subject_user_idx
  on public.ops_pilot_tenant_membership_audit (subject_user_id);

-- Invitation SELECT: owner/admin management OR recipient's own invitation.
drop policy if exists ops_pilot_invites_admin_select on public.ops_pilot_tenant_invitations;
drop policy if exists ops_pilot_invites_invitee_select on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_select on public.ops_pilot_tenant_invitations
for select to authenticated
using (
  exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin')
  )
  or (
    email = pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''))
    and revoked_at is null
    and (accepted_at is null or accepted_by = (select auth.uid()))
  )
);

-- Invitation UPDATE: admins may revoke; the verified invitee may accept.
drop policy if exists ops_pilot_invites_admin_revoke on public.ops_pilot_tenant_invitations;
drop policy if exists ops_pilot_invites_invitee_accept on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_update on public.ops_pilot_tenant_invitations
for update to authenticated
using (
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
    email = pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''))
    and accepted_at is null and revoked_at is null
    and expires_at > pg_catalog.now()
  )
)
with check (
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
    email = pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''))
    and accepted_at is not null
    and accepted_by = (select auth.uid())
    and revoked_at is null
  )
);

-- Membership SELECT: self-readable OR readable by tenant owner/admin.
drop policy if exists ops_pilot_memberships_self_select on public.ops_pilot_tenant_memberships;
drop policy if exists ops_pilot_memberships_admin_select on public.ops_pilot_tenant_memberships;
create policy ops_pilot_memberships_select on public.ops_pilot_tenant_memberships
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.ops_pilot_current_tenant_role(tenant_id) in ('owner', 'admin')
);

-- Membership INSERT: initial self-owner bootstrap OR valid accepted invitation.
drop policy if exists ops_pilot_memberships_creator_bootstrap on public.ops_pilot_tenant_memberships;
drop policy if exists ops_pilot_memberships_invitation_accept on public.ops_pilot_tenant_memberships;
create policy ops_pilot_memberships_insert on public.ops_pilot_tenant_memberships
for insert to authenticated
with check (
  (
    user_id = (select auth.uid())
    and role = 'owner'
    and exists (
      select 1 from public.ops_pilot_tenants t
      where t.id = ops_pilot_tenant_memberships.tenant_id
        and t.created_by = (select auth.uid())
    )
  )
  or (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.ops_pilot_tenant_invitations i
      where i.tenant_id = ops_pilot_tenant_memberships.tenant_id
        and i.email = pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''))
        and i.accepted_by = (select auth.uid())
        and i.accepted_at is not null
        and i.revoked_at is null
        and i.expires_at > i.accepted_at
        and i.role = ops_pilot_tenant_memberships.role
    )
  )
);

commit;
