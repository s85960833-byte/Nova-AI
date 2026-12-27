'use strict';

const assert = require('node:assert/strict');
const auth = require('../api/auth');

const names = ['NOVA_SUPABASE_URL', 'NOVA_SUPABASE_ANON_KEY'];
const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
process.env.NOVA_SUPABASE_URL = 'https://qa-project.supabase.co';
process.env.NOVA_SUPABASE_ANON_KEY = 'qa-publishable-key';

function makeResponse() {
  return {
    statusCode: 0, headers: {}, body: '',
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(value) { this.body = value || ''; }
  };
}
function request(body, origin = 'https://ops.example') {
  return { method: 'POST', headers: { host: 'ops.example', origin }, body };
}
function json(res) { return JSON.parse(res.body); }

async function main() {
  const originalFetch = global.fetch;
  try {
    let captured;
    global.fetch = async (url, options) => {
      captured = { url: String(url), options };
      return new Response(JSON.stringify({}), { status: 200 });
    };
    let res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'New@Example.test' }), res);
    assert.equal(res.statusCode, 202);
    assert.equal(json(res).sent, true);
    assert.match(captured.url, /^https:\/\/qa-project\.supabase\.co\/auth\/v1\/otp\?redirect_to=/);
    const payload = JSON.parse(captured.options.body);
    assert.equal(payload.email, 'new@example.test');
    assert.equal(payload.create_user, true);
    assert.equal(res.headers['set-cookie'], undefined, 'requesting a link must not create a session');

    global.fetch = async (url, options) => {
      assert.equal(String(url), 'https://qa-project.supabase.co/auth/v1/user');
      assert.equal(options.headers.Authorization, 'Bearer verified-access-token-123456789');
      return new Response(JSON.stringify({ id: 'verified-user', email: 'new@example.test' }), { status: 200 });
    };
    res = makeResponse();
    await auth(request({
      action: 'verify_magic_link_session',
      access_token: 'verified-access-token-123456789',
      refresh_token: 'verified-refresh-token-123'
    }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(json(res).authenticated, true);
    assert.match(res.headers['set-cookie'], /HttpOnly/);
    assert.match(res.headers['set-cookie'], /Secure/);

    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'not-an-email' }), res);
    assert.equal(res.statusCode, 400);

    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'user@example.test' }, 'https://evil.example'), res);
    assert.equal(res.statusCode, 403);

    global.fetch = async () => new Response(JSON.stringify({ message: 'invalid token' }), { status: 401 });
    res = makeResponse();
    await auth(request({
      action: 'verify_magic_link_session',
      access_token: 'invalid-access-token-123456789',
      refresh_token: 'invalid-refresh-token-123'
    }), res);
    assert.equal(res.statusCode, 401);
    assert.equal(res.headers['set-cookie'], undefined, 'unverified tokens must never receive a session cookie');

    process.stdout.write('PASS passwordless magic-link request, account creation flag, verified session cookie, invalid token, email validation, and same-origin guard.\\n');
  } finally {
    global.fetch = originalFetch;
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
