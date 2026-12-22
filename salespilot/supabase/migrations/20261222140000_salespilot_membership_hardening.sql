begin;

-- Membership role changes must use a controlled RPC so an admin cannot
-- promote themselves or another member to owner.
revoke update on public.salespilot_memberships from authenticated;
drop policy if exists salespilot_memberships_update_admin on public.salespilot_memberships;

drop policy if exists salespilot_memberships_delete_admin on public.salespilot_memberships;
create policy salespilot_memberships_delete_admin on public.salespilot_memberships
for delete to authenticated
using (
  user_id <> (select auth.uid())
  and role <> 'owner'
  and (role <> 'admin' or salespilot_private.has_role(tenant_id, array['owner']))
  and salespilot_private.has_role(tenant_id, array['owner','admin'])
);

create or replace function public.salespilot_update_member_role(
  p_tenant_id uuid,
  p_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_actor_role text;
  v_current_role text;
  v_owner_count integer;
begin
  if v_actor_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_user_id is null or p_role is null or p_role not in ('owner','admin','manager','agent','read_only') then
    raise exception 'invalid member role' using errcode = '22023';
  end if;

  -- Serialize role changes within a workspace. This protects the last-owner
  -- invariant even if two role changes arrive concurrently.
  perform 1 from public.salespilot_tenants t
  where t.id = p_tenant_id
  for update;
  if not found then
    raise exception 'workspace not found' using errcode = 'P0002';
  end if;

  select m.role into v_actor_role
  from public.salespilot_memberships m
  where m.tenant_id = p_tenant_id and m.user_id = v_actor_id;

  if v_actor_role is null or v_actor_role not in ('owner','admin') then
    raise exception 'only an owner or admin may manage member roles' using errcode = '42501';
  end if;

  select m.role into v_current_role
  from public.salespilot_memberships m
  where m.tenant_id = p_tenant_id and m.user_id = p_user_id
  for update;

  if not found then
    raise exception 'member not found' using errcode = 'P0002';
  end if;

  if v_actor_role = 'admin' and
     (p_role in ('owner','admin') or v_current_role in ('owner','admin') or p_user_id = v_actor_id) then
    raise exception 'admins cannot change owner/admin roles or their own role' using errcode = '42501';
  end if;

  if v_current_role = 'owner' and p_role <> 'owner' then
    select count(*) into v_owner_count
    from public.salespilot_memberships m
    where m.tenant_id = p_tenant_id and m.role = 'owner';
    if v_owner_count <= 1 then
      raise exception 'a workspace must retain at least one owner' using errcode = '42501';
    end if;
  end if;

  update public.salespilot_memberships
  set role = p_role
  where tenant_id = p_tenant_id and user_id = p_user_id;
end;
$$;

revoke all on function public.salespilot_update_member_role(uuid, uuid, text) from public, anon;
grant execute on function public.salespilot_update_member_role(uuid, uuid, text) to authenticated;

create or replace function salespilot_private.audit_membership_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tenant_id uuid;
  v_user_id uuid;
  v_role text;
begin
  if current_setting('salespilot.tenant_delete', true) = 'on' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    v_tenant_id := old.tenant_id;
    v_user_id := old.user_id;
    v_role := old.role;
  else
    v_tenant_id := new.tenant_id;
    v_user_id := new.user_id;
    v_role := new.role;
  end if;

  insert into public.salespilot_audit_events(tenant_id, actor_id, entity_type, entity_id, action, metadata)
  values (
    v_tenant_id,
    (select auth.uid()),
    'membership',
    v_user_id,
    lower(tg_op),
    jsonb_build_object('member_id', v_user_id, 'role', v_role)
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function salespilot_private.audit_membership_change() from public, anon, authenticated;
grant execute on function salespilot_private.audit_membership_change() to authenticated;

create trigger salespilot_memberships_audit after insert or update or delete on public.salespilot_memberships
for each row execute function salespilot_private.audit_membership_change();

commit;
