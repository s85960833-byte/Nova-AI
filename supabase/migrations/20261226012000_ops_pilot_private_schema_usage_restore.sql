-- Restore the minimum private-schema namespace access required by the invoker quota RPC.
-- Only the owner-RLS quota table and two caller-bound helper functions are client-usable.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

revoke all on schema private from public, anon, service_role;
grant usage on schema private to authenticated;

revoke all on private.ops_pilot_run_rate_limits from public, anon, authenticated;
grant select, insert, update on private.ops_pilot_run_rate_limits to authenticated;

revoke all on function private.ops_pilot_log_tenant_membership_change() from public, anon, authenticated;
revoke all on function private.ops_pilot_record_approval_audit() from public, anon, authenticated;
revoke all on function private.ops_pilot_record_incident_event() from public, anon, authenticated;

commit;
