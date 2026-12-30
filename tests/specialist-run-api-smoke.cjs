'use strict';

const assert = require('node:assert/strict');
const { setSessionCookie } = require('../server/api/lib/http');
const { getAgentContract } = require('../server/api/core/agent-contracts');

const handler = require('../api/specialist-run');
const ENV = [
  'NOVA_SUPABASE_URL',
  'NOVA_SUPABASE_ANON_KEY',
  'OPS_PILOT_MODEL_API_KEY',
  'OPS_PILOT_MODEL_BASE_URL',
  'OPS_PILOT_MODEL_NAME'
];
const previous = Object.fromEntries(ENV.map((name) => [name, process.env[name]]));
const originalFetch = global.fetch;

function response(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return payload; }
  };
}

function makeResponse() {
  return {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
}

async function run() {
  for (const name of ENV) {
    if (previous[name] === undefined) delete process.env[name];
  }
  process.env.NOVA_SUPABASE_URL = 'https://supabase.example.test';
  process.env.NOVA_SUPABASE_ANON_KEY = 'test-publishable-key';
  process.env.OPS_PILOT_MODEL_API_KEY = 'test-provider-key';
  process.env.OPS_PILOT_MODEL_BASE_URL = 'https://model.example.test/v1';
  process.env.OPS_PILOT_MODEL_NAME = 'test-model';

  let quotaCalls = 0;
  const modelRequests = [];
  global.fetch = async (url, options = {}) => {
    if (url === 'https://supabase.example.test/auth/v1/user') {
      assert.equal(options.headers.Authorization, 'Bearer qa-access-token');
      assert.equal(options.redirect, 'error', 'Supabase user lookup must reject redirects');
      return response(200, {
        id: 'qa-owner-id',
        email: 'owner@example.test',
        email_confirmed_at: '2026-12-29T00:00:00.000Z'
      });
    }
    if (url === 'https://supabase.example.test/rest/v1/rpc/ops_pilot_consume_run_quota') {
      quotaCalls += 1;
      assert.equal(options.method, 'POST');
      assert.equal(options.headers.Authorization, 'Bearer qa-access-token');
      assert.equal(options.body, '{}');
      assert.equal(options.redirect, 'error', 'quota request must reject redirects');
      return response(200, true);
    }
    if (url === 'https://model.example.test/v1/chat/completions') {
      const payload = JSON.parse(options.body);
      modelRequests.push(payload);
      assert.equal(options.method, 'POST');
      assert.equal(options.headers.Authorization, 'Bearer test-provider-key');
      assert.equal(options.redirect, 'error', 'model request must reject redirects with the API key');
      return response(200, {
        choices: [{
          message: { content: 'QA specialist output for ' + payload.messages[0].content.slice(0, 30) }
        }],
        usage: { prompt_tokens: 123, completion_tokens: 45 }
      });
    }
    throw new Error('Unexpected outbound request: ' + url);
  };

  let cookie = '';
  setSessionCookie({ setHeader(name, value) { if (name === 'Set-Cookie') cookie = value; } }, {
    access_token: 'qa-access-token',
    refresh_token: 'qa-refresh-token'
  });
  const cookiePair = cookie.split(';')[0];

  const cases = [
    { id: 'opspilot', expected: /You are OpsPilot Enterprise/ },
    { id: 'marketing', expected: /You are Marketing Agent/ },
    { id: 'revops', expected: /You are RevOps AI Studio/ }
  ];

  try {
    for (const item of cases) {
      const contract = getAgentContract(item.id);
      assert.ok(contract, 'agent contract must exist for ' + item.id);
      const req = {
        method: 'POST',
        url: '/api/specialist-run',
        headers: {
          host: 'ops.example.test',
          'x-forwarded-host': 'ops.example.test',
          origin: 'https://ops.example.test',
          cookie: cookiePair
        },
        body: {
          agent_id: item.id,
          input: 'Review this harmless QA sample and prepare a recommendation.',
          context: { source: 'synthetic test data' }
        }
      };
      const res = makeResponse();
      await handler(req, res);

      assert.equal(res.statusCode, 200, item.id + ' must reach the configured mock model route');
      const payload = JSON.parse(res.body);
      assert.equal(payload.specialist.id, item.id);
      assert.equal(payload.specialist.name, contract.name);
      assert.equal(payload.run.agent_id, item.id);
      assert.equal(payload.run.model, 'test-model');
      assert.match(payload.run.output, /^QA specialist output/);
      assert.equal(payload.storage, 'device_local');
      assert.equal(payload.humanReviewRequired, true);
      assert.equal(payload.externalActionsPerformed, false);
      assert.equal(modelRequests.length, cases.indexOf(item) + 1);

      const sent = modelRequests[modelRequests.length - 1];
      assert.equal(sent.model, 'test-model');
      assert.equal(sent.stream, false);
      assert.equal(sent.max_tokens, 1400);
      assert.equal(sent.messages.length, 2);
      assert.match(sent.messages[0].content, item.expected);
      assert.match(sent.messages[0].content, /Do not perform external actions/);
      assert.match(sent.messages[1].content, /synthetic test data/);
      assert.match(sent.messages[1].content, /Review this harmless QA sample/);
    }

    assert.equal(quotaCalls, 3, 'each specialist run must consume one authenticated quota check');
    assert.equal(modelRequests.length, 3, 'all three specialist IDs must reach the model adapter');
    assert.equal(JSON.stringify(modelRequests).includes('qa-access-token'), false,
      'session tokens must never be forwarded to the model provider');
    assert.equal(JSON.stringify(modelRequests).includes('test-provider-key'), false,
      'provider credentials must never be included in the model payload');
    process.stdout.write('PASS all three specialist API routes: authenticated session, quota gate, agent-specific prompt, model adapter, local-only history response, and human-review guard.\n');
  } finally {
    global.fetch = originalFetch;
    for (const name of ENV) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}

run().catch((error) => {
  process.stderr.write(String(error.stack || error) + '\n');
  process.exitCode = 1;
});
