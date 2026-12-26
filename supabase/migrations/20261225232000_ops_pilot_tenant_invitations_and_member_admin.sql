-- Secure tenant invitations and membership administration.
-- Invite tokens are stored only as SHA-256 hashes; raw tokens are returned once by the API.
-- No service-role key or email provider is required for this first increment.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create table if not exists public.ops_pilot_tenant_invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.ops_pilot_tenants(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  role text not null check (role in ('admin', 'operator', 'viewer')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  check (expires_at > created_at),
  check (accepted_at is null or revoked_at is null)
);

create index if not exists ops_pilot_invites_tenant_created_idx
  on public.ops_pilot_tenant_invitations (tenant_id, created_at desc);
create unique index if not exists ops_pilot_invites_one_pending_email_idx
  on public.ops_pilot_tenant_invitations (tenant_id, email)
  where accepted_at is null and revoked_at is null;

alter table public.ops_pilot_tenant_invitations enable row level security;
alter table public.ops_pilot_tenant_invitations force row level security;
revoke all on public.ops_pilot_tenant_invitations from public, anon, authenticated;
grant select (id, tenant_id, email, role, invited_by, created_at, expires_at, accepted_at, accepted_by, revoked_at)
  on public.ops_pilot_tenant_invitations to authenticated;

drop policy if exists ops_pilot_invites_admin_select on public.ops_pilot_tenant_invitations;
create policy ops_pilot_invites_admin_select on public.ops_pilot_tenant_invitations
for select to authenticated
using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_tenant_invitations.tenant_id
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin')
));

create or replace function public.ops_pilot_create_tenant_invitation(
  p_tenant_id uuid, p_email text, p_role text, p_token_hash text, p_expires_at timestamptz
) returns uuid
language plpgsql
security definer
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
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_invite public.ops_pilot_tenant_invitations%rowtype;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select pg_catalog.lower(u.email) into v_email
  from auth.users u
  where u.id = v_uid and u.email_confirmed_at is not null;
  if v_email is null then raise exception 'verified_email_required' using errcode = '42501'; end if;

  select i.* into v_invite
  from public.ops_pilot_tenant_invitations i
  join public.ops_pilot_tenants t on t.id = i.tenant_id and t.status = 'active'
  where i.token_hash = p_token_hash
    and i.email = v_email
    and i.accepted_at is null
    and i.revoked_at is null
    and i.expires_at > pg_catalog.now()
  for update of i;

  if not found then raise exception 'invitation_invalid_expired_or_email_mismatch' using errcode = '42501'; end if;

  insert into public.ops_pilot_tenant_memberships (tenant_id, user_id, role)
  values (v_invite.tenant_id, v_uid, v_invite.role)
  on conflict (tenant_id, user_id) do nothing;

  update public.ops_pilot_tenant_invitations
  set accepted_at = pg_catalog.now(), accepted_by = v_uid
  where id = v_invite.id;

  return pg_catalog.jsonb_build_object('tenant_id', v_invite.tenant_id, 'role', v_invite.role);
end;
$$;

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
  select i.* into v_invite from public.ops_pilot_tenant_invitations i
  where i.id = p_invitation_id and i.accepted_at is null and i.revoked_at is null
  for update;
  if not found then return false; end if;
  select m.role into v_actor_role from public.ops_pilot_tenant_memberships m
  where m.tenant_id = v_invite.tenant_id and m.user_id = v_uid;
  if coalesce(v_actor_role, '') not in ('owner', 'admin')
     or (v_invite.role = 'admin' and v_actor_role <> 'owner') then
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
  if p_new_role not in ('admin', 'operator', 'viewer') then
    raise exception 'role_not_permitted' using errcode = '22023';
  end if;
  select role into v_actor_role from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = v_uid;
  select role into v_target_role from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = p_user_id;
  if v_target_role is null or v_target_role = 'owner'
     or coalesce(v_actor_role, '') not in ('owner', 'admin')
     or (v_actor_role = 'admin' and (v_target_role = 'admin' or p_new_role = 'admin')) then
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
  select role into v_actor_role from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = v_uid;
  select role into v_target_role from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = p_user_id;
  if p_user_id = v_uid or v_target_role is null or v_target_role = 'owner'
     or coalesce(v_actor_role, '') not in ('owner', 'admin')
     or (v_actor_role = 'admin' and v_target_role = 'admin') then
    raise exception 'member_removal_not_permitted' using errcode = '42501';
  end if;
  delete from public.ops_pilot_tenant_memberships
  where tenant_id = p_tenant_id and user_id = p_user_id;
  return true;
end;
$$;

revoke all on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) from public, anon, authenticated;
revoke all on function public.ops_pilot_accept_tenant_invitation(text) from public, anon, authenticated;
revoke all on function public.ops_pilot_revoke_tenant_invitation(uuid) from public, anon, authenticated;
revoke all on function public.ops_pilot_change_tenant_member_role(uuid,uuid,text) from public, anon, authenticated;
revoke all on function public.ops_pilot_remove_tenant_member(uuid,uuid) from public, anon, authenticated;
grant execute on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) to authenticated;
grant execute on function public.ops_pilot_accept_tenant_invitation(text) to authenticated;
grant execute on function public.ops_pilot_revoke_tenant_invitation(uuid) to authenticated;
grant execute on function public.ops_pilot_change_tenant_member_role(uuid,uuid,text) to authenticated;
grant execute on function public.ops_pilot_remove_tenant_member(uuid,uuid) to authenticated;

comment on table public.ops_pilot_tenant_invitations is
  'One-time tenant invitations. Raw invite tokens are never stored; only SHA-256 hashes are persisted.';

-- Admin-only member directory; direct membership rows remain self-readable only.
create or replace function public.ops_pilot_list_tenant_members(p_tenant_id uuid)
returns table(user_id uuid, email text, role text, joined_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_role text;
begin
  select m.role into v_actor_role from public.ops_pilot_tenant_memberships m
  where m.tenant_id = p_tenant_id and m.user_id = auth.uid();
  if coalesce(v_actor_role, '') not in ('owner', 'admin') then
    raise exception 'tenant_admin_required' using errcode = '42501';
  end if;
  return query
    select m.user_id, u.email::text, m.role, m.created_at
    from public.ops_pilot_tenant_memberships m
    join auth.users u on u.id = m.user_id
    where m.tenant_id = p_tenant_id
    order by m.created_at asc;
end;
$$;

create table if not exists public.ops_pilot_tenant_membership_audit (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.ops_pilot_tenants(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  subject_user_id uuid references auth.users(id) on delete set null,
  subject_email text,
  invitation_id uuid,
  action text not null check (action in (
    'member.added', 'member.role_changed', 'member.removed',
    'invitation.created', 'invitation.accepted', 'invitation.revoked'
  )),
  previous_role text,
  new_role text,
  created_at timestamptz not null default now()
);
create index if not exists ops_pilot_tenant_membership_audit_tenant_created_idx
  on public.ops_pilot_tenant_membership_audit (tenant_id, created_at desc);

alter table public.ops_pilot_tenant_membership_audit enable row level security;
alter table public.ops_pilot_tenant_membership_audit force row level security;
revoke all on public.ops_pilot_tenant_membership_audit from public, anon, authenticated;
grant select on public.ops_pilot_tenant_membership_audit to authenticated;
drop policy if exists ops_pilot_tenant_membership_audit_admin_select on public.ops_pilot_tenant_membership_audit;
create policy ops_pilot_tenant_membership_audit_admin_select on public.ops_pilot_tenant_membership_audit
for select to authenticated
using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_tenant_membership_audit.tenant_id
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin')
));

create or replace function private.ops_pilot_log_tenant_membership_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tenant_id uuid;
  v_actor_id uuid := auth.uid();
  v_subject_id uuid;
  v_email text;
  v_action text;
  v_old_role text;
  v_new_role text;
  v_invitation_id uuid;
begin
  if tg_table_name = 'ops_pilot_tenant_memberships' then
    if tg_op = 'INSERT' then
      v_tenant_id := new.tenant_id;
      v_subject_id := new.user_id;
      v_new_role := new.role;
      v_action := 'member.added';
    elsif tg_op = 'UPDATE' then
      v_tenant_id := new.tenant_id;
      v_subject_id := new.user_id;
      v_old_role := old.role;
      v_new_role := new.role;
      v_action := 'member.role_changed';
    else
      v_tenant_id := old.tenant_id;
      v_subject_id := old.user_id;
      v_old_role := old.role;
      v_action := 'member.removed';
    end if;
  else
    if tg_op = 'INSERT' then
      v_tenant_id := new.tenant_id;
      v_email := new.email;
      v_new_role := new.role;
      v_invitation_id := new.id;
      v_action := 'invitation.created';
    elsif old.accepted_at is null and new.accepted_at is not null then
      v_tenant_id := new.tenant_id;
      v_subject_id := new.accepted_by;
      v_email := new.email;
      v_new_role := new.role;
      v_invitation_id := new.id;
      v_action := 'invitation.accepted';
    elsif old.revoked_at is null and new.revoked_at is not null then
      v_tenant_id := new.tenant_id;
      v_email := new.email;
      v_new_role := new.role;
      v_invitation_id := new.id;
      v_action := 'invitation.revoked';
    else
      return new;
    end if;
  end if;

  insert into public.ops_pilot_tenant_membership_audit
    (tenant_id, actor_id, subject_user_id, subject_email, invitation_id, action, previous_role, new_role)
  values
    (v_tenant_id, v_actor_id, v_subject_id, v_email, v_invitation_id, v_action, v_old_role, v_new_role);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.ops_pilot_log_tenant_membership_change() from public, anon, authenticated;

drop trigger if exists ops_pilot_membership_change_audit on public.ops_pilot_tenant_memberships;
create trigger ops_pilot_membership_change_audit
after insert or update of role or delete on public.ops_pilot_tenant_memberships
for each row execute function private.ops_pilot_log_tenant_membership_change();

drop trigger if exists ops_pilot_invitation_change_audit on public.ops_pilot_tenant_invitations;
create trigger ops_pilot_invitation_change_audit
after insert or update of accepted_at, revoked_at on public.ops_pilot_tenant_invitations
for each row execute function private.ops_pilot_log_tenant_membership_change();

revoke all on function public.ops_pilot_list_tenant_members(uuid) from public, anon, authenticated;
grant execute on function public.ops_pilot_list_tenant_members(uuid) to authenticated;

comment on table public.ops_pilot_tenant_membership_audit is
  'Append-only trigger-generated audit trail for tenant invitation and membership changes; visible only to tenant owners/admins.';

commit;
