'use strict';

const { blockCloudBusinessRecords } = require('../server/api/core/cloud-records-policy');

const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');

module.exports = async function tenants(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST']);
  if (blockCloudBusinessRecords(res, 'company workspaces and memberships')) return;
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

  try {
    if (req.method === 'GET') {
      const [tenantResponse, membershipResponse] = await Promise.all([
        fetch(config.url + '/rest/v1/ops_pilot_tenants?select=id,name,status,created_at&order=created_at.desc&limit=100', {
          headers, signal: AbortSignal.timeout(10000)
        }),
        fetch(config.url + '/rest/v1/ops_pilot_tenant_memberships?select=tenant_id,role&user_id=eq.' + encodeURIComponent(state.user.id), {
          headers, signal: AbortSignal.timeout(10000)
        })
      ]);
      if (!tenantResponse.ok || !membershipResponse.ok) return sendJson(res, 502, { error: 'tenant_list_unavailable' });
      const [tenants, memberships] = await Promise.all([tenantResponse.json(), membershipResponse.json()]);
      const roleByTenant = new Map(memberships.map((membership) => [membership.tenant_id, membership.role]));
      return sendJson(res, 200, {
        tenants: tenants.map((tenant) => Object.assign({}, tenant, { role: roleByTenant.get(tenant.id) || 'member' }))
      });
    }

    const body = await readJson(req);
    if (!body || typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 120) {
      return sendJson(res, 400, { error: 'invalid_tenant_name' });
    }
    const response = await fetch(config.url + '/rest/v1/rpc/ops_pilot_create_tenant', {
      method: 'POST',
      headers,
      body: JSON.stringify({ p_name: body.name.trim() }),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return sendJson(res, response.status === 401 || response.status === 403 ? 403 : 502, {
      error: response.status === 401 || response.status === 403 ? 'tenant_creation_not_authorized' : 'tenant_create_failed'
    });
    const tenantId = await response.json();
    if (typeof tenantId !== 'string' || !/^[0-9a-f-]{36}$/i.test(tenantId)) {
      return sendJson(res, 502, { error: 'tenant_create_failed' });
    }
    return sendJson(res, 201, { tenant: { id: tenantId, name: body.name.trim(), role: 'owner' } });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 413 ? 'payload_too_large' : 'tenant_request_failed' });
  }
};
