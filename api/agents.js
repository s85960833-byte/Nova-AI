'use strict';

const {
  isSameOrigin,
  methodNotAllowed,
  readJson,
  sendJson
} = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');
const { validateAgentInput } = require('../server/api/lib/validation');

function restHeaders(config, token, extra) {
  return Object.assign({
    apikey: config.key,
    Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json'
  }, extra || {});
}

module.exports = async function agents(req, res) {
  if (!['GET', 'POST', 'DELETE'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  if (req.method !== 'GET' && !isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  try {
    if (req.method === 'GET') {
      const response = await fetch(config.url + '/rest/v1/nova_agents?select=id,name,template_id,task,audience,guardrail,is_active,created_at,updated_at&order=created_at.desc&limit=50', {
        headers: restHeaders(config, state.session.access_token),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, response.status === 401 ? 401 : 502, { error: 'agent_store_unavailable' });
      return sendJson(res, 200, { agents: await response.json() });
    }

    if (req.method === 'DELETE') {
      const id = new URL(req.url, 'https://nova.invalid').searchParams.get('id') || '';
      if (!/^[0-9a-f-]{36}$/i.test(id)) return sendJson(res, 400, { error: 'invalid_agent_id' });
      const response = await fetch(config.url + '/rest/v1/nova_agents?id=eq.' + encodeURIComponent(id), {
        method: 'DELETE',
        headers: restHeaders(config, state.session.access_token, { Prefer: 'return=minimal' }),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, response.status === 401 ? 401 : 502, { error: 'agent_delete_failed' });
      return sendJson(res, 200, { deleted: true });
    }

    const body = await readJson(req);
    const validated = validateAgentInput(body);
    if (validated.error) return sendJson(res, 400, { error: validated.error });
    const response = await fetch(config.url + '/rest/v1/nova_agents?select=id,name,template_id,task,audience,guardrail,is_active,created_at,updated_at', {
      method: 'POST',
      headers: restHeaders(config, state.session.access_token, { Prefer: 'return=representation' }),
      body: JSON.stringify(validated.value),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return sendJson(res, response.status === 401 ? 401 : 502, { error: 'agent_save_failed' });
    const rows = await response.json();
    return sendJson(res, 201, { agent: rows[0] || null });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 413 ? 'payload_too_large' : 'agent_store_unavailable' });
  }
};
