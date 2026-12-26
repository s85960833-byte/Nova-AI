'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { getTenantScope } = require('../server/server/api/lib/tenant-scope');

const request = (url) => ({ url, headers: { host: 'nova.example' } });
const tenantId = '00000000-0000-4000-8000-000000000001';

assert.deepEqual(getTenantScope(request('/api/approvals')), { id: null, filter: 'tenant_id=is.null' });
assert.deepEqual(getTenantScope(request('/api/approvals?tenant_id=' + tenantId)), {
  id: tenantId, filter: 'tenant_id=eq.' + tenantId
});
assert.deepEqual(getTenantScope({}, { tenant_id: tenantId }), {
  id: tenantId, filter: 'tenant_id=eq.' + tenantId
});
assert.throws(() => getTenantScope(request('/api/approvals?tenant_id=not-a-uuid')), { statusCode: 400 });
assert.throws(() => getTenantScope({}, { tenant_id: 'not-a-uuid' }), { statusCode: 400 });

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
for (const file of ['api/approvals.js', 'api/specialist-run.js']) {
  const source = read(file);
  assert.ok(source.includes('getTenantScope(req)') || source.includes('getTenantScope(req, body)'), file + ' must parse explicit tenant scope');
  if (file !== 'api/specialist-run.js') assert.ok(source.includes('scope.filter'), file + ' must apply tenant filter to database query');
  assert.ok(source.includes('checkTenantAccess'), file + ' must preflight active tenant membership');
}
for (const file of ['api/approvals.js', 'api/specialist-run.js']) {
  const source = read(file);
  assert.ok(source.includes('tenant_id: scope.id'), file + ' must persist tenant_id');
}
const incidentsApi = read('api/ops-incidents.js');
assert.ok(incidentsApi.includes('getTenantScope(req, body || undefined)'));
assert.ok(incidentsApi.includes("requestUrl.searchParams.get('view') === 'events'"));
assert.ok(incidentsApi.includes('ops_pilot_incident_events'));
assert.ok(incidentsApi.includes('ops_pilot_tenant_memberships'));
assert.ok(incidentsApi.includes('scope.filter'));
const routeConfig = JSON.parse(read('vercel.json'));
for (const [source, destination] of [
  ['/api/audit-events', '/api/approvals?view=audit'],
  ['/api/specialist-runs', '/api/specialist-run'],
  ['/api/ops-incident-events', '/api/ops-incidents?view=events'],
  ['/api/runs', '/api/agent-run']
]) assert.ok(routeConfig.rewrites.some((item) => item.source === source && item.destination === destination), 'missing compatibility rewrite ' + source);

const specialist = read('api/specialist-run.js');
assert.ok(specialist.indexOf('checkTenantAccess') < specialist.indexOf('ops_pilot_consume_run_quota'));
assert.ok(specialist.indexOf('checkTenantAccess') < specialist.indexOf('https://api.openai.com/v1/chat/completions'));

const migration = read('supabase/migrations/20261225230000_ops_pilot_operational_tenant_isolation.sql');
for (const table of ['ops_pilot_approvals', 'ops_pilot_audit_events', 'ops_pilot_specialist_runs']) {
  assert.ok(migration.includes('alter table public.' + table));
  assert.ok(migration.includes('alter table public.' + table + ' force row level security'));
}
assert.ok(migration.includes("m.role in ('owner', 'admin', 'operator')"));
assert.ok(migration.includes('new.tenant_id'));
assert.ok(migration.includes('ops_pilot_approvals_scope_select'));
assert.ok(migration.includes('ops_pilot_audit_scope_select'));
assert.ok(migration.includes('ops_pilot_specialist_runs_scope_select'));

const activeGuard = read('supabase/migrations/20261226010000_ops_pilot_active_tenant_rls_guard.sql');
for (const table of ['ops_pilot_approvals', 'ops_pilot_audit_events', 'ops_pilot_specialist_runs']) {
  assert.ok(activeGuard.includes('public.' + table), table + ' must have active-tenant RLS');
}
assert.ok((activeGuard.match(/t.status = 'active'/g) || []).length >= 7, 'all tenant RLS policies must require active status');


const extendedGuard = read('supabase/migrations/20261226011000_ops_pilot_active_tenant_rls_extended.sql');
for (const table of [
  'ops_pilot_connectors',
  'ops_pilot_incidents',
  'ops_pilot_incident_events',
  'ops_pilot_tenant_invitations',
  'ops_pilot_tenant_membership_audit'
]) {
  assert.ok(extendedGuard.includes('public.' + table), table + ' must be guarded by active-tenant RLS');
}
assert.ok((extendedGuard.match(/t.status = 'active'/g) || []).length >= 12,
  'extended operational policies must require active tenant status');
assert.ok(extendedGuard.includes('drop policy if exists ops_pilot_invites_select'),
  'replace the existing permissive invitation SELECT policy');

const privateUsage = read('supabase/migrations/20261226012000_ops_pilot_private_schema_usage_restore.sql');
assert.ok(privateUsage.includes('grant usage on schema private to authenticated'));
assert.ok(privateUsage.includes('revoke all on function private.ops_pilot_record_approval_audit() from public, anon, authenticated'));
assert.ok(privateUsage.includes('revoke all on function private.ops_pilot_record_incident_event() from public, anon, authenticated'));

const bootstrap = read('supabase/migrations/20261225231000_ops_pilot_tenant_bootstrap_rls_fix.sql');
assert.ok(bootstrap.includes('created_by = (select auth.uid())'));
assert.ok(bootstrap.includes('ops_pilot_tenant_memberships'));

const contract = JSON.parse(read('agents/opspilot/contract.json'));
assert.equal(contract.enterpriseTenantIsolation, 'tenant_membership_rls_v1');
assert.equal(contract.dataScope, 'tenant_membership_with_owner_scoped_legacy_records');

console.log('PASS OpsPilot operational tenant scope, role preflight, and RLS contract checks');
