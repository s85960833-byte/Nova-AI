'use strict';

const { methodNotAllowed, sendJson } = require('./lib/http');
const { getSupabaseConfig, getUserSession } = require('./lib/auth');

module.exports = async function auditEvents(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  try {
    const response = await fetch(config.url + '/rest/v1/ops_pilot_audit_events?select=id,agent_id,event_type,approval_id,action,metadata,created_at&order=created_at.desc&limit=100', {
      headers: { apikey: config.key, Authorization: 'Bearer ' + state.session.access_token },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return sendJson(res, 502, { error: 'audit_store_unavailable' });
    return sendJson(res, 200, { events: await response.json() });
  } catch {
    return sendJson(res, 502, { error: 'audit_store_unavailable' });
  }
};
