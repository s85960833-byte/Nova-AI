'use strict';

const { sendJson } = require('../lib/http');

// Customer business records belong in the encrypted device vault. Legacy
// cloud-backed business-record endpoints stay retired in every environment;
// no environment variable may silently restore remote persistence.
function blockCloudBusinessRecords(res, resource) {
  sendJson(res, 410, {
    error: 'device_local_storage_required',
    storage: 'device_local',
    resource,
    externalActionsPerformed: false
  });
  return true;
}

module.exports = { blockCloudBusinessRecords };
