'use strict';

const CONTROL_IDS = Object.freeze([
  'identity_and_mfa',
  'least_privilege',
  'tenant_isolation',
  'encryption_at_rest',
  'transport_security',
  'audit_integrity',
  'patch_and_vulnerability_management',
  'network_segmentation',
  'backup_and_recovery',
  'monitoring_and_alerting',
  'incident_response'
]);
const MAX_EVIDENCE_AGE_MS = 24 * 60 * 60 * 1000;

function assessSecurityPosture(snapshot, now = Date.now(), verifyEvidence) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) || !Number.isFinite(now)) {
    return { overall: 'unknown', score: null, findings: CONTROL_IDS.map((control) => ({ control, status: 'unknown', reason: 'invalid_snapshot' })) };
  }
  const controls = snapshot.controls && typeof snapshot.controls === 'object' && !Array.isArray(snapshot.controls) ? snapshot.controls : {};
  const findings = CONTROL_IDS.map((control) => {
    const item = controls[control];
    if (!item || typeof item !== 'object' || Array.isArray(item)) return { control, status: 'unknown', reason: 'no_evidence' };
    if (typeof verifyEvidence !== 'function' || verifyEvidence(item, control) !== true) return { control, status: 'unknown', reason: 'evidence_not_verified_by_trusted_connector' };
    const checkedAt = Date.parse(item.checkedAt || '');
    if (!Number.isFinite(checkedAt) || checkedAt > now || now - checkedAt > MAX_EVIDENCE_AGE_MS) {
      return { control, status: 'unknown', reason: 'evidence_missing_or_stale' };
    }
    if (item.status === 'pass') return { control, status: 'pass', reason: 'verified' };
    if (item.status === 'fail') return { control, status: 'fail', reason: 'verified_control_failure' };
    return { control, status: 'unknown', reason: 'unsupported_evidence_status' };
  });
  const failed = findings.filter((item) => item.status === 'fail').length;
  const unknown = findings.filter((item) => item.status === 'unknown').length;
  const passed = findings.length - failed - unknown;
  const overall = failed ? 'at_risk' : unknown ? 'incomplete' : 'verified';
  return Object.freeze({ overall, score: Math.round((passed / findings.length) * 100), passed, failed, unknown, findings });
}

module.exports = { CONTROL_IDS, MAX_EVIDENCE_AGE_MS, assessSecurityPosture };
