-- Require active tenant state for membership and invitation administration RPCs.
-- Keep the SECURITY DEFINER API boundary, but reject suspended tenants consistently.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create or replace function public.ops_pilot_revoke_tenant_invitation(p_invitation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.ops_pilot_tenant_invitations%rowtype;
  v_actor_role text;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;

  select i.* into v_invite
  from public.ops_pilot_tenant_invitations i
  join public.ops_pilot_tenants t on t.id = i.tenant_id and t.status = 'active'
  where i.id = p_invitation_id and i.accepted_at is null and i.revoked_at is null
  for update of i;
  if not found then return false; end if;

  select m.role into v_actor_role
  from public.ops_pilot_tenant_memberships m
  join public.ops_pilot_tenants t on t.id = m.tenant_id and t.status = 'active'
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
language plpgsql
security definer
set search_path = ''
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

  select m.role into v_actor_role
  from public.ops_pilot_tenant_memberships m
  join public.ops_pilot_tenants t on t.id = m.tenant_id and t.status = 'active'
  where m.tenant_id = p_tenant_id and m.user_id = v_uid;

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
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_actor_role text;
  v_target_role text;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;

  select m.role into v_actor_role
  from public.ops_pilot_tenant_memberships m
  join public.ops_pilot_tenants t on t.id = m.tenant_id and t.status = 'active'
  where m.tenant_id = p_tenant_id and m.user_id = v_uid;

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

commit;
