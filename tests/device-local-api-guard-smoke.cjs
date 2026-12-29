'use strict';

const assert = require('node:assert/strict');
const handlers = [
  ['company workspaces', require('../api/tenants')],
  ['tenant invitations', require('../api/tenant-invitations')],
  ['approvals', require('../api/approvals')],
  ['incidents', require('../api/ops-incidents')]
];

function response() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(value) { this.body = String(value || ''); }
  };
}

async function main() {
  const original = process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED;
  delete process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED;
  try {
    for (const [name, handler] of handlers) {
      for (const method of ['GET', 'POST']) {
        const res = response();
        await handler({ method, url: '/', headers: {} }, res);
        assert.equal(res.statusCode, 410, name + ' must fail closed in device-local mode');
        const payload = JSON.parse(res.body);
        assert.equal(payload.error, 'device_local_storage_required');
        assert.equal(payload.storage, 'device_local');
      }
    }

    process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED = 'true';
    const { blockCloudBusinessRecords } = require('../server/api/core/cloud-records-policy');
    const res = response();
    assert.equal(blockCloudBusinessRecords(res, 'test'), false,
      'legacy cloud persistence may only be activated by an explicit deployment opt-in');

    process.stdout.write('PASS legacy OpsPilot tenant/invitation/approval/incident routes fail closed unless cloud persistence is explicitly enabled.\n');
  } finally {
    if (original === undefined) delete process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED;
    else process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED = original;
  }
}

main().catch(error => {
  process.stderr.write(String(error && error.stack || error) + '\n');
  process.exitCode = 1;
});
