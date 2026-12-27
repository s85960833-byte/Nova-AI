'use strict';

const SEVERITIES = new Set(['P0', 'P1', 'P2', 'P3']);
const ASSET_TYPES = new Set(['safety_critical', 'ot_control', 'business_critical', 'standard_it']);
const SAFE_DIAGNOSTICS = new Set(['collect_read_only_diagnostics', 'read_health_snapshot', 'create_internal_incident_draft']);
const WRITE_ACTIONS = new Set(['restart_service', 'change_configuration', 'reset_machine', 'write_plc', 'move_robot', 'disable_alarm', 'bypass_interlock']);

function evaluateIncidentAction(input) {
  const value = input && typeof input === 'object' ? input : {};
  const severity = SEVERITIES.has(value.severity) ? value.severity : null;
  const assetType = ASSET_TYPES.has(value.assetType) ? value.assetType : null;
  const action = typeof value.action === 'string' ? value.action : '';
  if (!severity || !assetType || !action) return Object.freeze({ decision: 'deny', reason: 'invalid_or_unknown_context' });
  if (severity === 'P0' || severity === 'P1') return Object.freeze({ decision: 'deny', reason: 'human_response_required' });
  if (assetType === 'safety_critical' || assetType === 'ot_control') {
    return Object.freeze({ decision: 'deny', reason: 'machine_control_not_available' });
  }
  if (WRITE_ACTIONS.has(action)) return Object.freeze({ decision: 'deny', reason: 'write_actions_not_implemented' });
  if (!SAFE_DIAGNOSTICS.has(action)) return Object.freeze({ decision: 'deny', reason: 'action_not_allowlisted' });
  if (value.customerConsent !== true || value.scopeGranted !== true) {
    return Object.freeze({ decision: 'deny', reason: 'explicit_customer_consent_and_scope_required' });
  }
  // This release is analysis-only. Even a valid approval never activates an executor.
  return Object.freeze({ decision: 'recommend_only', reason: 'execution_adapter_not_implemented' });
}

function classifyIncident(input) {
  const value = input && typeof input === 'object' ? input : {};
  const severity = SEVERITIES.has(value.severity) ? value.severity : 'UNKNOWN';
  const assetType = ASSET_TYPES.has(value.assetType) ? value.assetType : 'UNKNOWN';
  const safetySignal = value.peopleAtRisk === true || value.environmentAtRisk === true;
  if (safetySignal || severity === 'P0') return Object.freeze({ severity: 'P0', automation: 'stop_and_escalate' });
  if (severity === 'P1' || assetType === 'safety_critical' || assetType === 'ot_control' || severity === 'UNKNOWN' || assetType === 'UNKNOWN') {
    return Object.freeze({ severity: severity === 'UNKNOWN' ? 'P1' : severity, automation: 'human_review_only' });
  }
  if (severity === 'P2') return Object.freeze({ severity: 'P2', automation: 'diagnostics_only' });
  return Object.freeze({ severity: 'P3', automation: 'read_only' });
}

module.exports = { classifyIncident, evaluateIncidentAction };
