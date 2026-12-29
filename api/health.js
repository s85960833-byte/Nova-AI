'use strict';

const { sendJson, methodNotAllowed } = require('../server/api/lib/http');
const { getModelProviderConfig } = require('../server/api/core/model-provider');

module.exports = function health(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const checks = {
    databaseAuthConfigured: Boolean(process.env.NOVA_SUPABASE_URL && process.env.NOVA_SUPABASE_ANON_KEY),
    modelConfigured: Boolean(getModelProviderConfig())
  };

  const readyForAccountFeatures = checks.databaseAuthConfigured;
  // OpsPilot workspace records are encrypted in the browser/device vault.
  // This API cannot inspect a user's local IndexedDB or vault unlock state.
  // Do not gate device-local storage on the legacy server-side token-encryption
  // key: it is only used by disabled cloud OAuth routes.
  const readyForDeviceLocalWorkspace = readyForAccountFeatures;
  const readyForAuthenticatedRuns = readyForAccountFeatures && checks.modelConfigured;
  const readyForSpecialistRuns = readyForAuthenticatedRuns;
  const status = !readyForAccountFeatures
    ? 'setup_required'
    : readyForSpecialistRuns
      ? 'configured'
      : 'degraded_model_configuration_pending';

  return sendJson(res, readyForAccountFeatures ? 200 : 503, {
    service: 'NOVA Agent Studio API',
    status,
    readyForAccountFeatures,
    readyForDeviceLocalWorkspace,
    // Backward-compatible alias: this means the account service can host the
    // device-local workspace flow; the browser still must unlock its vault.
    readyForEncryptedWorkspace: readyForDeviceLocalWorkspace,
    readyForAuthenticatedRuns,
    readyForSpecialistRuns,
    workspaceStorageMode: 'encrypted_device_local',
    workspaceEncryption: 'browser_passphrase_managed',
    serverPersistsWorkspaceContent: false,
    checks,
    capabilities: {
      accountAuthentication: checks.databaseAuthConfigured,
      savedAgents: checks.databaseAuthConfigured,
      encryptedWorkspace: readyForDeviceLocalWorkspace,
      modelRuns: readyForAuthenticatedRuns,
      specialistAgents: readyForSpecialistRuns,
      approvalRecords: readyForDeviceLocalWorkspace,
      auditHistory: checks.databaseAuthConfigured,
      externalActions: false,
      humanReviewRequired: true
    }
  });
};
