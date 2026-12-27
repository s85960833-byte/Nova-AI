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
      return new Response(JSON.stringify({ id: 'new-user-id', email: 'new@example.test' }), { status: 200 });
    };
    let res = makeResponse();
    await auth(request({ action: 'signup', email: 'New@Example.test', password: 'long-test-password' }), res);
    assert.equal(res.statusCode, 202, 'email confirmation flow must be accepted');
    assert.equal(json(res).message, 'email_confirmation_required');
    assert.equal(captured.url, 'https://qa-project.supabase.co/auth/v1/signup');
    assert.equal(JSON.parse(captured.options.body).email, 'new@example.test');
    assert.equal(JSON.parse(captured.options.body).password, 'long-test-password');
    assert.equal(res.headers['set-cookie'], undefined, 'unverified account must not receive a session cookie');

    global.fetch = async () => new Response(JSON.stringify({
      access_token: 'access-token', refresh_token: 'refresh-token', user: { id: 'new-user-id' }
    }), { status: 200 });
    res = makeResponse();
    await auth(request({ action: 'signup', email: 'new@example.test', password: 'long-test-password' }), res);
    assert.equal(res.statusCode, 201, 'signup without email confirmation must create an authenticated session');
    assert.equal(json(res).authenticated, true);
    assert.match(res.headers['set-cookie'], /HttpOnly/);
    assert.match(res.headers['set-cookie'], /Secure/);

    global.fetch = async () => new Response(JSON.stringify({
      access_token: 'login-access', refresh_token: 'login-refresh'
    }), { status: 200 });
    res = makeResponse();
    await auth(request({ action: 'login', email: 'new@example.test', password: 'long-test-password' }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(json(res).authenticated, true);
    assert.match(res.headers['set-cookie'], /NOVA_SESSION=/);

    res = makeResponse();
    await auth(request({ action: 'signup', email: 'bad', password: 'short' }), res);
    assert.equal(res.statusCode, 400, 'invalid signup details must be rejected');

    res = makeResponse();
    await auth(request({ action: 'signup', email: 'new@example.test', password: 'long-test-password' }, 'https://evil.example'), res);
    assert.equal(res.statusCode, 403, 'cross-origin signup must be rejected');

    process.stdout.write('PASS signup, email-confirmation state, session creation, login, validation, and same-origin guard.\\n');
  } finally {
    global.fetch = originalFetch;
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
