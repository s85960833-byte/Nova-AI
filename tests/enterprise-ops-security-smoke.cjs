'use strict';

const assert = require('node:assert/strict');
const { classifyIncident, evaluateIncidentAction } = require('../server/server/api/core/enterprise-incident-policy');
const { CONTROL_IDS, assessSecurityPosture } = require('../server/server/api/core/security-posture');

const now = Date.parse('2026-12-25T14:30:00.000Z');
assert.deepEqual(classifyIncident({ peopleAtRisk: true, severity: 'P3', assetType: 'standard_it' }), { severity: 'P0', automation: 'stop_and_escalate' });
assert.deepEqual(classifyIncident({ severity: 'P1', assetType: 'standard_it' }), { severity: 'P1', automation: 'human_review_only' });
assert.deepEqual(classifyIncident({ severity: 'P2', assetType: 'standard_it' }), { severity: 'P2', automation: 'diagnostics_only' });
assert.deepEqual(classifyIncident({ severity: 'P3', assetType: 'ot_control' }), { severity: 'P3', automation: 'human_review_only' });
assert.deepEqual(classifyIncident({ severity: 'nonsense', assetType: 'unknown' }), { severity: 'P1', automation: 'human_review_only' });

assert.equal(evaluateIncidentAction({ severity: 'P2', assetType: 'standard_it', action: 'read_health_snapshot', customerConsent: true, scopeGranted: true }).decision, 'recommend_only');
assert.equal(evaluateIncidentAction({ severity: 'P2', assetType: 'standard_it', action: 'read_health_snapshot' }).reason, 'explicit_customer_consent_and_scope_required');
assert.equal(evaluateIncidentAction({ severity: 'P2', assetType: 'ot_control', action: 'read_health_snapshot', customerConsent: true, scopeGranted: true }).reason, 'machine_control_not_available');
assert.equal(evaluateIncidentAction({ severity: 'P2', assetType: 'standard_it', action: 'restart_service', customerConsent: true, scopeGranted: true, approval: true }).reason, 'write_actions_not_implemented');
assert.equal(evaluateIncidentAction({ severity: 'P0', assetType: 'standard_it', action: 'read_health_snapshot', customerConsent: true, scopeGranted: true }).reason, 'human_response_required');
assert.equal(evaluateIncidentAction({ severity: 'P2', assetType: 'standard_it', action: 'arbitrary_command', customerConsent: true, scopeGranted: true }).reason, 'action_not_allowlisted');

const controls = Object.fromEntries(CONTROL_IDS.map((control) => [control, {
  verified: true, signatureValid: true, sourceType: 'trusted_connector', status: 'pass', checkedAt: new Date(now - 1000).toISOString()
}]));
const verifier = (item) => item.signatureValid === true && item.sourceType === 'trusted_connector';
const good = assessSecurityPosture({ controls }, now, verifier);
assert.equal(good.overall, 'verified');
assert.equal(good.score, 100);
assert.equal(good.passed, CONTROL_IDS.length);

const untrusted = assessSecurityPosture({ controls: Object.fromEntries(CONTROL_IDS.map((control) => [control, {
  verified: true, sourceType: 'user_input', status: 'pass', checkedAt: new Date(now).toISOString()
}])) }, now);
assert.equal(untrusted.overall, 'incomplete');
assert.equal(untrusted.score, 0);
assert.equal(untrusted.unknown, CONTROL_IDS.length);

const stale = assessSecurityPosture({ controls: Object.fromEntries(CONTROL_IDS.map((control) => [control, {
  verified: true, signatureValid: true, sourceType: 'trusted_connector', status: 'pass', checkedAt: new Date(now - 25 * 60 * 60 * 1000).toISOString()
}])) }, now, verifier);
assert.equal(stale.overall, 'incomplete');
assert.equal(stale.unknown, CONTROL_IDS.length);

const failing = structuredClone(controls);
failing.identity_and_mfa.status = 'fail';
assert.equal(assessSecurityPosture({ controls: failing }, now, verifier).overall, 'at_risk');
assert.equal(assessSecurityPosture({ controls }, now).overall, 'incomplete');
assert.equal(assessSecurityPosture(null, now).overall, 'unknown');

process.stdout.write('PASS enterprise incident guardrails and evidence-based security posture checks.\n');
