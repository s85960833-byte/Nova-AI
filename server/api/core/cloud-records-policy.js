'use strict';

const { sendJson } = require('../lib/http');

// Customer business records belong in the encrypted device vault. Legacy
// cloud-backed handlers are unreachable in deployed runtimes. The opt-in is
// accepted only by isolated automated tests so legacy handler regressions can
// still be exercised without creating a production/preview escape hatch.
function blockCloudBusinessRecords(res, resource) {
  const testOnlyLegacyMode = process.env.NODE_ENV === 'test' &&
    String(process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED || '').trim().toLowerCase() === 'true';
  if (testOnlyLegacyMode) return false;
  sendJson(res, 410, {
    error: 'device_local_storage_required',
    storage: 'device_local',
    resource,
    externalActionsPerformed: false
  });
  return true;
}

module.exports = { blockCloudBusinessRecords };
