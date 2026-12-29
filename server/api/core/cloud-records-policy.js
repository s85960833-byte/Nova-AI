'use strict';

const { sendJson } = require('../lib/http');

// Cloud-backed OpsPilot business records are disabled by default. The current
// release stores workspace, incident, approval, audit and run-history content
// in the encrypted device vault. A deployment must explicitly opt into the
// legacy cloud-record mode to expose these retired endpoints.
function blockCloudBusinessRecords(res, resource) {
  if (String(process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED || '').trim().toLowerCase() === 'true') return false;
  sendJson(res, 410, {
    error: 'device_local_storage_required',
    storage: 'device_local',
    resource,
    externalActionsPerformed: false
  });
  return true;
}

module.exports = { blockCloudBusinessRecords };
