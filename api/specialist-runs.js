'use strict';

const { methodNotAllowed, sendJson } = require('./lib/http');
const { getSupabaseConfig, getUserSession } = require('./lib/auth');
const { getTenantScope } = require('./lib/tenant-scope');
const { checkTenantAccess } = require('./lib/tenant-access');
const { decryptText, getEncryptionKey } = require('./core/data-encryption');

module.exports = async function specialistRuns(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const config = getSupabaseConfig();
  if (!config || !getEncryptionKey()) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });
  try {
    const scope = getTenantScope(req);
    if (scope.id) {
      const access = await checkTenantAccess(config, state.session.access_token, state.user.id, scope.id);
      if (!access.ok) return sendJson(res, access.status, { error: access.error });
    }
    const response = await fetch(config.url + '/rest/v1/ops_pilot_specialist_runs?select=id,tenant_id,agent_id,input,output,model,prompt_tokens,completion_tokens,created_at&' + scope.filter + '&order=created_at.desc&limit=30', {
      headers: { apikey: config.key, Authorization: 'Bearer ' + state.session.access_token },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return sendJson(res, 502, { error: 'specialist_history_unavailable' });
    const rows = await response.json();
    const runs = rows.map((run) => Object.assign({}, run, {
      input: decryptText(run.input),
      output: decryptText(run.output)
    }));
    return sendJson(res, 200, { runs });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 400 ? 'invalid_tenant_id' : 'specialist_history_unavailable' });
  }
};
