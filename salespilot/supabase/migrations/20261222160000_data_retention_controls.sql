begin;

create or replace function public.salespilot_purge_lead(
  p_tenant_id uuid,
  p_lead_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
begin
  if v_actor_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not salespilot_private.has_role(p_tenant_id, array['owner','admin']) then
    raise exception 'owner or admin role required' using errcode = '42501';
  end if;

  delete from public.salespilot_leads
  where tenant_id = p_tenant_id and id = p_lead_id;

  return found;
end;
$$;
revoke all on function public.salespilot_purge_lead(uuid, uuid) from public, anon;
grant execute on function public.salespilot_purge_lead(uuid, uuid) to authenticated;

create or replace function public.salespilot_delete_tenant(p_tenant_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
begin
  if v_actor_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  perform 1 from public.salespilot_tenants t
  where t.id = p_tenant_id
  for update;
  if not found then
    return false;
  end if;

  if not salespilot_private.has_role(p_tenant_id, array['owner']) then
    raise exception 'workspace owner role required' using errcode = '42501';
  end if;

  delete from public.salespilot_tenants where id = p_tenant_id;
  return found;
end;
$$;
revoke all on function public.salespilot_delete_tenant(uuid) from public, anon;
grant execute on function public.salespilot_delete_tenant(uuid) to authenticated;

-- Non-sensitive readiness probe: reports true only after all SalesPilot tables
-- exist and have row-level security enabled. No business data is returned.
create or replace function public.salespilot_health_check()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'healthy',
    count(*) = 7,
    'schema_version',
    6
  )
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = any(array[
      'salespilot_tenants',
      'salespilot_memberships',
      'salespilot_leads',
      'salespilot_followups',
      'salespilot_communication_consents',
      'salespilot_audit_events',
      'salespilot_invitations'
    ])
    and c.relrowsecurity;
$$;

revoke all on function public.salespilot_health_check() from public;
grant execute on function public.salespilot_health_check() to anon, authenticated;

commit;
