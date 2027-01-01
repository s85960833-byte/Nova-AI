'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('../server/self-host');

async function main() {
  const compose = fs.readFileSync(path.join(__dirname, '..', 'docker-compose.yml'), 'utf8');
  assert.ok(compose.includes('127.0.0.1:${PORT:-3000}:3000'), 'self-host HTTP port must bind to loopback only');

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

    response = await fetch(base + '/terms.html');
    assert.equal(response.status, 200, 'public terms must be reachable from the showcase');
    assert.match(await response.text(), /Terms of use/);

    for (const route of ['/index.html','/builder.html','/studio.html','/ops-pilot-workspace.html','/ops-pilot-demo.html','/tenant-admin.html']) {
      response = await fetch(base + route, {redirect:'manual'});
      assert.equal(response.status, 302, route + ' must redirect to the showcase');
      assert.equal(response.headers.get('location'), '/ops-pilot.html');
    }

    response = await fetch(base + '/ops-pilot-factory-demo.html');
    assert.equal(response.status, 200, 'the synthetic factory demo must be explicitly served');
    assert.ok((response.headers.get('content-type') || '').includes('text/html'));
    const demoHtml = await response.text();
    assert.match(demoHtml, /CONTROLLED PRODUCT DEMONSTRATION/);
    assert.match(demoHtml, /SIMULATION ONLY/);
    assert.equal(demoHtml.includes('_vercel/insights'), false);
    assert.equal(demoHtml.includes('ops-pilot-workspace.html'), false);
    assert.equal(demoHtml.includes('script src="/ops-pilot-demo-agent.js"'), true);
    response = await fetch(base + '/ops-pilot-demo-agent.js');
    assert.equal(response.status, 200, 'the demo agent source must be served as a same-origin static asset');
    assert.ok((response.headers.get('content-type') || '').includes('javascript'));
    const demoAgentSource = await response.text();
    assert.match(demoAgentSource, /function prepareEscalation/);
    assert.match(demoAgentSource, /externalActionsPerformed:false/);
    assert.equal(demoAgentSource.includes('fetch('), false, 'demo agent source must not make network calls');

    for (const asset of ['/device-vault.js', '/device-local-workspace.js']) {
      response = await fetch(base + asset);
      assert.equal(response.status, 404, asset + ' must not be publicly served from the showcase deployment');
    }

    response = await fetch(base + '/api/health');
    assert.equal(response.status, 200);
    const health = await response.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.productMode, 'custom_agent_development');
    assert.equal(health.capabilities.publicShowcase, true);
    assert.equal(health.capabilities.publicLogin, false);
    assert.equal(health.capabilities.customerWorkspace, false);
    assert.equal(health.capabilities.sharedAgentExecution, false);
    assert.equal(health.capabilities.modelInference, false);
    assert.equal(health.capabilities.externalActions, false);
    assert.equal(JSON.stringify(health).includes('GEMINI'), false);
    assert.equal(JSON.stringify(health).includes('SUPABASE'), false);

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

    process.stdout.write('PASS OpsPilot showcase runtime: root routing, retired page redirects, minimal health disclosure, disabled account/inference APIs, security headers and private-file denial.\n');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  process.stderr.write(String(error && error.stack || error) + '\n');
  process.exitCode = 1;
});
