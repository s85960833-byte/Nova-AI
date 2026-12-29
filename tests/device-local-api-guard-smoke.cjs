'use strict';

const assert = require('node:assert/strict');
const handlers = [
  ['company workspaces', require('../api/tenants')],
  ['tenant invitations', require('../api/tenant-invitations')],
  ['approvals', require('../api/approvals')],
  ['incidents', require('../api/ops-incidents')],
  ['Google OAuth token connection', require('../api/google-oauth')],
  ['Google Gmail message connection', require('../api/gmail-messages')]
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
  const originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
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
    assert.equal(blockCloudBusinessRecords(res, 'test'), true,
      'legacy cloud persistence must remain disabled in deployed runtimes even when the retired opt-in is set');
    assert.equal(res.statusCode, 410);
    assert.equal(JSON.parse(res.body).error, 'device_local_storage_required');

    process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED = original === 'true' ? 'true' : '';
    const nylas = response();
    await require('../api/gmail-messages')({ method:'GET', url:'/?provider=nylas', headers:{} }, nylas);
    assert.equal(nylas.statusCode, 503, 'Nylas Sandbox read preview remains an optional external provider path, not a cloud-stored Google token route');
    process.stdout.write('PASS legacy workspace, invitation, approval, incident and Google-token APIs fail closed; Nylas remains an external read-only preview.\\n');
  } finally {
    if (original === undefined) delete process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED;
    else process.env.OPS_PILOT_CLOUD_RECORDS_ENABLED = original;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
}

main().catch(error => {
  process.stderr.write(String(error && error.stack || error) + '\n');
  process.exitCode = 1;
});
