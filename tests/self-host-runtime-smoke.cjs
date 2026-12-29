'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('../server/self-host');

const envNames = [
  'NOVA_SUPABASE_URL',
  'NOVA_SUPABASE_ANON_KEY',
  'OPS_PILOT_DATA_ENCRYPTION_KEY',
  'GEMINI_API_KEY',
  'GEMINI_MODEL'
];
const previous = Object.fromEntries(envNames.map((name) => [name, process.env[name]]));

async function main() {
  const compose = fs.readFileSync(path.join(__dirname, '..', 'docker-compose.yml'), 'utf8');
  assert.ok(compose.includes('127.0.0.1:${PORT:-3000}:3000'), 'self-host HTTP port must bind to loopback only');
  assert.ok(!compose.includes('\" ${PORT:-3000}:3000\"'), 'raw HTTP port must not bind to all host interfaces');
  process.env.NOVA_SUPABASE_URL = 'https://customer-test.supabase.co';
  process.env.NOVA_SUPABASE_ANON_KEY = 'customer-publishable-test-key';
  process.env.OPS_PILOT_DATA_ENCRYPTION_KEY = 'A'.repeat(43);
  process.env.GEMINI_API_KEY = 'test-key-not-used-by-this-test';
  process.env.GEMINI_MODEL = 'gemini-helium';

  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const base = 'http://127.0.0.1:' + address.port;

  try {
    let response = await fetch(base + '/');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.match(response.headers.get('content-security-policy'), /object-src 'none'/);

    for (const asset of ['/device-vault.js', '/device-local-workspace.js']) {
      response = await fetch(base + asset);
      assert.equal(response.status, 200, asset + ' must be included in the self-host runtime allowlist');
      assert.ok(String(response.headers.get('content-type') || '').includes('application/javascript'),
        asset + ' must be served with a JavaScript MIME type because nosniff is enabled');
      assert.ok((await response.text()).length > 100, asset + ' must return its runtime source');
    }

    response = await fetch(base + '/api/health');
    assert.equal(response.status, 200);
    const health = await response.json();
    assert.equal(health.status, 'configured');
    assert.equal(health.capabilities.externalActions, false);

    response = await fetch(base + '/api/auth');
    assert.equal(response.status, 401);
    assert.equal((await response.json()).authenticated, false);

    response = await fetch(base + '/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://attacker.example' },
      body: JSON.stringify({ action: 'logout' })
    });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error, 'same_origin_required');

    for (const alias of ['/api/audit-events', '/api/ops-incident-events']) {
      response = await fetch(base + alias);
      assert.equal(response.status, 410, alias + ' must fail closed to device-local business records');
      assert.equal((await response.json()).error, 'device_local_storage_required');
    }
    for (const alias of ['/api/specialist-runs', '/api/runs']) {
      response = await fetch(base + alias);
      assert.equal(response.status, 401, alias + ' must reach its authenticated inference/run handler');
    }

    response = await fetch(base + '/api/google-oauth-callback');
    assert.equal(response.status, 410);
    assert.equal((await response.json()).error, 'device_local_storage_required',
      'legacy Google OAuth callback must fail closed in device-local mode');

    response = await fetch(base + '/docs/OPSPILOT_PREVIEW_OPERATOR_MANUAL.md');
    assert.equal(response.status, 404, 'private repository documents must not be served by the web runtime');

    response = await fetch(base + '/.env');
    assert.equal(response.status, 404, 'environment files must never be web-served');

    response = await fetch(base + '/api/not-a-real-route');
    assert.equal(response.status, 404);

    response = await fetch(base + '/api/health', { method: 'PUT' });
    assert.equal(response.status, 405);

    process.stdout.write('PASS customer-owned Node runtime: static routing, security headers, configured health, auth fail-closed, same-origin guard, API rewrite, private-file denial, unknown route and method handling.\n');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    for (const name of envNames) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}

main().catch((error) => {
  process.stderr.write(String(error && error.stack || error) + '\n');
  process.exitCode = 1;
});
