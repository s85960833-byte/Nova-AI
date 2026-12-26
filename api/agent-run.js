'use strict';

const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');
const { buildAgentMessages, validateRunInput } = require('../server/api/lib/validation');

module.exports = async function agentRun(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST']);
  if (req.method === 'POST' && !isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config) {
    return sendJson(res, 503, { error: 'service_not_configured' });
  }

  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  try {
    if (req.method === 'GET') {
      const response = await fetch(config.url + '/rest/v1/nova_agent_runs?select=id,agent_id,input,output,status,model,prompt_tokens,completion_tokens,created_at&order=created_at.desc&limit=20', {
        headers: { apikey: config.key, Authorization: 'Bearer ' + state.session.access_token },
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, response.status === 401 ? 401 : 502, { error: 'run_history_unavailable' });
      return sendJson(res, 200, { runs: await response.json() });
    }
    if (!process.env.OPENAI_API_KEY || !process.env.OPENAI_MODEL) return sendJson(res, 503, { error: 'service_not_configured' });
    const body = await readJson(req);
    const validated = validateRunInput(body);
    if (validated.error) return sendJson(res, 400, { error: validated.error });

    const agentResponse = await fetch(
      config.url + '/rest/v1/nova_agents?id=eq.' + encodeURIComponent(validated.value.agent_id) +
      '&select=id,name,template_id,task,audience,guardrail,is_active&limit=1',
      {
        headers: { apikey: config.key, Authorization: 'Bearer ' + state.session.access_token },
        signal: AbortSignal.timeout(10000)
      }
    );
    if (!agentResponse.ok) return sendJson(res, 502, { error: 'agent_lookup_failed' });
    const agents = await agentResponse.json();
    const agent = agents[0];
    if (!agent || !agent.is_active) return sendJson(res, 404, { error: 'agent_not_found' });

    const modelResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + process.env.OPENAI_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL,
        messages: buildAgentMessages(agent, validated.value.input),
        max_completion_tokens: 1200,
        temperature: 0.2,
        stream: false
      }),
      signal: AbortSignal.timeout(45000)
    });
    const modelBody = await modelResponse.json().catch(() => ({}));
    if (!modelResponse.ok) return sendJson(res, 502, { error: 'model_request_failed' });
    const output = modelBody.choices && modelBody.choices[0] &&
      modelBody.choices[0].message && modelBody.choices[0].message.content;
    if (typeof output !== 'string' || !output.trim()) return sendJson(res, 502, { error: 'empty_model_response' });

    const usage = modelBody.usage || {};
    const runRecord = {
      agent_id: agent.id,
      input: validated.value.input,
      output: output.slice(0, 12000),
      status: 'succeeded',
      model: process.env.OPENAI_MODEL.slice(0, 120),
      prompt_tokens: Number.isInteger(usage.prompt_tokens) ? usage.prompt_tokens : null,
      completion_tokens: Number.isInteger(usage.completion_tokens) ? usage.completion_tokens : null
    };
    const saveResponse = await fetch(config.url + '/rest/v1/nova_agent_runs?select=id,status,output,model,prompt_tokens,completion_tokens,created_at', {
      method: 'POST',
      headers: {
        apikey: config.key,
        Authorization: 'Bearer ' + state.session.access_token,
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      },
      body: JSON.stringify(runRecord),
      signal: AbortSignal.timeout(10000)
    });
    if (!saveResponse.ok) return sendJson(res, 502, { error: 'run_history_save_failed' });
    const rows = await saveResponse.json();
    return sendJson(res, 200, { run: rows[0] || null, humanReviewRequired: true, externalActionsPerformed: false });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, { error: error.statusCode === 413 ? 'payload_too_large' : 'agent_run_failed' });
  }
};
