begin;

-- Database-level tenant guard: even a direct REST or future code path cannot
-- assign a lead to a user who is not a member of that same workspace.
create or replace function salespilot_private.validate_lead_assignee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.assigned_to is not null and not exists (
    select 1
    from public.salespilot_memberships m
    where m.tenant_id = new.tenant_id
      and m.user_id = new.assigned_to
  ) then
    raise exception 'lead assignee must belong to the same workspace'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function salespilot_private.validate_lead_assignee() from public, anon, authenticated;

drop trigger if exists salespilot_leads_assignee_membership_guard on public.salespilot_leads;
create trigger salespilot_leads_assignee_membership_guard
before insert or update of assigned_to, tenant_id on public.salespilot_leads
for each row execute function salespilot_private.validate_lead_assignee();

-- Return only the display fields needed by the assignment picker. Email
-- addresses remain limited to the owner/admin member-management directory.
create or replace function public.salespilot_list_assignable_members(p_tenant_id uuid)
returns table (
  user_id uuid,
  full_name text,
  role text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not salespilot_private.has_role(p_tenant_id, array['owner','admin','manager']) then
    raise exception 'workspace owner, admin or manager role required' using errcode = '42501';
  end if;

  return query
  select
    m.user_id,
    coalesce(u.raw_user_meta_data ->> 'full_name', ''),
    m.role
  from public.salespilot_memberships m
  join auth.users u on u.id = m.user_id
  where m.tenant_id = p_tenant_id
  order by m.joined_at asc;
end;
$$;

revoke all on function public.salespilot_list_assignable_members(uuid) from public, anon;
grant execute on function public.salespilot_list_assignable_members(uuid) to authenticated;

-- Bump the readiness contract only when the new assignment directory and
-- database trigger are installed and discoverable.
create or replace function public.salespilot_health_check()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'healthy',
    (
      select count(*) = 7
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
        and c.relrowsecurity
    )
    and (
      select count(*) = 8
      from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = any(array[
          'salespilot_create_tenant',
          'salespilot_log_lead_export',
          'salespilot_accept_invitation',
          'salespilot_update_member_role',
          'salespilot_list_members',
          'salespilot_purge_lead',
          'salespilot_delete_tenant',
          'salespilot_list_assignable_members'
        ])
    )
    and (
      select count(*) >= 4
      from pg_catalog.pg_trigger t
      join pg_catalog.pg_class c on c.oid = t.tgrelid
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and t.tgname in (
          'salespilot_leads_audit',
          'salespilot_followups_audit',
          'salespilot_consents_audit',
          'salespilot_invitations_audit',
          'salespilot_memberships_audit'
        )
        and not t.tgisinternal
    )
    and exists (
      select 1
      from pg_catalog.pg_trigger t
      join pg_catalog.pg_class c on c.oid = t.tgrelid
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relname = 'salespilot_leads'
        and t.tgname = 'salespilot_leads_assignee_membership_guard'
        and not t.tgisinternal
    ),
    'schema_version',
    7
  );
$$;

revoke all on function public.salespilot_health_check() from public;
grant execute on function public.salespilot_health_check() to anon, authenticated;

commit;
