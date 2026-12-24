'use strict';

const ALLOWED_EVENT_TYPES = new Set([
  'approval.requested',
  'approval.approved',
  'approval.rejected',
  'approval.cancelled'
]);

function buildAuditEvent({ agentId, eventType, approvalId, action }) {
  if (!['opspilot', 'marketing', 'revops'].includes(agentId)) return { error: 'invalid_agent_id' };
  if (!ALLOWED_EVENT_TYPES.has(eventType)) return { error: 'invalid_event_type' };
  if (typeof approvalId !== 'string' || !/^[0-9a-f-]{36}$/i.test(approvalId)) return { error: 'invalid_approval_id' };
  if (typeof action !== 'string' || !/^[a-z][a-z0-9_]{1,63}$/.test(action)) return { error: 'invalid_action' };
  return { value: Object.freeze({
    agent_id: agentId,
    event_type: eventType,
    approval_id: approvalId,
    action,
    metadata: {}
  }) };
}

module.exports = { ALLOWED_EVENT_TYPES, buildAuditEvent };
