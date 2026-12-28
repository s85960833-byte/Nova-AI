-- Add an independent Owner + Manager sign-off workflow for sensitive approvals.
-- This migration is additive and must be reviewed before any remote application.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter table public.ops_pilot_tenant_memberships
  drop constraint if exists ops_pilot_tenant_memberships_role_check;
alter table public.ops_pilot_tenant_memberships
  add constraint ops_pilot_tenant_memberships_role_check
  check (role in ('owner', 'admin', 'manager', 'operator', 'viewer'));

alter table public.ops_pilot_tenant_invitations
  drop constraint if exists ops_pilot_tenant_invitations_role_check;
alter table public.ops_pilot_tenant_invitations
  add constraint ops_pilot_tenant_invitations_role_check
  check (role in ('admin', 'manager', 'operator', 'viewer'));

create or replace function public.ops_pilot_create_tenant_invitation(
  p_tenant_id uuid, p_email text, p_role text, p_token_hash text, p_expires_at timestamptz
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')));
  v_actor_role text;
  v_invite_id uuid;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select m.role into v_actor_role
  from public.ops_pilot_tenant_memberships m
  join public.ops_pilot_tenants t on t.id = m.tenant_id
  where m.tenant_id = p_tenant_id and m.user_id = v_uid and t.status = 'active';
  if coalesce(v_actor_role, '') not in ('owner', 'admin') then
    raise exception 'tenant_admin_required' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'manager', 'operator', 'viewer')
     or (p_role in ('admin', 'manager') and v_actor_role <> 'owner') then
    raise exception 'role_not_permitted' using errcode = '42501';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or p_token_hash !~ '^[0-9a-f]{64}$'
     or p_expires_at <= pg_catalog.now()
     or p_expires_at > pg_catalog.now() + interval '7 days' then
    raise exception 'invalid_invitation' using errcode = '22023';
  end if;
  if exists (select 1 from public.ops_pilot_tenant_memberships m
             join auth.users u on u.id = m.user_id
             where m.tenant_id = p_tenant_id and pg_catalog.lower(u.email) = v_email) then
    raise exception 'already_a_member' using errcode = '23505';
  end if;
  insert into public.ops_pilot_tenant_invitations
    (tenant_id, email, role, token_hash, invited_by, expires_at)
  values (p_tenant_id, v_email, p_role, p_token_hash, v_uid, p_expires_at)
  returning id into v_invite_id;
  return v_invite_id;
end;
$$;

create or replace function public.ops_pilot_revoke_tenant_invitation(p_invitation_id uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.ops_pilot_tenant_invitations%rowtype;
  v_actor_role text;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select i.* into v_invite from public.ops_pilot_tenant_invitations i
  where i.id = p_invitation_id and i.accepted_at is null and i.revoked_at is null
  for update;
  if not found then return false; end if;
  select m.role into v_actor_role from public.ops_pilot_tenant_memberships m
  where m.tenant_id = v_invite.tenant_id and m.user_id = v_uid;
  if coalesce(v_actor_role, '') not in ('owner', 'admin')
     or (v_invite.role in ('admin', 'manager') and v_actor_role <> 'owner') then
    raise exception 'tenant_admin_required' using errcode = '42501';
  end if;
  update public.ops_pilot_tenant_invitations set revoked_at = pg_catalog.now()
  where id = p_invitation_id;
  return true;
end;
$$;

create or replace function public.ops_pilot_change_tenant_member_role(
  p_tenant_id uuid, p_user_id uuid, p_new_role text
) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_actor_role text;
  v_target_role text;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if p_new_role not in ('admin', 'manager', 'operator', 'viewer') then
    raise exception 'role_not_permitted' using errcode = '22023';
  end if;
  select role into v_actor_role from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = v_uid;
  select role into v_target_role from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = p_user_id;
  if v_target_role is null or v_target_role = 'owner'
     or coalesce(v_actor_role, '') not in ('owner', 'admin')
     or (v_actor_role = 'admin' and (v_target_role in ('admin', 'manager') or p_new_role in ('admin', 'manager')))
     or (p_new_role = 'manager' and v_actor_role <> 'owner')
     or (v_target_role = 'manager' and v_actor_role <> 'owner') then
    raise exception 'role_change_not_permitted' using errcode = '42501';
  end if;
  update public.ops_pilot_tenant_memberships set role = p_new_role
  where tenant_id = p_tenant_id and user_id = p_user_id;
  return true;
end;
$$;

create or replace function public.ops_pilot_remove_tenant_member(p_tenant_id uuid, p_user_id uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_actor_role text;
  v_target_role text;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select role into v_actor_role from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = v_uid;
  select role into v_target_role from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = p_user_id;
  if p_user_id = v_uid or v_target_role is null or v_target_role = 'owner'
     or coalesce(v_actor_role, '') not in ('owner', 'admin')
     or (v_actor_role = 'admin' and v_target_role in ('admin', 'manager'))
     or (v_target_role = 'manager' and v_actor_role <> 'owner') then
    raise exception 'member_removal_not_permitted' using errcode = '42501';
  end if;
  delete from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = p_user_id;
  return true;
end;
$$;

drop policy if exists ops_pilot_approvals_scope_insert on public.ops_pilot_approvals;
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
        and m.role in ('owner', 'admin', 'manager', 'operator')
    )
  )
);

-- Direct PostgREST updates must not bypass the sign-off RPC.
-- Revoke prior column-level grants as well as any table-level grant.
revoke update (status, decided_at) on public.ops_pilot_approvals from public, anon, authenticated;
revoke update on public.ops_pilot_approvals from public, anon, authenticated;

create table if not exists public.ops_pilot_approval_signoffs (
  id uuid primary key default gen_random_uuid(),
  approval_id uuid not null references public.ops_pilot_approvals(id) on delete cascade,
  tenant_id uuid not null references public.ops_pilot_tenants(id) on delete restrict,
  approver_id uuid not null references auth.users(id) on delete restrict,
  approver_role text not null check (approver_role in ('owner', 'manager')),
  decision text not null check (decision in ('approved', 'rejected')),
  created_at timestamptz not null default pg_catalog.now(),
  unique (approval_id, approver_role),
  unique (approval_id, approver_id)
);

create index if not exists ops_pilot_approval_signoffs_tenant_created_idx
  on public.ops_pilot_approval_signoffs (tenant_id, created_at desc);
create index if not exists ops_pilot_approval_signoffs_approval_idx
  on public.ops_pilot_approval_signoffs (approval_id, created_at);

alter table public.ops_pilot_approval_signoffs enable row level security;
alter table public.ops_pilot_approval_signoffs force row level security;
revoke all on public.ops_pilot_approval_signoffs from public, anon, authenticated;
grant select on public.ops_pilot_approval_signoffs to authenticated;

drop policy if exists ops_pilot_approval_signoffs_member_select on public.ops_pilot_approval_signoffs;
create policy ops_pilot_approval_signoffs_member_select on public.ops_pilot_approval_signoffs
for select to authenticated
using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  join public.ops_pilot_tenants t on t.id = m.tenant_id
  where m.tenant_id = ops_pilot_approval_signoffs.tenant_id
    and m.user_id = (select auth.uid())
    and t.status = 'active'
));

alter table public.ops_pilot_audit_events
  drop constraint if exists ops_pilot_audit_events_event_type_check;
alter table public.ops_pilot_audit_events
  add constraint ops_pilot_audit_events_event_type_check
  check (event_type in (
    'approval.requested',
    'approval.approved',
    'approval.rejected',
    'approval.cancelled',
    'approval.signoff_recorded'
  ));

create or replace function public.ops_pilot_record_approval_signoff(
  p_approval_id uuid,
  p_decision text
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_approval public.ops_pilot_approvals%rowtype;
  v_actor_role text;
  v_owner_approved boolean := false;
  v_manager_approved boolean := false;
  v_status text;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if p_decision is null or p_decision not in ('approved', 'rejected', 'cancelled') then
    raise exception 'invalid_approval_decision' using errcode = '22023';
  end if;

  select * into v_approval from public.ops_pilot_approvals
  where id = p_approval_id for update;
  if not found then raise exception 'approval_not_found' using errcode = 'P0002'; end if;
  if v_approval.tenant_id is null then
    raise exception 'company_workspace_required_for_dual_approval' using errcode = '22023';
  end if;
  select m.role into v_actor_role
  from public.ops_pilot_tenant_memberships m
  join public.ops_pilot_tenants t on t.id = m.tenant_id
  where m.tenant_id = v_approval.tenant_id
    and m.user_id = v_uid
    and t.status = 'active'
  for share of m, t;
  if v_actor_role is null then raise exception 'tenant_membership_required' using errcode = '42501'; end if;

  -- Authorize the caller before disclosing whether a known approval is pending or expired.
  if v_approval.status <> 'pending' or v_approval.expires_at <= pg_catalog.now() then
    raise exception 'approval_not_pending_or_expired' using errcode = '23514';
  end if;
  if p_decision in ('approved', 'rejected') and v_actor_role not in ('owner', 'manager') then
    raise exception 'owner_or_manager_signoff_required' using errcode = '42501';
  end if;
  if p_decision = 'cancelled' and v_uid <> v_approval.owner_id and v_actor_role <> 'owner' then
    raise exception 'approval_cancellation_not_permitted' using errcode = '42501';
  end if;

  if p_decision in ('approved', 'rejected') then
    insert into public.ops_pilot_approval_signoffs
      (approval_id, tenant_id, approver_id, approver_role, decision)
    values (v_approval.id, v_approval.tenant_id, v_uid, v_actor_role, p_decision);

    insert into public.ops_pilot_audit_events
      (owner_id, tenant_id, agent_id, event_type, approval_id, action, metadata)
    values
      (v_approval.owner_id, v_approval.tenant_id, v_approval.agent_id,
       'approval.signoff_recorded', v_approval.id, v_approval.action,
       pg_catalog.jsonb_build_object('approver_role', v_actor_role, 'decision', p_decision));

    if p_decision = 'rejected' then
      update public.ops_pilot_approvals set status = 'rejected', decided_at = pg_catalog.now()
      where id = v_approval.id;
    else
      select
        coalesce(pg_catalog.bool_or(s.approver_role = 'owner' and s.decision = 'approved'), false),
        coalesce(pg_catalog.bool_or(s.approver_role = 'manager' and s.decision = 'approved'), false)
      into v_owner_approved, v_manager_approved
      from public.ops_pilot_approval_signoffs s
      where s.approval_id = v_approval.id;
      if v_owner_approved and v_manager_approved then
        update public.ops_pilot_approvals set status = 'approved', decided_at = pg_catalog.now()
        where id = v_approval.id;
      end if;
    end if;
  else
    update public.ops_pilot_approvals set status = 'cancelled', decided_at = pg_catalog.now()
    where id = v_approval.id;
    select
      coalesce(pg_catalog.bool_or(s.approver_role = 'owner' and s.decision = 'approved'), false),
      coalesce(pg_catalog.bool_or(s.approver_role = 'manager' and s.decision = 'approved'), false)
    into v_owner_approved, v_manager_approved
    from public.ops_pilot_approval_signoffs s
    where s.approval_id = v_approval.id;
  end if;

  select status into v_status from public.ops_pilot_approvals where id = v_approval.id;
  return pg_catalog.jsonb_build_object(
    'approval_id', v_approval.id,
    'status', v_status,
    'approver_role', v_actor_role,
    'signoffs_required', 2,
    'signoffs', pg_catalog.jsonb_build_object(
      'owner_approved', v_owner_approved,
      'manager_approved', v_manager_approved
    ),
    'external_action_performed', false
  );
end;
$$;

revoke all on function public.ops_pilot_record_approval_signoff(uuid, text) from public, anon, authenticated;
grant execute on function public.ops_pilot_record_approval_signoff(uuid, text) to authenticated;

comment on table public.ops_pilot_approval_signoffs is
  'Immutable Owner/Manager sign-offs. A proposal remains pending until both distinct roles approve.';
comment on function public.ops_pilot_record_approval_signoff(uuid, text) is
  'Records an authenticated Owner or Manager sign-off. Approval is final only after both roles approve; one rejection blocks the proposal.';
commit;
