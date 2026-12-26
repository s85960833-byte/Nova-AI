-- Keep auth.users private while validating invitation email verification.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create or replace function private.ops_pilot_is_verified_email(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $verified$
  select exists (
    select 1 from auth.users u
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and pg_catalog.lower(u.email) = pg_catalog.lower(pg_catalog.btrim(p_email))
  )
$verified$;
revoke all on function private.ops_pilot_is_verified_email(text) from public, anon, authenticated;
grant execute on function private.ops_pilot_is_verified_email(text) to authenticated;

create or replace function public.ops_pilot_create_tenant_invitation(
  p_tenant_id uuid, p_email text, p_role text, p_token_hash text, p_expires_at timestamptz
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $create_invite$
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
  insert into public.ops_pilot_tenant_invitations
    (tenant_id, email, role, token_hash, invited_by, expires_at)
  values (p_tenant_id, v_email, p_role, p_token_hash, v_uid, p_expires_at)
  returning id into v_invite_id;
  return v_invite_id;
end;
$create_invite$;

create or replace function public.ops_pilot_accept_tenant_invitation(p_token_hash text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $accept_invite$
declare
  v_uid uuid := auth.uid();
  v_email text := pg_catalog.lower(coalesce((select auth.jwt())->>'email', ''));
  v_invite public.ops_pilot_tenant_invitations%rowtype;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if not private.ops_pilot_is_verified_email(v_email) then
    raise exception 'verified_email_required' using errcode = '42501';
  end if;
  if p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_invitation_token' using errcode = '22023';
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
  if exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = v_invite.tenant_id and m.user_id = v_uid
  ) then
    raise exception 'already_a_member' using errcode = '23505';
  end if;
  update public.ops_pilot_tenant_invitations
  set accepted_at = pg_catalog.now(), accepted_by = v_uid
  where id = v_invite.id;
  insert into public.ops_pilot_tenant_memberships (tenant_id, user_id, role)
  values (v_invite.tenant_id, v_uid, v_invite.role);
  return pg_catalog.jsonb_build_object('tenant_id', v_invite.tenant_id, 'role', v_invite.role);
end;
$accept_invite$;

revoke all on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) from public, anon, authenticated;
revoke all on function public.ops_pilot_accept_tenant_invitation(text) from public, anon, authenticated;
grant execute on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) to authenticated;
grant execute on function public.ops_pilot_accept_tenant_invitation(text) to authenticated;

commit;
