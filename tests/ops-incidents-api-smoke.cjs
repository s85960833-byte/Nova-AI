'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { normalizeIncident, transitionIncident } = require('../server/api/core/incident-lifecycle');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const api = read('api/ops-incidents.js');
const vercelConfig = JSON.parse(read('vercel.json'));
const migration = read('supabase/migrations/20261226001000_ops_pilot_incident_registry.sql');
const auditMigration = read('supabase/migrations/20261226002000_ops_pilot_incident_audit.sql');
const fkIndexes = read('supabase/migrations/20261226003000_ops_pilot_incident_fk_indexes.sql');
const confirmationMigration = read('supabase/migrations/20261226004000_ops_pilot_human_confirmation_and_audit_retention.sql');
const provenanceMigration = read('supabase/migrations/20261226005000_ops_pilot_manual_incident_scope_provenance.sql');
const resolutionActorMigration = read('supabase/migrations/20261227000100_ops_pilot_derive_incident_resolution_actor.sql');

const base = {
  tenantId: '00000000-0000-4000-8000-000000000001',
  assetId: 'asset-9',
  title: 'Cooling system alert',
  summary: 'Read-only monitoring reported an unusual temperature signal.',
  idempotencyKey: 'event-2026-0009',
  source: 'customer_operator',
  occurredAt: '2026-12-25T15:00:00.000Z',
  severity: 'P2',
  customerConsent: true,
  scopeVerified: true
};
assert.ok(normalizeIncident(base).value);
assert.equal(normalizeIncident({ ...base, customerConsent: false }).error, 'customer_consent_required');
assert.ok(normalizeIncident({ ...base, scopeVerified: false }).value, 'manual customer reports must not claim connector scope verification');
assert.equal(normalizeIncident({ ...base, source: 'authorized_connector', scopeVerified: false }).error, 'scope_verification_required');
assert.ok(normalizeIncident({ ...base, source: 'authorized_connector', scopeVerified: true }).value);
assert.equal(normalizeIncident({ ...base, peopleAtRisk: true }).value.severity, 'P0');

const p0 = normalizeIncident({ ...base, safetyCriticalAsset: true }).value;
assert.equal(p0.status, 'awaiting_human');
assert.equal(transitionIncident(p0, 'resolved', {
  evidenceReviewed: true,
  verifiedAt: '2026-12-25T15:10:00.000Z',
  evidenceRef: 'technician-review-3'
}).error, 'human_confirmation_required');

for (const expected of [
  "getTenantScope(req, body || undefined)",
  "connector_source_not_verified",
  "tenant_not_active_or_not_authorized",
  "source: 'customer_operator'",
  "ops_pilot_tenant_memberships",
  "tenant_operator_role_required",
  "externalActionsPerformed: false",
  "status=eq.",
  "same_origin_required"
]) assert.ok(api.includes(expected), 'API must enforce ' + expected);

for (const expected of [
  "enable row level security",
  "force row level security",
  "ops_pilot_incidents_member_select",
  "ops_pilot_incidents_operator_insert",
  "ops_pilot_incidents_operator_update",
  "unique (tenant_id, idempotency_key)",
  "customer_consent_at",
  "scope_verified_at"
]) assert.ok(migration.includes(expected), 'Migration must include ' + expected);

assert.ok(api.includes("requestUrl.searchParams.get('view') === 'events'"));
assert.ok(api.includes('ops_pilot_incident_events'));
assert.ok(api.includes('incident_audit_unavailable'));
assert.ok(vercelConfig.rewrites.some((item) => item.source === '/api/ops-incident-events' && item.destination === '/api/ops-incidents?view=events'));
assert.ok(!api.includes('patch.human_confirmation_at'), 'API must not supply the human-confirmation timestamp');
assert.ok(!api.includes('patch.human_confirmed_by'), 'API must not supply the human-confirmation identity');
assert.ok(!api.includes('patch.resolved_by'), 'API must not supply the resolver identity');
assert.ok(resolutionActorMigration.includes('revoke update (human_confirmation_at, human_confirmed_by, resolved_by)'));
assert.ok(resolutionActorMigration.includes('auth.uid()'));
assert.ok(resolutionActorMigration.includes('new.human_confirmed_by := v_actor'));
assert.ok(resolutionActorMigration.includes('new.resolved_by := v_actor'));
assert.ok(resolutionActorMigration.includes('ops_pilot_incident_resolution_actor'));
assert.ok(resolutionActorMigration.includes('revoke update (human_confirmation_at, human_confirmed_by, resolved_by)'));
assert.ok(resolutionActorMigration.includes('auth.uid()'));
assert.ok(resolutionActorMigration.includes('new.human_confirmed_by := v_actor'));
assert.ok(resolutionActorMigration.includes('new.resolved_by := v_actor'));
assert.ok(resolutionActorMigration.includes('ops_pilot_incident_resolution_actor'));
assert.ok(confirmationMigration.includes('human_confirmation_at'));
assert.ok(confirmationMigration.includes('human_confirmed_by'));
assert.ok(confirmationMigration.includes('on delete restrict'));
assert.ok(confirmationMigration.includes('ops_pilot_incident_events_incident_id_fkey'));
assert.ok(confirmationMigration.includes('ops_pilot_incidents_p0_p1_human_confirmation_check'));
assert.ok(!/delete from public\.ops_pilot_incidents/i.test(migration));
assert.ok(!/machine_control_enabled\s*=\s*true/i.test(api + migration));
process.stdout.write('PASS tenant-scoped incident API, consent, idempotency, and RLS source checks.\n');
