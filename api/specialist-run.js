'use strict';

const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');
const { getTenantScope } = require('../server/api/lib/tenant-scope');
const { checkTenantAccess } = require('../server/api/lib/tenant-access');
const { getAgentContract } = require('../server/api/core/agent-contracts');
const { buildSpecialistMessages } = require('../server/api/core/specialist-runtime');
const { getModelProviderConfig } = require('../server/api/core/model-provider');

module.exports = async function specialistRun(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST']);
  if (req.method === 'POST' && !isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  if (req.method === 'GET') {
    // Run history is device-local. This endpoint deliberately never reads the legacy cloud history table.
    return sendJson(res, 200, { runs: [], storage: 'device_local' });
  }

  try {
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

    // Authorization and quota metadata remain server-side; customer prompt/result content does not.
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
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    });
    if (!quotaResponse.ok) return sendJson(res, 503, { error: 'usage_limit_unavailable' });
    const quotaAllowed = await quotaResponse.json().catch(() => false);
    if (quotaAllowed !== true) return sendJson(res, 429, { error: 'run_limit_reached' });

    const response = await fetch(modelProvider.endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + modelProvider.apiKey, 'Content-Type': 'application/json' },
      redirect: 'error',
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
    return sendJson(res, 200, {
      run: {
        id: null,
        tenant_id: scope.id || null,
        agent_id: contract.id,
        input: body.input,
        output: output.slice(0, 12000),
        model: String(modelProvider.model).slice(0, 120),
        prompt_tokens: Number.isInteger(usage.prompt_tokens) ? usage.prompt_tokens : null,
        completion_tokens: Number.isInteger(usage.completion_tokens) ? usage.completion_tokens : null,
        created_at: new Date().toISOString()
      },
      specialist: { id: contract.id, name: contract.name },
      storage: 'device_local',
      humanReviewRequired: true,
      externalActionsPerformed: false
    });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 400 ? 'invalid_tenant_id' : error.statusCode === 413 ? 'payload_too_large' : 'specialist_run_failed' });
  }
};
