-- Replace exposed SECURITY DEFINER RPCs with SECURITY INVOKER.
-- Authorization is enforced by grants and RLS; the private audit trigger remains narrowly SECURITY DEFINER.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

grant select (id, tenant_id, email, role, token_hash, invited_by, created_at, expires_at, accepted_at, accepted_by, revoked_at)
  on public.ops_pilot_tenant_invitations to authenticated;
grant insert (tenant_id, email, role, token_hash, invited_by, expires_at)
  on public.ops_pilot_tenant_invitations to authenticated;
grant update (accepted_at, accepted_by, revoked_at)
  on public.ops_pilot_tenant_invitations to authenticated;

drop policy if exists ops_pilot_invites_admin_insert on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_admin_insert on public.ops_pilot_tenant_invitations
for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
      and m.user_id = (select auth.uid())
      and (
        m.role = 'owner'
        or (m.role = 'admin' and ops_pilot_tenant_invitations.role <> 'admin')
      )
  )
);

drop policy if exists ops_pilot_invites_invitee_select on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_invitee_select on public.ops_pilot_tenant_invitations
for select to authenticated
using (
  email = pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''))
  and revoked_at is null
  and (accepted_at is null or accepted_by = (select auth.uid()))
);

drop policy if exists ops_pilot_invites_admin_revoke on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_admin_revoke on public.ops_pilot_tenant_invitations
for update to authenticated
using (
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
with check (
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
);

drop policy if exists ops_pilot_invites_invitee_accept on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_invitee_accept on public.ops_pilot_tenant_invitations
for update to authenticated
using (
  email = pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''))
  and accepted_at is null and revoked_at is null
  and expires_at > pg_catalog.now()
)
with check (
  email = pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''))
  and accepted_at is not null and accepted_by = (select auth.uid())
  and revoked_at is null
);

grant select (tenant_id, user_id, role, created_at) on public.ops_pilot_tenant_memberships to authenticated;
grant update (role) on public.ops_pilot_tenant_memberships to authenticated;
grant delete on public.ops_pilot_tenant_memberships to authenticated;

-- Private helper prevents recursive membership-table RLS while returning only
-- the current caller's role in the requested tenant.
create or replace function private.ops_pilot_current_tenant_role(p_tenant_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $role$
  select m.role
  from public.ops_pilot_tenant_memberships m
  where m.tenant_id = p_tenant_id and m.user_id = auth.uid()
  limit 1
$role$;
revoke all on function private.ops_pilot_current_tenant_role(uuid) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.ops_pilot_current_tenant_role(uuid) to authenticated;

drop policy if exists ops_pilot_memberships_admin_select on public.ops_pilot_tenant_memberships;
create policy ops_pilot_memberships_admin_select on public.ops_pilot_tenant_memberships
for select to authenticated
using (private.ops_pilot_current_tenant_role(tenant_id) in ('owner', 'admin'));

drop policy if exists ops_pilot_memberships_invitation_accept on public.ops_pilot_tenant_memberships;
create policy ops_pilot_memberships_invitation_accept on public.ops_pilot_tenant_memberships
for insert to authenticated
with check (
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
);

drop policy if exists ops_pilot_memberships_admin_update on public.ops_pilot_tenant_memberships;
create policy ops_pilot_memberships_admin_update on public.ops_pilot_tenant_memberships
for update to authenticated
using (
  user_id <> (select auth.uid())
  and role <> 'owner'
  and (
    private.ops_pilot_current_tenant_role(tenant_id) = 'owner'
    or (private.ops_pilot_current_tenant_role(tenant_id) = 'admin' and role <> 'admin')
  )
)
with check (
  role in ('admin', 'operator', 'viewer')
  and (
    private.ops_pilot_current_tenant_role(tenant_id) = 'owner'
    or (private.ops_pilot_current_tenant_role(tenant_id) = 'admin' and role <> 'admin')
  )
);

drop policy if exists ops_pilot_memberships_admin_delete on public.ops_pilot_tenant_memberships;
create policy ops_pilot_memberships_admin_delete on public.ops_pilot_tenant_memberships
for delete to authenticated
using (
  user_id <> (select auth.uid())
  and role <> 'owner'
  and (
    private.ops_pilot_current_tenant_role(tenant_id) = 'owner'
    or (private.ops_pilot_current_tenant_role(tenant_id) = 'admin' and role <> 'admin')
  )
);

create or replace function public.ops_pilot_create_tenant_invitation(
  p_tenant_id uuid, p_email text, p_role text, p_token_hash text, p_expires_at timestamptz
) returns uuid
language plpgsql
security invoker
set search_path = ''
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
  if p_role not in ('admin', 'operator', 'viewer')
     or (p_role = 'admin' and v_actor_role <> 'owner') then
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

create or replace function public.ops_pilot_accept_tenant_invitation(p_token_hash text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''));
  v_invite public.ops_pilot_tenant_invitations%rowtype;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if not exists (select 1 from auth.users u where u.id = v_uid and u.email_confirmed_at is not null) then
    raise exception 'verified_email_required' using errcode = '42501';
  end if;
  select i.* into v_invite
  from public.ops_pilot_tenant_invitations i
  join public.ops_pilot_tenants t on t.id = i.tenant_id and t.status = 'active'
  where i.token_hash = p_token_hash
    and i.email = v_email
    and i.accepted_at is null and i.revoked_at is null
    and i.expires_at > pg_catalog.now()
  for update of i;
  if not found then raise exception 'invitation_invalid_expired_or_email_mismatch' using errcode = '42501'; end if;
  update public.ops_pilot_tenant_invitations
  set accepted_at = pg_catalog.now(), accepted_by = v_uid
  where id = v_invite.id;
  insert into public.ops_pilot_tenant_memberships (tenant_id, user_id, role)
  values (v_invite.tenant_id, v_uid, v_invite.role);
  return pg_catalog.jsonb_build_object('tenant_id', v_invite.tenant_id, 'role', v_invite.role);
end;
$$;

create or replace function public.ops_pilot_revoke_tenant_invitation(p_invitation_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.ops_pilot_tenant_invitations
  set revoked_at = pg_catalog.now()
  where id = p_invitation_id and accepted_at is null and revoked_at is null;
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;

create or replace function public.ops_pilot_change_tenant_member_role(
  p_tenant_id uuid, p_user_id uuid, p_new_role text
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_new_role not in ('admin', 'operator', 'viewer') then
    raise exception 'role_not_permitted' using errcode = '22023';
  end if;
  update public.ops_pilot_tenant_memberships
  set role = p_new_role
  where tenant_id = p_tenant_id and user_id = p_user_id and role <> 'owner';
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;

create or replace function public.ops_pilot_remove_tenant_member(p_tenant_id uuid, p_user_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  delete from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = p_user_id and role <> 'owner';
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$$;

create or replace function public.ops_pilot_list_tenant_members(p_tenant_id uuid)
returns table(user_id uuid, email text, role text, joined_at timestamptz)
language sql
security invoker
set search_path = ''
as $$
  select m.user_id, null::text, m.role, m.created_at
  from public.ops_pilot_tenant_memberships m
  where m.tenant_id = p_tenant_id
  order by m.created_at asc
$$;

revoke all on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) from public, anon, authenticated;
revoke all on function public.ops_pilot_accept_tenant_invitation(text) from public, anon, authenticated;
revoke all on function public.ops_pilot_revoke_tenant_invitation(uuid) from public, anon, authenticated;
revoke all on function public.ops_pilot_change_tenant_member_role(uuid,uuid,text) from public, anon, authenticated;
revoke all on function public.ops_pilot_remove_tenant_member(uuid,uuid) from public, anon, authenticated;
revoke all on function public.ops_pilot_list_tenant_members(uuid) from public, anon, authenticated;
grant execute on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) to authenticated;
grant execute on function public.ops_pilot_accept_tenant_invitation(text) to authenticated;
grant execute on function public.ops_pilot_revoke_tenant_invitation(uuid) to authenticated;
grant execute on function public.ops_pilot_change_tenant_member_role(uuid,uuid,text) to authenticated;
grant execute on function public.ops_pilot_remove_tenant_member(uuid,uuid) to authenticated;
grant execute on function public.ops_pilot_list_tenant_members(uuid) to authenticated;

commit;
