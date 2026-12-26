'use strict';

const crypto = require('node:crypto');
const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');
const { getTenantScope } = require('../server/api/lib/tenant-scope');
const { checkTenantAccess } = require('../server/api/lib/tenant-access');
const { getAgentContract } = require('../server/api/core/agent-contracts');
const { encryptText, decryptText, getEncryptionKey } = require('../server/api/core/data-encryption');

function headers(config, token, extra) {
  return Object.assign({
    apikey: config.key,
    Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json'
  }, extra || {});
}

function presentApproval(row) {
  if (!row) return row;
  let payload = null;
  if (typeof row.payload_ciphertext === 'string') {
    payload = decryptText(row.payload_ciphertext);
    const actualHash = crypto.createHash('sha256').update(payload, 'utf8').digest();
    const expectedHash = Buffer.from(String(row.payload_sha256 || ''), 'hex');
    if (expectedHash.length !== actualHash.length || !crypto.timingSafeEqual(actualHash, expectedHash)) {
      throw new Error('approval_payload_integrity_failed');
    }
  }
  return Object.assign({}, row, { payload });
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
      const requestUrl = new URL(req.url || '/', 'https://' + String(req.headers.host || 'localhost'));
      const view = requestUrl.searchParams.get('view');
      const scope = getTenantScope(req);
      if (scope.id) {
        const access = await checkTenantAccess(config, state.session.access_token, state.user.id, scope.id);
        if (!access.ok) return sendJson(res, access.status, { error: access.error });
      }
      if (view === 'audit') {
        const auditResponse = await fetch(config.url + '/rest/v1/ops_pilot_audit_events?select=id,tenant_id,agent_id,event_type,approval_id,action,metadata,created_at&' + scope.filter + '&order=created_at.desc&limit=100', {
          headers: headers(config, state.session.access_token),
          signal: AbortSignal.timeout(10000)
        });
        if (!auditResponse.ok) return sendJson(res, 502, { error: 'audit_store_unavailable' });
        return sendJson(res, 200, { events: await auditResponse.json() });
      }
      if (!getEncryptionKey()) return sendJson(res, 503, { error: 'service_not_configured' });
      const response = await fetch(config.url + '/rest/v1/ops_pilot_approvals?select=id,tenant_id,agent_id,action,payload_sha256,payload_ciphertext,status,expires_at,decided_at,created_at&' + scope.filter + '&order=created_at.desc&limit=50', {
        headers: headers(config, state.session.access_token),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, 502, { error: 'approval_store_unavailable' });
      const rows = await response.json();
      return sendJson(res, 200, { approvals: rows.map(presentApproval) });
    }

    if (!getEncryptionKey()) return sendJson(res, 503, { error: 'service_not_configured' });
    const body = await readJson(req);
    const scope = getTenantScope(req, body);
    if (scope.id) {
      const access = await checkTenantAccess(config, state.session.access_token, state.user.id, scope.id,
        ['owner', 'admin', 'operator']);
      if (!access.ok) return sendJson(res, access.status, { error: access.error });
    }
    if (req.method === 'POST') {
      const contract = getAgentContract(body.agent_id);
      if (!contract || typeof body.action !== 'string' || !contract.requiresApprovalFor.includes(body.action)) {
        return sendJson(res, 400, { error: 'approval_not_required_or_invalid_action' });
      }
      if (typeof body.payload !== 'string' || !body.payload.trim() || body.payload.length > 12000) {
        return sendJson(res, 400, { error: 'invalid_approval_payload' });
      }
      const payloadHash = crypto.createHash('sha256').update(body.payload, 'utf8').digest('hex');
      const payloadCiphertext = encryptText(body.payload);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const response = await fetch(config.url + '/rest/v1/ops_pilot_approvals?select=id,tenant_id,agent_id,action,payload_sha256,payload_ciphertext,status,expires_at,created_at', {
        method: 'POST',
        headers: headers(config, state.session.access_token, { Prefer: 'return=representation' }),
        body: JSON.stringify({
          tenant_id: scope.id,
          agent_id: body.agent_id,
          action: body.action,
          payload_sha256: payloadHash,
          payload_ciphertext: payloadCiphertext,
          expires_at: expiresAt
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, response.status === 401 || response.status === 403 ? 403 : 502, { error: response.status === 401 || response.status === 403 ? 'tenant_scope_not_authorized' : 'approval_create_failed' });
      const rows = await response.json();
      const approval = rows[0];
      if (!approval) return sendJson(res, 502, { error: 'approval_create_failed' });
      return sendJson(res, 201, { approval: presentApproval(approval), externalActionPerformed: false });
    }

    if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id)) return sendJson(res, 400, { error: 'invalid_approval_id' });
    if (!['approved', 'rejected', 'cancelled'].includes(body.decision)) return sendJson(res, 400, { error: 'invalid_approval_decision' });

    const response = await fetch(config.url + '/rest/v1/ops_pilot_approvals?id=eq.' + encodeURIComponent(body.id) + '&' + scope.filter + '&status=eq.pending&expires_at=gt.' + encodeURIComponent(new Date().toISOString()) + '&select=id,tenant_id,agent_id,action,status,expires_at,decided_at', {
      method: 'PATCH',
      headers: headers(config, state.session.access_token, { Prefer: 'return=representation' }),
      body: JSON.stringify({ status: body.decision, decided_at: new Date().toISOString() }),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return sendJson(res, 502, { error: 'approval_decision_failed' });
    const rows = await response.json();
    const approval = rows[0];
    if (!approval) return sendJson(res, 409, { error: 'approval_not_pending_or_expired_or_out_of_scope' });
    return sendJson(res, 200, { approval, externalActionPerformed: false });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 400 ? 'invalid_tenant_id' : error.statusCode === 413 ? 'payload_too_large' : 'approval_request_failed' });
  }
};
