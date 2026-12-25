'use strict';

const { methodNotAllowed, sendJson } = require('./lib/http');
const { getSupabaseConfig, getUserSession } = require('./lib/auth');
const { getTenantScope } = require('./lib/tenant-scope');
const { checkTenantAccess } = require('./lib/tenant-access');

module.exports = async function opsIncidentEvents(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });
  try {
    const scope = getTenantScope(req);
    if (!scope.id) return sendJson(res, 400, { error: 'tenant_id_required' });
    const access = await checkTenantAccess(config, state.session.access_token, state.user.id, scope.id);
    if (!access.ok) return sendJson(res, access.status, { error: access.error });

    const response = await fetch(config.url + '/rest/v1/ops_pilot_incident_events?select=id,tenant_id,incident_id,actor_id,event_type,metadata,created_at&' +
      scope.filter + '&order=created_at.desc&limit=100', {
      headers: { apikey: config.key, Authorization: 'Bearer ' + state.session.access_token },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return sendJson(res, response.status === 401 || response.status === 403 ? 403 : 502, { error: 'incident_audit_unavailable' });
    return sendJson(res, 200, { events: await response.json() });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 400 ? 'invalid_tenant_id' : 'incident_audit_unavailable' });
  }
};
