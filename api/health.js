'use strict';

const { sendJson, methodNotAllowed } = require('../server/api/lib/http');
const { getEncryptionKey } = require('../server/api/core/data-encryption');
const { getModelProviderConfig } = require('../server/api/core/model-provider');

module.exports = function health(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const checks = {
    databaseAuthConfigured: Boolean(process.env.NOVA_SUPABASE_URL && process.env.NOVA_SUPABASE_ANON_KEY),
    modelConfigured: Boolean(getModelProviderConfig()),
    specialistDataEncryptionConfigured: Boolean(getEncryptionKey())
  };
  const readyForAccountFeatures = checks.databaseAuthConfigured;
  const readyForAuthenticatedRuns = readyForAccountFeatures && checks.modelConfigured && checks.specialistDataEncryptionConfigured;
  const readyForSpecialistRuns = readyForAuthenticatedRuns && checks.specialistDataEncryptionConfigured;
  const readyForEncryptedWorkspace = readyForAccountFeatures && checks.specialistDataEncryptionConfigured;
  const status = !readyForAccountFeatures
    ? 'setup_required'
    : readyForSpecialistRuns
      ? 'configured'
      : 'degraded_model_configuration_pending';
  return sendJson(res, readyForAccountFeatures ? 200 : 503, {
    service: 'NOVA Agent Studio API',
    status,
    readyForAccountFeatures,
    readyForEncryptedWorkspace,
    readyForAuthenticatedRuns,
    readyForSpecialistRuns,
    checks,
    capabilities: {
      accountAuthentication: checks.databaseAuthConfigured,
      savedAgents: checks.databaseAuthConfigured,
      encryptedWorkspace: readyForEncryptedWorkspace,
      modelRuns: readyForAuthenticatedRuns,
      specialistAgents: readyForSpecialistRuns,
      approvalRecords: readyForEncryptedWorkspace,
      auditHistory: checks.databaseAuthConfigured,
      externalActions: false,
      humanReviewRequired: true
    }
  });
};
