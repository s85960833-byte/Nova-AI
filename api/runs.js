'use strict';

const { methodNotAllowed, sendJson } = require('../server/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/lib/auth');

module.exports = async function runs(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  try {
    const response = await fetch(
      config.url + '/rest/v1/nova_agent_runs?select=id,agent_id,input,output,status,model,prompt_tokens,completion_tokens,created_at&order=created_at.desc&limit=20',
      {
        headers: {
          apikey: config.key,
          Authorization: 'Bearer ' + state.session.access_token
        },
        signal: AbortSignal.timeout(10000)
      }
    );
    if (!response.ok) return sendJson(res, response.status === 401 ? 401 : 502, { error: 'run_history_unavailable' });
    return sendJson(res, 200, { runs: await response.json() });
  } catch {
    return sendJson(res, 502, { error: 'run_history_unavailable' });
  }
};
