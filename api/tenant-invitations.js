'use strict';

const { blockCloudBusinessRecords } = require('../server/api/core/cloud-records-policy');

const crypto = require('node:crypto');
const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value);
}

module.exports = async function tenantInvitations(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST']);
  if (blockCloudBusinessRecords(res, 'tenant invitations and membership administration')) return;
  if (req.method === 'POST' && !isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  const headers = {
    apikey: config.key,
    Authorization: 'Bearer ' + state.session.access_token,
    'Content-Type': 'application/json'
  };
  const rpc = async (name, args) => fetch(config.url + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers,
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(10000)
  });

  try {
    if (req.method === 'GET') {
      const url = new URL(req.url || '/', 'https://' + String(req.headers.host || 'localhost'));
      const tenantId = url.searchParams.get('tenant_id');
      if (!validUuid(tenantId)) return sendJson(res, 400, { error: 'invalid_tenant_id' });
      const view = url.searchParams.get('view') || 'invitations';
      if (view === 'members') {
        const response = await rpc('ops_pilot_list_tenant_members', { p_tenant_id: tenantId });
        if (!response.ok) return sendJson(res, response.status === 401 || response.status === 403 ? 403 : 502, { error: 'member_list_unavailable' });
        return sendJson(res, 200, { members: await response.json() });
      }
      if (view === 'audit') {
        const response = await fetch(config.url + '/rest/v1/ops_pilot_tenant_membership_audit?select=id,tenant_id,actor_id,subject_user_id,subject_email,invitation_id,action,previous_role,new_role,created_at&tenant_id=eq.' + encodeURIComponent(tenantId) + '&order=created_at.desc&limit=100', {
          headers,
          signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) return sendJson(res, response.status === 401 || response.status === 403 ? 403 : 502, { error: 'membership_audit_unavailable' });
        return sendJson(res, 200, { events: await response.json() });
      }
      if (view !== 'invitations') return sendJson(res, 400, { error: 'unsupported_tenant_admin_view' });
      const response = await fetch(config.url + '/rest/v1/ops_pilot_tenant_invitations?select=id,tenant_id,email,role,invited_by,created_at,expires_at,accepted_at,accepted_by,revoked_at&tenant_id=eq.' + encodeURIComponent(tenantId) + '&order=created_at.desc&limit=100', {
        headers,
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, response.status === 401 || response.status === 403 ? 403 : 502, { error: 'invitation_list_unavailable' });
      return sendJson(res, 200, { invitations: await response.json() });
    }

    const body = await readJson(req);
    if (body.action === 'create') {
      if (!validUuid(body.tenant_id) || typeof body.email !== 'string' || !EMAIL_RE.test(body.email.trim()) ||
          !['admin', 'manager', 'operator', 'viewer'].includes(body.role)) {
        return sendJson(res, 400, { error: 'invalid_invitation_request' });
      }
      const token = crypto.randomBytes(32).toString('base64url');
      const tokenHash = crypto.createHash('sha256').update(token, 'utf8').digest('hex');
      const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
      const response = await rpc('ops_pilot_create_tenant_invitation', {
        p_tenant_id: body.tenant_id,
        p_email: body.email.trim().toLowerCase(),
        p_role: body.role,
        p_token_hash: tokenHash,
        p_expires_at: expiresAt
      });
      if (!response.ok) return sendJson(res, response.status === 401 || response.status === 403 ? 403 : 409, { error: 'invitation_create_not_permitted_or_conflict' });
      const invitationId = await response.json();
      const invitationOrigin = new URL(req.headers.origin).origin;
      const invitationUrl = invitationOrigin + '/tenant-admin.html#invite=' + token;
      return sendJson(res, 201, {
        invitation: { id: invitationId, email: body.email.trim().toLowerCase(), role: body.role, expires_at: expiresAt },
        invitationToken: token,
        invitationUrl,
        delivery: 'manual_share_required',
        note: 'Share this token only with the invited person. It is shown once and is not stored in plaintext.'
      });
    }

    if (body.action === 'accept') {
      if (typeof body.token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(body.token)) {
        return sendJson(res, 400, { error: 'invalid_invitation_token' });
      }
      const tokenHash = crypto.createHash('sha256').update(body.token, 'utf8').digest('hex');
      const response = await rpc('ops_pilot_accept_tenant_invitation', { p_token_hash: tokenHash });
      if (!response.ok) return sendJson(res, 403, { error: 'invitation_invalid_expired_or_email_mismatch' });
      return sendJson(res, 200, { membership: await response.json() });
    }

    if (body.action === 'revoke') {
      if (!validUuid(body.invitation_id)) return sendJson(res, 400, { error: 'invalid_invitation_id' });
      const response = await rpc('ops_pilot_revoke_tenant_invitation', { p_invitation_id: body.invitation_id });
      if (!response.ok) return sendJson(res, 403, { error: 'invitation_revoke_not_permitted' });
      return sendJson(res, 200, { revoked: await response.json() === true });
    }

    if (body.action === 'change_role') {
      if (!validUuid(body.tenant_id) || !validUuid(body.user_id) ||
          !['admin', 'manager', 'operator', 'viewer'].includes(body.role)) {
        return sendJson(res, 400, { error: 'invalid_role_change' });
      }
      const response = await rpc('ops_pilot_change_tenant_member_role', {
        p_tenant_id: body.tenant_id, p_user_id: body.user_id, p_new_role: body.role
      });
      if (!response.ok) return sendJson(res, 403, { error: 'role_change_not_permitted' });
      return sendJson(res, 200, { changed: await response.json() === true });
    }

    if (body.action === 'remove_member') {
      if (!validUuid(body.tenant_id) || !validUuid(body.user_id)) return sendJson(res, 400, { error: 'invalid_member_removal' });
      const response = await rpc('ops_pilot_remove_tenant_member', {
        p_tenant_id: body.tenant_id, p_user_id: body.user_id
      });
      if (!response.ok) return sendJson(res, 403, { error: 'member_removal_not_permitted' });
      return sendJson(res, 200, { removed: await response.json() === true });
    }

    return sendJson(res, 400, { error: 'unsupported_invitation_action' });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 413 ? 'payload_too_large' : 'tenant_invitation_request_failed' });
  }
};
