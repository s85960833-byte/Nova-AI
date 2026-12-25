'use strict';

const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('./lib/http');
const { getSupabaseConfig, getUserSession } = require('./lib/auth');
const { getTenantScope } = require('./lib/tenant-scope');
const { getAgentContract } = require('./core/agent-contracts');
const { buildSpecialistMessages } = require('./core/specialist-runtime');
const { encryptText, decryptText, getEncryptionKey } = require('./core/data-encryption');

module.exports = async function specialistRun(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config || !process.env.OPENAI_API_KEY || !process.env.OPENAI_MODEL || !getEncryptionKey()) {
    return sendJson(res, 503, { error: 'service_not_configured' });
  }
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  try {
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

    // Verify tenant membership and write-capable role before consuming quota or calling the model.
    if (scope.id) {
      const membership = await fetch(config.url + '/rest/v1/ops_pilot_tenant_memberships?select=tenant_id,role&tenant_id=eq.' + encodeURIComponent(scope.id), {
        headers: {
          apikey: config.key,
          Authorization: 'Bearer ' + state.session.access_token
        },
        signal: AbortSignal.timeout(10000)
      });
      if (!membership.ok) return sendJson(res, membership.status === 401 || membership.status === 403 ? 403 : 503, { error: membership.status === 401 || membership.status === 403 ? 'tenant_scope_not_authorized' : 'tenant_membership_unavailable' });
      const memberships = await membership.json();
      if (!Array.isArray(memberships) || !memberships.some((item) => item.tenant_id === scope.id && ['owner', 'admin', 'operator'].includes(item.role))) {
        return sendJson(res, 403, { error: 'tenant_operator_role_required' });
      }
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

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL,
        messages,
        max_completion_tokens: 1400,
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
        model: String(process.env.OPENAI_MODEL).slice(0, 120),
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
