'use strict';

const { sendJson, methodNotAllowed } = require('../server/api/lib/http');
const { getEncryptionKey } = require('../server/api/core/data-encryption');

module.exports = function health(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const checks = {
    databaseAuthConfigured: Boolean(process.env.NOVA_SUPABASE_URL && process.env.NOVA_SUPABASE_ANON_KEY),
    modelConfigured: Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL),
    specialistDataEncryptionConfigured: Boolean(getEncryptionKey())
  };
  const readyForAuthenticatedRuns = checks.databaseAuthConfigured && checks.modelConfigured;
  const readyForSpecialistRuns = readyForAuthenticatedRuns && checks.specialistDataEncryptionConfigured;
  return sendJson(res, readyForAuthenticatedRuns ? 200 : 503, {
    service: 'NOVA Agent Studio API',
    status: readyForAuthenticatedRuns ? 'configured' : 'setup_required',
    readyForAuthenticatedRuns,
    readyForSpecialistRuns,
    checks,
    capabilities: {
      accountAuthentication: checks.databaseAuthConfigured,
      savedAgents: checks.databaseAuthConfigured,
      modelRuns: readyForAuthenticatedRuns,
      specialistAgents: readyForSpecialistRuns,
      approvalRecords: checks.databaseAuthConfigured && checks.specialistDataEncryptionConfigured,
      auditHistory: checks.databaseAuthConfigured,
      externalActions: false,
      humanReviewRequired: true
    }
  });
};
