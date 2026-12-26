'use strict';

const STATES = new Set([
  'detected', 'triaged', 'diagnosing', 'monitoring',
  'awaiting_human', 'escalated', 'resolved', 'closed'
]);
const TRANSITIONS = Object.freeze({
  detected: new Set(['triaged', 'escalated']),
  triaged: new Set(['diagnosing', 'awaiting_human', 'escalated']),
  diagnosing: new Set(['monitoring', 'awaiting_human', 'escalated']),
  monitoring: new Set(['resolved', 'awaiting_human', 'escalated']),
  awaiting_human: new Set(['diagnosing', 'escalated', 'resolved']),
  escalated: new Set(['diagnosing', 'resolved']),
  resolved: new Set(['closed']),
  closed: new Set()
});
const SEVERITIES = new Set(['P0', 'P1', 'P2', 'P3']);
const SOURCES = new Set(['authorized_connector', 'customer_operator', 'approved_gateway']);

function isIsoDate(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value;
}

function normalizeIncident(input) {
  const value = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const requiredStrings = ['tenantId', 'assetId', 'title', 'summary', 'idempotencyKey'];
  for (const key of requiredStrings) {
    if (typeof value[key] !== 'string' || !value[key].trim() || value[key].length > 240) {
      return { error: 'invalid_' + key };
    }
  }
  if (!SEVERITIES.has(value.severity)) return { error: 'invalid_severity' };
  if (!SOURCES.has(value.source)) return { error: 'invalid_source' };
  if (!isIsoDate(value.occurredAt)) return { error: 'invalid_occurred_at' };
  if (value.customerConsent !== true) {
    return { error: 'customer_consent_required' };
  }
  // Manual operator reports are consented but not independently scope-verified.
  // Only trusted connector/gateway provenance may assert verified scope.
  if (value.source !== 'customer_operator' && value.scopeVerified !== true) {
    return { error: 'scope_verification_required' };
  }
  const safetyRisk = value.peopleAtRisk === true || value.environmentAtRisk === true ||
    value.safetyCriticalAsset === true;
  const severity = safetyRisk ? 'P0' : value.severity;
  const status = severity === 'P0' || severity === 'P1' ? 'awaiting_human' : 'detected';
  return {
    value: Object.freeze({
      tenantId: value.tenantId,
      assetId: value.assetId,
      title: value.title.trim(),
      summary: value.summary.trim(),
      idempotencyKey: value.idempotencyKey,
      source: value.source,
      occurredAt: value.occurredAt,
      severity,
      status,
      automation: severity === 'P0' || severity === 'P1' ? 'stop_and_escalate' : 'read_only_diagnostics',
      humanAcknowledgementRequired: severity === 'P0' || severity === 'P1'
    })
  };
}

function transitionIncident(current, nextStatus, evidence = {}) {
  if (!current || !STATES.has(current.status) || !STATES.has(nextStatus)) {
    return { error: 'invalid_incident_state' };
  }
  if (!TRANSITIONS[current.status].has(nextStatus)) return { error: 'invalid_state_transition' };
  const value = evidence && typeof evidence === 'object' && !Array.isArray(evidence) ? evidence : {};
  if (nextStatus === 'resolved') {
    if (value.evidenceReviewed !== true || !isIsoDate(value.verifiedAt) || typeof value.evidenceRef !== 'string' || !value.evidenceRef.trim()) {
      return { error: 'reviewed_resolution_evidence_required' };
    }
    if ((current.severity === 'P0' || current.severity === 'P1') && value.humanConfirmed !== true) {
      return { error: 'human_confirmation_required' };
    }
  }
  if (nextStatus === 'closed' && current.status !== 'resolved') return { error: 'resolution_required' };
  return { value: Object.freeze({
    ...current,
    status: nextStatus,
    ...(nextStatus === 'resolved' ? { verifiedAt: value.verifiedAt, resolutionEvidenceRef: typeof value.evidenceRef === 'string' ? value.evidenceRef.slice(0, 240) : null } : {})
  }) };
}

function buildEscalationBrief(incident, observations = [], attemptedActions = []) {
  if (!incident || !SEVERITIES.has(incident.severity) || typeof incident.tenantId !== 'string' ||
      typeof incident.assetId !== 'string') return { error: 'invalid_incident' };
  const safeObservation = (item) => ({
    at: isIsoDate(item && item.at) ? item.at : null,
    source: SOURCES.has(item && item.source) ? item.source : 'unknown',
    finding: typeof (item && item.finding) === 'string' ? item.finding.slice(0, 500) : 'Unspecified observation'
  });
  const safeAttempt = (item) => ({
    action: typeof (item && item.action) === 'string' ? item.action.slice(0, 120) : 'unspecified',
    outcome: typeof (item && item.outcome) === 'string' ? item.outcome.slice(0, 300) : 'unknown',
    // Caller-supplied execution claims are untrusted. This release has no action executor.
    executed: false,
    executionStatus: 'not_executed_by_this_release'
  });
  return {
    incident: {
      tenantId: incident.tenantId,
      assetId: incident.assetId,
      severity: incident.severity,
      title: typeof incident.title === 'string' ? incident.title.slice(0, 240) : 'Incident',
      status: STATES.has(incident.status) ? incident.status : 'unknown'
    },
    automationStopped: incident.severity === 'P0' || incident.severity === 'P1',
    observations: Array.isArray(observations) ? observations.slice(0, 30).map(safeObservation) : [],
    attemptedActions: Array.isArray(attemptedActions) ? attemptedActions.slice(0, 20).map(safeAttempt) : [],
    requestedHumanAction: 'Review the evidence, follow the customer emergency procedure if applicable, and assign a qualified responder.',
    secretsIncluded: false
  };
}

module.exports = { STATES, normalizeIncident, transitionIncident, buildEscalationBrief };
