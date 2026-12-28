-- OpsPilot Official PostgreSQL security regression checks.
-- Read-only: this script inspects catalog metadata and performs no DDL/DML.
-- Run against the dedicated OpsPilot Supabase project with a privileged SQL runner.

do $opspilot_security_tests$
declare
  failures text[] := array[]::text[];
  v_count integer;
  v_proc oid;
  v_private_proc oid;
begin
  -- 1. RLS must be enabled on every application table.
  select count(*) into v_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname in ('ops_pilot_approvals', 'ops_pilot_specialist_runs', 'ops_pilot_audit_events')
    and c.relkind = 'r'
    and c.relrowsecurity;
  if v_count <> 3 then failures := array_append(failures, 'RLS not enabled on all three OpsPilot tables'); end if;

  -- 2. All expected tables must exist (missing objects are not a pass).
  select count(*) into v_count
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname in ('ops_pilot_approvals', 'ops_pilot_specialist_runs', 'ops_pilot_audit_events')
    and c.relkind = 'r';
  if v_count <> 3 then failures := array_append(failures, 'One or more required OpsPilot tables are missing'); end if;

  -- 3. Anonymous role must have no direct access to the protected tables.
  if has_table_privilege('anon', 'public.ops_pilot_approvals', 'SELECT')
     or has_table_privilege('anon', 'public.ops_pilot_approvals', 'INSERT')
     or has_table_privilege('anon', 'public.ops_pilot_specialist_runs', 'SELECT')
     or has_table_privilege('anon', 'public.ops_pilot_specialist_runs', 'INSERT')
     or has_table_privilege('anon', 'public.ops_pilot_audit_events', 'SELECT')
     or has_table_privilege('anon', 'public.ops_pilot_audit_events', 'INSERT') then
    failures := array_append(failures, 'Anonymous role has direct table privileges');
  end if;

  -- 4. Clients must not directly update approvals; state changes go through the dual-signoff RPC.
  if has_table_privilege('authenticated', 'public.ops_pilot_approvals', 'UPDATE')
     or has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'status', 'UPDATE')
     or has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'decided_at', 'UPDATE')
     or has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'owner_id', 'UPDATE')
     or has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'action', 'UPDATE')
     or has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'payload_sha256', 'UPDATE')
     or has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'expires_at', 'UPDATE') then
    failures := array_append(failures, 'Authenticated role can directly update approval rows or decision columns');
  end if;

  -- 5. Approval policies must scope reads/writes to auth.uid().
  select count(*) into v_count from pg_policies
  where schemaname = 'public' and tablename = 'ops_pilot_approvals'
    and roles @> array['authenticated']::name[]
    and cmd = 'SELECT' and coalesce(qual, '') like '%auth.uid()%';
  if v_count <> 1 then failures := array_append(failures, 'Approval owner-only SELECT policy is missing'); end if;
  select count(*) into v_count from pg_policies
  where schemaname = 'public' and tablename = 'ops_pilot_approvals'
    and roles @> array['authenticated']::name[]
    and cmd = 'INSERT'
    and coalesce(with_check, '') like '%auth.uid()%'
    and coalesce(with_check, '') like '%active%';
  if v_count <> 1 then failures := array_append(failures, 'Approval INSERT policy must enforce owner identity and active tenant membership'); end if;

  -- 6. Specialist run policies must enforce owner scope for SELECT and INSERT.
  select count(*) into v_count from pg_policies
  where schemaname = 'public' and tablename = 'ops_pilot_specialist_runs'
    and roles @> array['authenticated']::name[]
    and cmd = 'SELECT' and coalesce(qual, '') like '%auth.uid()%';
  if v_count <> 1 then failures := array_append(failures, 'Specialist-run owner-only SELECT policy is missing'); end if;
  select count(*) into v_count from pg_policies
  where schemaname = 'public' and tablename = 'ops_pilot_specialist_runs'
    and cmd = 'INSERT' and coalesce(with_check, '') like '%auth.uid()%';
  if v_count <> 1 then failures := array_append(failures, 'Specialist-run INSERT owner check is missing'); end if;

  -- 7. Audit trail must be readable only by owner and never client-writable.
  if has_table_privilege('authenticated', 'public.ops_pilot_audit_events', 'INSERT')
     or has_table_privilege('authenticated', 'public.ops_pilot_audit_events', 'UPDATE')
     or has_table_privilege('authenticated', 'public.ops_pilot_audit_events', 'DELETE')
     or has_table_privilege('authenticated', 'public.ops_pilot_audit_events', 'TRUNCATE')
     or has_table_privilege('anon', 'public.ops_pilot_audit_events', 'SELECT') then
    failures := array_append(failures, 'Audit table is client-writable or anonymously readable');
  end if;
  select count(*) into v_count from pg_policies
  where schemaname = 'public' and tablename = 'ops_pilot_audit_events'
    and cmd = 'SELECT' and coalesce(qual, '') like '%auth.uid()%';
  if v_count <> 1 then failures := array_append(failures, 'Audit owner-only SELECT policy is missing'); end if;

  -- 8. Approval lifecycle audit must be database-triggered by the private function.
  v_proc := to_regprocedure('private.ops_pilot_record_approval_audit()');
  if v_proc is null or not exists (
    select 1 from pg_trigger t
    where t.tgrelid = 'public.ops_pilot_approvals'::regclass
      and not t.tgisinternal and t.tgenabled <> 'D' and t.tgfoid = v_proc
  ) then
    failures := array_append(failures, 'Enabled approval audit trigger/private function is missing');
  end if;

  -- 9. Private audit function must not be callable by client roles or PUBLIC.
  if v_proc is null
     or has_function_privilege('anon', v_proc, 'EXECUTE')
     or has_function_privilege('authenticated', v_proc, 'EXECUTE')
     or has_function_privilege('public', v_proc, 'EXECUTE') then
    failures := array_append(failures, 'Private audit trigger function is executable by a client role');
  end if;

  -- 10. Quota RPC must be authenticated-only, SECURITY INVOKER, and fixed search_path.
  v_proc := to_regprocedure('public.ops_pilot_consume_run_quota()');
  if not exists (
       select 1 from pg_attribute a
       where a.attrelid = 'public.ops_pilot_approvals'::regclass
         and a.attname = 'payload_ciphertext' and not a.attisdropped
     )
     or v_proc is null
     or (select prosecdef from pg_proc where oid = v_proc)
     or not has_function_privilege('authenticated', v_proc, 'EXECUTE')
     or has_function_privilege('anon', v_proc, 'EXECUTE')
     or has_function_privilege('public', v_proc, 'EXECUTE')
     or not exists (
       select 1 from pg_proc p
       where p.oid = v_proc and p.proconfig @> array['search_path=""']
     ) then
    failures := array_append(failures, 'Encrypted approval payload column or authenticated-only hardened quota RPC is missing/unsafe');
  end if;

  -- 11. Quota counters must saturate above the limit and remain private.
  if v_proc is null
     or not exists (
       select 1 from pg_proc p
       where p.oid = v_proc
         and p.prosrc like '%auth.uid()%'
         and p.prosrc like '%least(%'
     )
     or has_table_privilege('anon', 'private.ops_pilot_run_rate_limits', 'SELECT')
     or not (select relrowsecurity and relforcerowsecurity from pg_class where oid = 'private.ops_pilot_run_rate_limits'::regclass)
     or not has_schema_privilege('authenticated', 'private', 'USAGE')
     or not has_table_privilege('authenticated', 'private.ops_pilot_run_rate_limits', 'SELECT')
     or not has_table_privilege('authenticated', 'private.ops_pilot_run_rate_limits', 'INSERT')
     or not has_table_privilege('authenticated', 'private.ops_pilot_run_rate_limits', 'UPDATE')
     or not exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'ops_pilot_run_rate_limits' and policyname = 'ops_pilot_quota_owner_select' and cmd = 'SELECT' and coalesce(qual, '') like '%auth.uid()%')
     or not exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'ops_pilot_run_rate_limits' and policyname = 'ops_pilot_quota_owner_insert' and cmd = 'INSERT' and coalesce(with_check, '') like '%auth.uid()%')
     or not exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'ops_pilot_run_rate_limits' and policyname = 'ops_pilot_quota_owner_update' and cmd = 'UPDATE' and coalesce(qual, '') like '%auth.uid()%' and coalesce(with_check, '') like '%auth.uid()%') then
    failures := array_append(failures, 'Quota counters are not saturated or private to the server');
  end if;

  -- 12. Tenant-scoped operational policies must also require an active tenant.
  select count(*) into v_count from pg_policies
  where schemaname = 'public'
    and tablename in ('ops_pilot_approvals', 'ops_pilot_audit_events', 'ops_pilot_specialist_runs')
    and cmd in ('SELECT', 'INSERT', 'UPDATE')
    and (coalesce(qual, '') || coalesce(with_check, '')) like '%active%';
  if v_count <> 6 then
    failures := array_append(failures, 'Tenant-scoped operational RLS policies do not all require active tenant status');
  end if;

  -- 13. Extended tenant-owned tables must all fail closed when a tenant is inactive.
  select count(*) into v_count from pg_policies
  where schemaname = 'public'
    and tablename in (
      'ops_pilot_connectors',
      'ops_pilot_incidents',
      'ops_pilot_incident_events',
      'ops_pilot_tenant_invitations',
      'ops_pilot_tenant_membership_audit'
    )
    and (coalesce(qual, '') || coalesce(with_check, '')) like '%active%';
  if v_count <> 12 then
    failures := array_append(failures, 'Extended tenant-owned RLS policies do not all require active tenant status');
  end if;

  -- 14. Every tenant-owned operational table must enforce and FORCE RLS.
  select count(*) into v_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname in (
      'ops_pilot_tenants',
      'ops_pilot_tenant_memberships',
      'ops_pilot_connectors',
      'ops_pilot_tenant_invitations',
      'ops_pilot_tenant_membership_audit',
      'ops_pilot_approvals',
      'ops_pilot_audit_events',
      'ops_pilot_specialist_runs',
      'ops_pilot_incidents',
      'ops_pilot_incident_events'
    )
    and c.relkind = 'r'
    and c.relrowsecurity
    and c.relforcerowsecurity;
  if v_count <> 10 then
    failures := array_append(failures, 'One or more tenant-owned tables are missing FORCE ROW LEVEL SECURITY');
  end if;

  -- 15. Invitation secrets and tenant metadata must not be exposed to anon or token hashes to clients.
  if has_table_privilege('anon', 'public.ops_pilot_tenants', 'SELECT')
     or has_table_privilege('anon', 'public.ops_pilot_tenant_memberships', 'SELECT')
     or has_table_privilege('anon', 'public.ops_pilot_tenant_invitations', 'SELECT')
     or has_column_privilege('authenticated', 'public.ops_pilot_tenant_invitations', 'token_hash', 'SELECT') then
    failures := array_append(failures, 'Tenant data or invitation token hashes are directly readable by an unauthorized role');
  end if;

  -- 16. Incident events must remain trigger-generated and append-only for client roles.
  if has_table_privilege('anon', 'public.ops_pilot_incidents', 'SELECT')
     or has_table_privilege('anon', 'public.ops_pilot_incident_events', 'SELECT')
     or has_table_privilege('authenticated', 'public.ops_pilot_incident_events', 'INSERT')
     or has_table_privilege('authenticated', 'public.ops_pilot_incident_events', 'UPDATE')
     or has_table_privilege('authenticated', 'public.ops_pilot_incident_events', 'DELETE')
     or has_table_privilege('authenticated', 'public.ops_pilot_incident_events', 'TRUNCATE') then
    failures := array_append(failures, 'Incident registry or append-only event log has unsafe client privileges');
  end if;

  -- 17. High-severity resolution and incident provenance must be enforced by database constraints.
  if not exists (
       select 1 from pg_constraint
       where conrelid = 'public.ops_pilot_incidents'::regclass
         and conname = 'ops_pilot_incidents_p0_p1_human_confirmation_check'
         and contype = 'c' and convalidated
     )
     or not exists (
       select 1 from pg_constraint
       where conrelid = 'public.ops_pilot_incidents'::regclass
         and conname = 'ops_pilot_incidents_scope_provenance_check'
         and contype = 'c' and convalidated
     )
     or not exists (
       select 1 from pg_trigger t
       where t.tgrelid = 'public.ops_pilot_incidents'::regclass
         and not t.tgisinternal and t.tgenabled <> 'D'
         and t.tgfoid = to_regprocedure('private.ops_pilot_record_incident_event()')
     )
     or has_function_privilege('anon', 'private.ops_pilot_record_incident_event()', 'EXECUTE')
     or has_function_privilege('authenticated', 'private.ops_pilot_record_incident_event()', 'EXECUTE') then
    failures := array_append(failures, 'Incident human-confirmation, provenance, or private audit-trigger enforcement is missing');
  end if;


  -- 18. Resolution identity must be database-derived, never client-supplied.
  if has_column_privilege('authenticated', 'public.ops_pilot_incidents', 'human_confirmation_at', 'UPDATE')
     or has_column_privilege('authenticated', 'public.ops_pilot_incidents', 'human_confirmed_by', 'UPDATE')
     or has_column_privilege('authenticated', 'public.ops_pilot_incidents', 'resolved_by', 'UPDATE')
     or not exists (
       select 1 from pg_trigger t
       where t.tgrelid = 'public.ops_pilot_incidents'::regclass
         and not t.tgisinternal and t.tgenabled <> 'D'
         and t.tgfoid = to_regprocedure('private.ops_pilot_enforce_incident_resolution_actor()')
     )
     or has_function_privilege('anon', 'private.ops_pilot_enforce_incident_resolution_actor()', 'EXECUTE')
     or has_function_privilege('authenticated', 'private.ops_pilot_enforce_incident_resolution_actor()', 'EXECUTE')
     or not exists (
       select 1 from pg_proc p
       where p.oid = to_regprocedure('private.ops_pilot_enforce_incident_resolution_actor()')
         and p.prosrc like '%auth.uid()%'
         and p.prosrc like '%new.resolved_by%'
         and p.prosrc like '%new.human_confirmed_by%'
     ) then
    failures := array_append(failures, 'Incident resolution actor can be client-spoofed or database actor trigger is missing');
  end if;

  -- 19. Dual-approval sign-offs must be FORCE-RLS protected and client read-only.
  if not exists (
       select 1 from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public'
         and c.relname = 'ops_pilot_approval_signoffs'
         and c.relkind = 'r'
         and c.relrowsecurity
         and c.relforcerowsecurity
     )
     or not has_table_privilege('authenticated', 'public.ops_pilot_approval_signoffs', 'SELECT')
     or has_table_privilege('authenticated', 'public.ops_pilot_approval_signoffs', 'INSERT')
     or has_table_privilege('authenticated', 'public.ops_pilot_approval_signoffs', 'UPDATE')
     or has_table_privilege('authenticated', 'public.ops_pilot_approval_signoffs', 'DELETE')
     or has_table_privilege('authenticated', 'public.ops_pilot_approval_signoffs', 'TRUNCATE')
     or has_table_privilege('anon', 'public.ops_pilot_approval_signoffs', 'SELECT')
     or has_table_privilege('anon', 'public.ops_pilot_approval_signoffs', 'INSERT') then
    failures := array_append(failures, 'Dual-approval sign-off table is not FORCE-RLS protected and client read-only');
  end if;

  -- 20. Sign-off reads must be restricted to authenticated members of active tenants.
  select count(*) into v_count from pg_policies
  where schemaname = 'public'
    and tablename = 'ops_pilot_approval_signoffs'
    and roles @> array['authenticated']::name[]
    and cmd = 'SELECT'
    and coalesce(qual, '') like '%auth.uid()%'
    and coalesce(qual, '') like '%active%';
  if v_count <> 1 then
    failures := array_append(failures, 'Dual-approval sign-off SELECT policy must require authenticated active tenant membership');
  end if;

  -- 21. The exposed dual-signoff endpoint is an authenticated SECURITY INVOKER wrapper.
  -- Its privileged implementation is internal to the non-exposed private schema.
  v_proc := to_regprocedure('public.ops_pilot_record_approval_signoff(uuid,text)');
  v_private_proc := to_regprocedure('private.ops_pilot_record_approval_signoff(uuid,text)');
  if v_proc is null
     or (select prosecdef from pg_proc where oid = v_proc)
     or not has_function_privilege('authenticated', v_proc, 'EXECUTE')
     or has_function_privilege('anon', v_proc, 'EXECUTE')
     or has_function_privilege('public', v_proc, 'EXECUTE')
     or not exists (
       select 1 from pg_proc p
       where p.oid = v_proc
         and p.proconfig @> array['search_path=""']
         and p.prosrc like '%private.ops_pilot_record_approval_signoff%'
     )
     or v_private_proc is null
     or not (select prosecdef from pg_proc where oid = v_private_proc)
     or not has_function_privilege('authenticated', v_private_proc, 'EXECUTE')
     or has_function_privilege('anon', v_private_proc, 'EXECUTE')
     or has_function_privilege('public', v_private_proc, 'EXECUTE')
     or not exists (
       select 1 from pg_proc p
       where p.oid = v_private_proc
         and p.proconfig @> array['search_path=""']
         and p.prosrc like '%auth.uid()%'
         and p.prosrc like '%owner%'
         and p.prosrc like '%manager%'
     )
     or not has_schema_privilege('authenticated', 'private', 'USAGE')
     or has_schema_privilege('anon', 'private', 'USAGE') then
    failures := array_append(failures, 'Dual-signoff endpoint must expose only an authenticated invoker wrapper over a guarded private implementation');
  end if;

  -- 22. Sign-off uniqueness must prevent duplicate role or same-user approvals.
  if not exists (
       select 1 from pg_constraint
       where conrelid = 'public.ops_pilot_approval_signoffs'::regclass
         and contype = 'u'
         and pg_get_constraintdef(oid) like '%(approval_id, approver_role)%'
     )
     or not exists (
       select 1 from pg_constraint
       where conrelid = 'public.ops_pilot_approval_signoffs'::regclass
         and contype = 'u'
         and pg_get_constraintdef(oid) like '%(approval_id, approver_id)%'
     )
     or not exists (
       select 1 from pg_indexes
       where schemaname = 'public'
         and tablename = 'ops_pilot_approval_signoffs'
         and indexname = 'ops_pilot_approval_signoffs_approver_id_idx'
     ) then
    failures := array_append(failures, 'Dual-signoff role and approver uniqueness constraints are missing');
  end if;

  -- 23. Private tenant-admin implementations must fail closed for suspended tenants.
  if not exists (
       select 1 from pg_proc p
       where p.oid = to_regprocedure('private.ops_pilot_revoke_tenant_invitation(uuid)')
         and p.proconfig @> array['search_path=""']
         and p.prosrc like '%ops_pilot_tenants%'
         and p.prosrc like '%status = ''active''%'
         and p.prosrc like '%auth.uid()%'
     )
     or not exists (
       select 1 from pg_proc p
       where p.oid = to_regprocedure('private.ops_pilot_change_tenant_member_role(uuid,uuid,text)')
         and p.proconfig @> array['search_path=""']
         and p.prosrc like '%ops_pilot_tenants%'
         and p.prosrc like '%status = ''active''%'
         and p.prosrc like '%auth.uid()%'
     )
     or not exists (
       select 1 from pg_proc p
       where p.oid = to_regprocedure('private.ops_pilot_remove_tenant_member(uuid,uuid)')
         and p.proconfig @> array['search_path=""']
         and p.prosrc like '%ops_pilot_tenants%'
         and p.prosrc like '%status = ''active''%'
         and p.prosrc like '%auth.uid()%'
     ) then
    failures := array_append(failures, 'Private tenant-admin implementations must require active tenant membership and fixed search_path');
  end if;

  -- 24. Privileged implementations live in private; exposed RPCs are invoker wrappers.
  if exists (
       select 1
       from (values
         ('private.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz)'::regprocedure, 'public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz)'::regprocedure, 'tenant_admin_required', 'private.ops_pilot_create_tenant_invitation'),
         ('private.ops_pilot_revoke_tenant_invitation(uuid)'::regprocedure, 'public.ops_pilot_revoke_tenant_invitation(uuid)'::regprocedure, 'tenant_admin_required', 'private.ops_pilot_revoke_tenant_invitation'),
         ('private.ops_pilot_change_tenant_member_role(uuid,uuid,text)'::regprocedure, 'public.ops_pilot_change_tenant_member_role(uuid,uuid,text)'::regprocedure, 'role_change_not_permitted', 'private.ops_pilot_change_tenant_member_role'),
         ('private.ops_pilot_remove_tenant_member(uuid,uuid)'::regprocedure, 'public.ops_pilot_remove_tenant_member(uuid,uuid)'::regprocedure, 'member_removal_not_permitted', 'private.ops_pilot_remove_tenant_member'),
         ('private.ops_pilot_record_approval_signoff(uuid,text)'::regprocedure, 'public.ops_pilot_record_approval_signoff(uuid,text)'::regprocedure, 'owner_or_manager_signoff_required', 'private.ops_pilot_record_approval_signoff')
       ) expected(private_proc, public_proc, guard, delegate)
       join pg_proc p on p.oid = expected.private_proc
       join pg_proc w on w.oid = expected.public_proc
       where not p.prosecdef
          or not (p.proconfig @> array['search_path=""'])
          or p.prosrc not like '%auth.uid()%'
          or p.prosrc not like '%' || expected.guard || '%'
          or not has_function_privilege('authenticated', p.oid, 'EXECUTE')
          or has_function_privilege('anon', p.oid, 'EXECUTE')
          or has_function_privilege('public', p.oid, 'EXECUTE')
          or w.prosecdef
          or not (w.proconfig @> array['search_path=""'])
          or w.prosrc not like '%' || expected.delegate || '%'
          or not has_function_privilege('authenticated', w.oid, 'EXECUTE')
          or has_function_privilege('anon', w.oid, 'EXECUTE')
          or has_function_privilege('public', w.oid, 'EXECUTE')
     )
     or (select count(*) from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'private'
           and p.proname in (
             'ops_pilot_create_tenant_invitation',
             'ops_pilot_revoke_tenant_invitation',
             'ops_pilot_change_tenant_member_role',
             'ops_pilot_remove_tenant_member',
             'ops_pilot_record_approval_signoff'
           )) <> 5
     or (select count(*) from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and p.proname in (
             'ops_pilot_create_tenant_invitation',
             'ops_pilot_revoke_tenant_invitation',
             'ops_pilot_change_tenant_member_role',
             'ops_pilot_remove_tenant_member',
             'ops_pilot_record_approval_signoff'
           )) <> 5
     or not has_schema_privilege('authenticated', 'private', 'USAGE')
     or has_schema_privilege('anon', 'private', 'USAGE') then
    failures := array_append(failures, 'Privileged RPCs must use private SECURITY DEFINER implementations and authenticated-only public invoker wrappers');
  end if;

  if cardinality(failures) > 0 then
    raise exception 'OpsPilot PostgreSQL security checks failed: %', array_to_string(failures, '; ');
  end if;

  raise notice 'PASS: all 24 OpsPilot PostgreSQL security regression checks passed';
end
$opspilot_security_tests$;
