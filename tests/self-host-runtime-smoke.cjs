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

  process.env.NOVA_SUPABASE_URL = 'https://customer-test.supabase.co';
  process.env.NOVA_SUPABASE_ANON_KEY = 'customer-publishable-test-key';
  process.env.OPS_PILOT_DATA_ENCRYPTION_KEY = 'A'.repeat(43);
  process.env.GEMINI_API_KEY = 'test-key-not-used-by-this-test';
  process.env.GEMINI_MODEL = 'gemini-helium';

  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;

  try {
    let response = await fetch(base + '/');
    assert.equal(response.status, 200, 'root must serve the OpsPilot public showcase');
    assert.ok((response.headers.get('content-type') || '').includes('text/html'));
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.match(response.headers.get('content-security-policy') || '', /object-src 'none'/);
    assert.match(await response.text(), /CUSTOM AI AGENT DEVELOPMENT/);

    for (const route of ['/index.html','/builder.html','/studio.html','/ops-pilot-workspace.html','/ops-pilot-demo.html','/ops-pilot-factory-demo.html','/tenant-admin.html']) {
      response = await fetch(base + route, {redirect:'manual'});
      assert.equal(response.status, 302, route + ' must redirect to the showcase');
      assert.equal(response.headers.get('location'), '/ops-pilot.html');
    }

    for (const asset of ['/device-vault.js', '/device-local-workspace.js']) {
      response = await fetch(base + asset);
      assert.equal(response.status, 404, asset + ' must not be publicly served from the showcase deployment');
    }

    response = await fetch(base + '/api/health');
    assert.equal(response.status, 200);
    const health = await response.json();
    assert.equal(health.status, 'configured');
    assert.equal(health.capabilities.externalActions, false);

    for (const route of ['/api/auth','/api/specialist-run','/api/agents','/api/agent-run','/api/tenants','/api/tenant-invitations','/api/approvals','/api/gmail-messages','/api/google-oauth','/api/runs']) {
      response = await fetch(base + route);
      assert.equal(response.status, 410, route + ' must be disabled on the public showcase deployment');
      assert.equal((await response.json()).error, 'custom_agent_delivery_only');
    }

    response = await fetch(base + '/docs/OPSPILOT_PREVIEW_OPERATOR_MANUAL.md');
    assert.equal(response.status, 404, 'private repository documents must not be web-served');

    response = await fetch(base + '/.env');
    assert.equal(response.status, 404, 'environment files must never be web-served');

    response = await fetch(base + '/api/health', {method:'POST'});
    assert.equal(response.status, 405, 'health check must be read-only');

    response = await fetch(base + '/api/not-a-real-route');
    assert.equal(response.status, 410, 'all non-public API routes must fail closed');

    process.stdout.write('PASS OpsPilot showcase runtime: root routing, legacy page redirects, public API allowlist, health endpoint, security headers and private-file denial.\\n');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    for (const name of envNames) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}

main().catch((error) => {
  process.stderr.write(String(error && error.stack || error) + '\\n');
  process.exitCode = 1;
});
