-- Keep privileged tenant-management and dual-signoff implementations outside the
-- exposed public API schema. Preserve the existing PostgREST RPC names as
-- SECURITY INVOKER wrappers. The private schema must remain unexposed.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) set schema private;
alter function public.ops_pilot_revoke_tenant_invitation(uuid) set schema private;
alter function public.ops_pilot_change_tenant_member_role(uuid,uuid,text) set schema private;
alter function public.ops_pilot_remove_tenant_member(uuid,uuid) set schema private;
alter function public.ops_pilot_record_approval_signoff(uuid,text) set schema private;

create or replace function public.ops_pilot_create_tenant_invitation(
  p_tenant_id uuid, p_email text, p_role text, p_token_hash text, p_expires_at timestamptz
) returns uuid
language sql security invoker set search_path = ''
as $$
  select private.ops_pilot_create_tenant_invitation($1, $2, $3, $4, $5);
$$;

create or replace function public.ops_pilot_revoke_tenant_invitation(p_invitation_id uuid)
returns boolean
language sql security invoker set search_path = ''
as $$
  select private.ops_pilot_revoke_tenant_invitation($1);
$$;

create or replace function public.ops_pilot_change_tenant_member_role(
  p_tenant_id uuid, p_user_id uuid, p_new_role text
) returns boolean
language sql security invoker set search_path = ''
as $$
  select private.ops_pilot_change_tenant_member_role($1, $2, $3);
$$;

create or replace function public.ops_pilot_remove_tenant_member(p_tenant_id uuid, p_user_id uuid)
returns boolean
language sql security invoker set search_path = ''
as $$
  select private.ops_pilot_remove_tenant_member($1, $2);
$$;

create or replace function public.ops_pilot_record_approval_signoff(
  p_approval_id uuid, p_decision text
) returns jsonb
language sql security invoker set search_path = ''
as $$
  select private.ops_pilot_record_approval_signoff($1, $2);
$$;

-- Authenticated callers need USAGE and EXECUTE for invoker wrappers to delegate
-- to the guarded private implementations; anon and PUBLIC do not.
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

revoke all on function private.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) from public, anon, authenticated;
revoke all on function private.ops_pilot_revoke_tenant_invitation(uuid) from public, anon, authenticated;
revoke all on function private.ops_pilot_change_tenant_member_role(uuid,uuid,text) from public, anon, authenticated;
revoke all on function private.ops_pilot_remove_tenant_member(uuid,uuid) from public, anon, authenticated;
revoke all on function private.ops_pilot_record_approval_signoff(uuid,text) from public, anon, authenticated;

grant execute on function private.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) to authenticated;
grant execute on function private.ops_pilot_revoke_tenant_invitation(uuid) to authenticated;
grant execute on function private.ops_pilot_change_tenant_member_role(uuid,uuid,text) to authenticated;
grant execute on function private.ops_pilot_remove_tenant_member(uuid,uuid) to authenticated;
grant execute on function private.ops_pilot_record_approval_signoff(uuid,text) to authenticated;

revoke all on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) from public, anon, authenticated;
revoke all on function public.ops_pilot_revoke_tenant_invitation(uuid) from public, anon, authenticated;
revoke all on function public.ops_pilot_change_tenant_member_role(uuid,uuid,text) from public, anon, authenticated;
revoke all on function public.ops_pilot_remove_tenant_member(uuid,uuid) from public, anon, authenticated;
revoke all on function public.ops_pilot_record_approval_signoff(uuid,text) from public, anon, authenticated;

grant execute on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) to authenticated;
grant execute on function public.ops_pilot_revoke_tenant_invitation(uuid) to authenticated;
grant execute on function public.ops_pilot_change_tenant_member_role(uuid,uuid,text) to authenticated;
grant execute on function public.ops_pilot_remove_tenant_member(uuid,uuid) to authenticated;
grant execute on function public.ops_pilot_record_approval_signoff(uuid,text) to authenticated;

comment on function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz)
  is 'Authenticated SECURITY INVOKER API wrapper for the guarded private tenant invitation implementation.';
comment on function public.ops_pilot_revoke_tenant_invitation(uuid)
  is 'Authenticated SECURITY INVOKER API wrapper for the guarded private invitation-revoke implementation.';
comment on function public.ops_pilot_change_tenant_member_role(uuid,uuid,text)
  is 'Authenticated SECURITY INVOKER API wrapper for the guarded private tenant role-change implementation.';
comment on function public.ops_pilot_remove_tenant_member(uuid,uuid)
  is 'Authenticated SECURITY INVOKER API wrapper for the guarded private tenant member-removal implementation.';
comment on function public.ops_pilot_record_approval_signoff(uuid,text)
  is 'Authenticated SECURITY INVOKER API wrapper for the guarded private dual-signoff implementation.';

commit;
