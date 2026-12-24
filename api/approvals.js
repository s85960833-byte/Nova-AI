'use strict';

const crypto = require('node:crypto');
const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('./lib/http');
const { getSupabaseConfig, getUserSession } = require('./lib/auth');
const { getAgentContract } = require('./core/agent-contracts');
const { buildAuditEvent } = require('./core/audit');

function headers(config, token, extra) {
  return Object.assign({
    apikey: config.key,
    Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json'
  }, extra || {});
}

async function writeAudit(config, token, event) {
  const response = await fetch(config.url + '/rest/v1/ops_pilot_audit_events', {
    method: 'POST',
    headers: headers(config, token, { Prefer: 'return=minimal' }),
    body: JSON.stringify(event),
    signal: AbortSignal.timeout(10000)
  });
  return response.ok;
}

module.exports = async function approvals(req, res) {
  if (!['GET', 'POST', 'PATCH'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
  if (req.method !== 'GET' && !isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  try {
    if (req.method === 'GET') {
      const response = await fetch(config.url + '/rest/v1/ops_pilot_approvals?select=id,agent_id,action,payload_sha256,status,expires_at,decided_at,created_at&order=created_at.desc&limit=50', {
        headers: headers(config, state.session.access_token),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, 502, { error: 'approval_store_unavailable' });
      return sendJson(res, 200, { approvals: await response.json() });
    }

    const body = await readJson(req);
    if (req.method === 'POST') {
      const contract = getAgentContract(body.agent_id);
      if (!contract || typeof body.action !== 'string' || !contract.requiresApprovalFor.includes(body.action)) {
        return sendJson(res, 400, { error: 'approval_not_required_or_invalid_action' });
      }
      if (typeof body.payload !== 'string' || !body.payload.trim() || body.payload.length > 12000) {
        return sendJson(res, 400, { error: 'invalid_approval_payload' });
      }
      const payloadHash = crypto.createHash('sha256').update(body.payload, 'utf8').digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const response = await fetch(config.url + '/rest/v1/ops_pilot_approvals?select=id,agent_id,action,payload_sha256,status,expires_at,created_at', {
        method: 'POST',
        headers: headers(config, state.session.access_token, { Prefer: 'return=representation' }),
        body: JSON.stringify({ agent_id: body.agent_id, action: body.action, payload_sha256: payloadHash, expires_at: expiresAt }),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, 502, { error: 'approval_create_failed' });
      const rows = await response.json();
      const approval = rows[0];
      if (!approval) return sendJson(res, 502, { error: 'approval_create_failed' });
      const event = buildAuditEvent({ agentId: body.agent_id, eventType: 'approval.requested', approvalId: approval.id, action: body.action });
      if (event.error || !(await writeAudit(config, state.session.access_token, event.value))) {
        return sendJson(res, 502, { error: 'approval_audit_write_failed', approvalRecorded: true });
      }
      return sendJson(res, 201, { approval, externalActionPerformed: false });
    }

    if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id)) return sendJson(res, 400, { error: 'invalid_approval_id' });
    if (!['approved', 'rejected', 'cancelled'].includes(body.decision)) return sendJson(res, 400, { error: 'invalid_approval_decision' });

    const response = await fetch(config.url + '/rest/v1/ops_pilot_approvals?id=eq.' + encodeURIComponent(body.id) + '&status=eq.pending&expires_at=gt.' + encodeURIComponent(new Date().toISOString()) + '&select=id,agent_id,action,status,expires_at,decided_at', {
      method: 'PATCH',
      headers: headers(config, state.session.access_token, { Prefer: 'return=representation' }),
      body: JSON.stringify({ status: body.decision, decided_at: new Date().toISOString() }),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return sendJson(res, 502, { error: 'approval_decision_failed' });
    const rows = await response.json();
    const approval = rows[0];
    if (!approval) return sendJson(res, 409, { error: 'approval_not_pending_or_expired' });
    const eventType = 'approval.' + body.decision;
    const event = buildAuditEvent({ agentId: approval.agent_id, eventType, approvalId: approval.id, action: approval.action });
    if (event.error || !(await writeAudit(config, state.session.access_token, event.value))) {
      return sendJson(res, 502, { error: 'approval_audit_write_failed', approvalRecorded: true });
    }
    return sendJson(res, 200, { approval, externalActionPerformed: false });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 413 ? 'payload_too_large' : 'approval_request_failed' });
  }
};
