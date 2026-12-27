'use strict';

const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');
const { getTenantScope } = require('../server/api/lib/tenant-scope');
const { checkTenantAccess } = require('../server/api/lib/tenant-access');
const { getAgentContract } = require('../server/api/core/agent-contracts');
const { buildSpecialistMessages } = require('../server/api/core/specialist-runtime');
const { encryptText, decryptText, getEncryptionKey } = require('../server/api/core/data-encryption');
const { getModelProviderConfig } = require('../server/api/core/model-provider');

module.exports = async function specialistRun(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST']);
  if (req.method === 'POST' && !isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config || !getEncryptionKey()) {
    return sendJson(res, 503, { error: 'service_not_configured' });
  }
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  try {
    if (req.method === 'GET') {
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
      return sendJson(res, 200, { runs: rows.map((run) => Object.assign({}, run, { input: decryptText(run.input), output: decryptText(run.output) })) });
    }
    const modelProvider = getModelProviderConfig();
    if (!modelProvider) return sendJson(res, 503, { error: 'model_provider_not_configured' });
    const body = await readJson(req);
    const scope = getTenantScope(req, body);
    const contract = getAgentContract(body.agent_id);
    if (!contract) return sendJson(res, 400, { error: 'invalid_agent_id' });
    if (typeof body.input !== 'string' || body.input.trim().length < 2 || body.input.length > 8000) {
      return sendJson(res, 400, { error: 'invalid_input' });
    }
    const context = body.context && typeof body.context === 'object' && !Array.isArray(body.context) ? body.context : {};
    if (JSON.stringify(context).length > 4000) return sendJson(res, 400, { error: 'context_too_large' });
    const messages = buildSpecialistMessages(body.agent_id, body.input, context);
    if (!messages) return sendJson(res, 400, { error: 'specialist_runtime_unavailable' });

    // Verify tenant is active and caller is an operator before quota/model usage.
    if (scope.id) {
      const access = await checkTenantAccess(config, state.session.access_token, state.user.id, scope.id,
        ['owner', 'admin', 'operator']);
      if (!access.ok) return sendJson(res, access.status, { error: access.error });
    }

    const quotaResponse = await fetch(config.url + '/rest/v1/rpc/ops_pilot_consume_run_quota', {
      method: 'POST',
      headers: {
        apikey: config.key,
        Authorization: 'Bearer ' + state.session.access_token,
        'Content-Type': 'application/json'
      },
      body: '{}',
      signal: AbortSignal.timeout(10000)
    });
    if (!quotaResponse.ok) return sendJson(res, 503, { error: 'usage_limit_unavailable' });
    const quotaAllowed = await quotaResponse.json().catch(() => false);
    if (quotaAllowed !== true) return sendJson(res, 429, { error: 'run_limit_reached' });

    const response = await fetch(modelProvider.endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + modelProvider.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelProvider.model,
        messages,
        max_tokens: 1400,
        temperature: 0.2,
        stream: false
      }),
      signal: AbortSignal.timeout(45000)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return sendJson(res, 502, { error: 'model_request_failed' });
    const output = result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content;
    if (typeof output !== 'string' || !output.trim()) return sendJson(res, 502, { error: 'empty_model_response' });

    const usage = result.usage || {};
    const save = await fetch(config.url + '/rest/v1/ops_pilot_specialist_runs?select=id,tenant_id,agent_id,output,model,prompt_tokens,completion_tokens,created_at', {
      method: 'POST',
      headers: {
        apikey: config.key,
        Authorization: 'Bearer ' + state.session.access_token,
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      },
      body: JSON.stringify({
        tenant_id: scope.id,
        agent_id: body.agent_id,
        input: encryptText(body.input),
        output: encryptText(output.slice(0, 12000)),
        model: String(modelProvider.model).slice(0, 120),
        prompt_tokens: Number.isInteger(usage.prompt_tokens) ? usage.prompt_tokens : null,
        completion_tokens: Number.isInteger(usage.completion_tokens) ? usage.completion_tokens : null
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!save.ok) return sendJson(res, save.status === 401 || save.status === 403 ? 403 : 502, { error: save.status === 401 || save.status === 403 ? 'tenant_scope_not_authorized' : 'specialist_run_save_failed' });
    const rows = await save.json();
    return sendJson(res, 200, {
      run: rows[0] ? Object.assign({}, rows[0], { output: decryptText(rows[0].output) }) : null,
      specialist: { id: contract.id, name: contract.name },
      humanReviewRequired: true,
      externalActionsPerformed: false
    });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 400 ? 'invalid_tenant_id' : error.statusCode === 413 ? 'payload_too_large' : 'specialist_run_failed' });
  }
};
