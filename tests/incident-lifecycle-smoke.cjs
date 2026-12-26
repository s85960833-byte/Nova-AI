'use strict';

const assert = require('node:assert/strict');
const { normalizeIncident, transitionIncident, buildEscalationBrief } = require('../server/server/api/core/incident-lifecycle');
const { getAgentContract } = require('../server/server/api/core/agent-contracts');

const contract = getAgentContract('opspilot');
assert.ok(contract.capabilities.includes('incident_lifecycle_tracking'));
assert.ok(contract.capabilities.includes('human_reviewed_resolution_evidence'));
assert.equal(contract.machineControlEnabled, false);
assert.equal(contract.externalActionsEnabled, false);

const base = {
  tenantId: 'tenant-1', assetId: 'asset-7', title: 'Conveyor vibration alert',
  summary: 'Vibration exceeded the configured read-only alert threshold.',
  idempotencyKey: 'evt-0001', source: 'authorized_connector',
  occurredAt: '2026-12-25T15:00:00.000Z',
  severity: 'P2', customerConsent: true, scopeVerified: true
};

const created = normalizeIncident(base);
assert.ok(created.value);
assert.equal(created.value.status, 'detected');
assert.equal(created.value.automation, 'read_only_diagnostics');
assert.equal(normalizeIncident({ ...base, customerConsent: false }).error, 'customer_consent_required');
const manualReport = normalizeIncident({ ...base, source: 'customer_operator', scopeVerified: false });
assert.ok(manualReport.value, 'manual operator reports require consent but not false connector verification');
assert.equal(normalizeIncident({ ...base, scopeVerified: false }).error, 'scope_verification_required');
assert.equal(normalizeIncident({ ...base, source: 'unknown' }).error, 'invalid_source');
assert.equal(normalizeIncident({ ...base, severity: 'P9' }).error, 'invalid_severity');

const safety = normalizeIncident({ ...base, peopleAtRisk: true });
assert.equal(safety.value.severity, 'P0');
assert.equal(safety.value.status, 'awaiting_human');
assert.equal(safety.value.automation, 'stop_and_escalate');
assert.equal(safety.value.humanAcknowledgementRequired, true);

assert.equal(transitionIncident(created.value, 'resolved').error, 'invalid_state_transition');
const triaged = transitionIncident(created.value, 'triaged').value;
const diagnosing = transitionIncident(triaged, 'diagnosing').value;
const monitoring = transitionIncident(diagnosing, 'monitoring').value;
assert.equal(transitionIncident(monitoring, 'resolved').error, 'reviewed_resolution_evidence_required');
const resolved = transitionIncident(monitoring, 'resolved', {
  evidenceReviewed: true, verifiedAt: '2026-12-25T15:05:00.000Z', evidenceRef: 'telemetry-snapshot-9'
});
assert.equal(resolved.value.status, 'resolved');
assert.equal(transitionIncident(resolved.value, 'closed').value.status, 'closed');

assert.equal(transitionIncident(safety.value, 'resolved', {
  evidenceReviewed: true, verifiedAt: '2026-12-25T15:05:00.000Z', evidenceRef: 'technician-review-1'
}).error, 'human_confirmation_required');

const p0 = transitionIncident(safety.value, 'escalated').value;
assert.equal(transitionIncident(p0, 'resolved', {
  evidenceReviewed: true, verifiedAt: '2026-12-25T15:05:00.000Z', evidenceRef: 'technician-review-1'
}).error, 'human_confirmation_required');
assert.equal(transitionIncident(p0, 'resolved', {
  evidenceReviewed: true, humanConfirmed: true, verifiedAt: '2026-12-25T15:05:00.000Z', evidenceRef: 'technician-review-2'
}).value.status, 'resolved');

const brief = buildEscalationBrief(safety.value, [
  { at: '2026-12-25T15:00:00.000Z', source: 'authorized_connector', finding: 'Safety signal observed' }
], [
  { action: 'read_health_snapshot', outcome: 'No safe resolution confirmed', executed: true, secret: 'must-not-leak' }
]);
assert.equal(brief.automationStopped, true);
assert.equal(brief.secretsIncluded, false);
assert.equal(JSON.stringify(brief).includes('must-not-leak'), false);
// A caller cannot make the escalation brief claim that an action executed.
assert.equal(brief.attemptedActions[0].executed, false);
assert.equal(brief.attemptedActions[0].executionStatus, 'not_executed_by_this_release');

process.stdout.write('PASS incident lifecycle, consent, escalation, and resolution guardrails.\\n');
