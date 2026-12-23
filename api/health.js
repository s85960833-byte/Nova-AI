'use strict';

const { sendJson, methodNotAllowed } = require('../server/lib/http');

module.exports = async function health(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  const url = String(process.env.NOVA_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.NOVA_SUPABASE_ANON_KEY || '';
  const checks = {
    databaseAuthConfigured: Boolean(url && key),
    schemaReady: false,
    modelConfigured: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL)
  };

  if (checks.databaseAuthConfigured) {
    try {
      const response = await fetch(url + '/rest/v1/rpc/nova_agent_studio_health', {
        method: 'POST',
        headers: {
          apikey: key,
          Authorization: 'Bearer ' + key,
          'Content-Type': 'application/json'
        },
        body: '{}',
        signal: AbortSignal.timeout(8000)
      });
      if (response.ok) checks.schemaReady = (await response.json()) === true;
    } catch {
      checks.schemaReady = false;
    }
  }

  const readyForAuthenticatedRuns =
    checks.databaseAuthConfigured && checks.schemaReady && checks.modelConfigured;
  return sendJson(res, 200, {
    service: 'NOVA Agent Studio API',
    status: readyForAuthenticatedRuns ? 'configured' : 'setup_required',
    readyForAuthenticatedRuns,
    checks,
    capabilities: {
      accountAuthentication: checks.databaseAuthConfigured && checks.schemaReady,
      savedAgents: checks.databaseAuthConfigured && checks.schemaReady,
      modelRuns: readyForAuthenticatedRuns,
      dailyRunLimit: 10,
      externalActions: false,
      humanReviewRequired: true
    }
  });
};
