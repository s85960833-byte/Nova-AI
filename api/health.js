'use strict';

const { sendJson, methodNotAllowed } = require('./lib/http');

module.exports = function health(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const checks = {
    databaseAuthConfigured: Boolean(process.env.NOVA_SUPABASE_URL && process.env.NOVA_SUPABASE_ANON_KEY),
    modelConfigured: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL)
  };
  const readyForAuthenticatedRuns = checks.databaseAuthConfigured && checks.modelConfigured;
  return sendJson(res, readyForAuthenticatedRuns ? 200 : 503, {
    service: 'NOVA Agent Studio API',
    status: readyForAuthenticatedRuns ? 'configured' : 'setup_required',
    readyForAuthenticatedRuns,
    checks,
    capabilities: {
      accountAuthentication: checks.databaseAuthConfigured,
      savedAgents: checks.databaseAuthConfigured,
      modelRuns: readyForAuthenticatedRuns,
      specialistAgents: readyForAuthenticatedRuns,
      approvalRecords: checks.databaseAuthConfigured,
      auditHistory: checks.databaseAuthConfigured,
      externalActions: false,
      humanReviewRequired: true
    }
  });
};
