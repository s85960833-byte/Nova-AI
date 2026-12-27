-- Atomically create a tenant and its initial owner membership.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create or replace function public.ops_pilot_create_tenant(p_name text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_tenant_id uuid;
  v_name text := pg_catalog.btrim(coalesce(p_name, ''));
begin
  if v_user_id is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;
  if pg_catalog.char_length(v_name) < 2 or pg_catalog.char_length(v_name) > 120 then
    raise exception 'invalid_tenant_name' using errcode = '22023';
  end if;

  insert into public.ops_pilot_tenants (name, created_by)
  values (v_name, v_user_id)
  returning id into v_tenant_id;

  insert into public.ops_pilot_tenant_memberships (tenant_id, user_id, role)
  values (v_tenant_id, v_user_id, 'owner');

  return v_tenant_id;
end;
$$;

revoke all on function public.ops_pilot_create_tenant(text) from public, anon, authenticated;
grant execute on function public.ops_pilot_create_tenant(text) to authenticated;
comment on function public.ops_pilot_create_tenant(text) is
  'SECURITY INVOKER RPC that atomically creates a tenant and its authenticated caller as the initial owner; RLS policies remain enforced.';
commit;
