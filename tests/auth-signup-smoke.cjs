'use strict';

const assert = require('node:assert/strict');
const { readSessionCookie } = require('../server/api/lib/http');
const auth = require('../api/auth');

const names = ['NOVA_SUPABASE_URL', 'NOVA_SUPABASE_ANON_KEY', 'OPS_PILOT_AUTH_REDIRECT_URL', 'OPS_PILOT_AUTH_REDIRECT_URLS', 'VERCEL_ENV'];
const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
process.env.NOVA_SUPABASE_URL = 'https://qa-project.supabase.co';
process.env.NOVA_SUPABASE_ANON_KEY = 'qa-publishable-key';
process.env.OPS_PILOT_AUTH_REDIRECT_URL = 'https://ops-preview.example/ops-pilot.html';
process.env.OPS_PILOT_AUTH_REDIRECT_URLS = JSON.stringify({
  'ops.example': 'https://ops.example/ops-pilot.html',
  'preview.example': 'https://preview.example/ops-pilot.html'
});
process.env.VERCEL_ENV = 'preview';

function makeResponse() {
  return {
    statusCode: 0, headers: {}, body: '',
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(value) { this.body = value || ''; }
  };
}
function request(body, origin = 'https://ops.example', host = 'ops.example') {
  return { method: 'POST', headers: { host, origin }, body };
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
    assert.equal(new URL(captured.url).searchParams.get('redirect_to'), 'https://ops.example/ops-pilot.html', 'exact host map must select the same-host callback');

    // A second Vercel preview hostname must receive its own explicit callback.
    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'New@Example.test' }, 'https://preview.example', 'preview.example'), res);
    assert.equal(res.statusCode, 202);
    assert.equal(new URL(captured.url).searchParams.get('redirect_to'), 'https://preview.example/ops-pilot.html');

    // An unknown host must fail closed even when a legacy fallback is configured.
    let unexpectedFetch = false;
    global.fetch = async () => { unexpectedFetch = true; return new Response('{}', { status: 200 }); };
    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'new@example.test' }, 'https://unmapped.example', 'unmapped.example'), res);
    assert.equal(res.statusCode, 503);
    assert.equal(json(res).error, 'auth_redirect_not_configured');
    assert.equal(unexpectedFetch, false, 'unknown preview host must never use another deployment callback');

    // With the map unset, a customer-owned deployment retains the single explicit callback.
    delete process.env.OPS_PILOT_AUTH_REDIRECT_URLS;
    global.fetch = async (url, options) => { captured = { url: String(url), options }; return new Response('{}', { status: 200 }); };
    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'new@example.test' }), res);
    assert.equal(res.statusCode, 202);
    assert.equal(new URL(captured.url).searchParams.get('redirect_to'), 'https://ops-preview.example/ops-pilot.html', 'legacy self-host callback remains supported');
    process.env.OPS_PILOT_AUTH_REDIRECT_URLS = JSON.stringify({
      'ops.example': 'https://ops.example/ops-pilot.html',
      'preview.example': 'https://preview.example/ops-pilot.html'
    });
    const payload = JSON.parse(captured.options.body);
    assert.equal(payload.email, 'new@example.test');
    assert.equal(payload.create_user, true);
    assert.equal(res.headers['set-cookie'], undefined, 'requesting a link must not create a session');

    // Missing callback configuration must fail closed; never fall back to localhost
    // or an arbitrary request Origin for an email link opened on another device.
    const savedRedirect = process.env.OPS_PILOT_AUTH_REDIRECT_URL;
    const savedRedirectMap = process.env.OPS_PILOT_AUTH_REDIRECT_URLS;
    delete process.env.OPS_PILOT_AUTH_REDIRECT_URL;
    delete process.env.OPS_PILOT_AUTH_REDIRECT_URLS;
    unexpectedFetch = false;
    global.fetch = async () => { unexpectedFetch = true; return new Response('{}', { status: 200 }); };
    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'new@example.test' }, 'https://ops.example'), res);
    assert.equal(res.statusCode, 503);
    assert.equal(json(res).error, 'auth_redirect_not_configured');
    assert.equal(unexpectedFetch, false, 'missing redirect configuration must not send a localhost-bound link');
    process.env.OPS_PILOT_AUTH_REDIRECT_URL = savedRedirect;
    process.env.OPS_PILOT_AUTH_REDIRECT_URLS = savedRedirectMap;

    const refreshRequests = [];
    global.fetch = async (url, options = {}) => {
      const endpoint = String(url);
      refreshRequests.push({ endpoint, options });
      if (endpoint.endsWith('/auth/v1/user')) {
        assert.equal(options.headers.Authorization, 'Bearer verified-access-token-123456789');
        return new Response(JSON.stringify({
          id: 'verified-user', email: 'new@example.test',
          email_confirmed_at: '2026-12-28T00:00:00.000Z'
        }), { status: 200 });
      }
      if (endpoint.includes('/auth/v1/token?grant_type=refresh_token')) {
        assert.deepEqual(JSON.parse(options.body), { refresh_token: 'verified-refresh-token-123' });
        return new Response(JSON.stringify({
          access_token: 'rotated-access-token-123456789',
          refresh_token: 'rotated-refresh-token-123456789',
          user: {
            id: 'verified-user', email: 'new@example.test',
            email_confirmed_at: '2026-12-28T00:00:00.000Z'
          }
        }), { status: 200 });
      }
      throw new Error('Unexpected Auth request: ' + endpoint);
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
    const sessionCookie = res.headers['set-cookie'].split(';')[0];
    assert.deepEqual(readSessionCookie({ headers: { cookie: sessionCookie } }), {
      access_token: 'rotated-access-token-123456789',
      refresh_token: 'rotated-refresh-token-123456789'
    }, 'the app must store Supabase\'s verified, rotated token pair');
    assert.equal(refreshRequests.length, 2, 'the access and refresh tokens must both be validated');
    assert.equal(refreshRequests.every((item) => item.options.redirect === 'error'), true,
      'Supabase auth requests must reject redirects rather than forward credentials');

    // A valid access token paired with another account's refresh token must fail closed.
    global.fetch = async (url) => {
      if (String(url).endsWith('/auth/v1/user')) {
        return new Response(JSON.stringify({
          id: 'verified-user', email: 'new@example.test',
          email_confirmed_at: '2026-12-28T00:00:00.000Z'
        }), { status: 200 });
      }
      return new Response(JSON.stringify({
        access_token: 'different-user-access-token-123',
        refresh_token: 'different-user-refresh-token-123',
        user: {
          id: 'different-user', email: 'different@example.test',
          email_confirmed_at: '2026-12-28T00:00:00.000Z'
        }
      }), { status: 200 });
    };
    res = makeResponse();
    await auth(request({
      action: 'verify_magic_link_session',
      access_token: 'verified-access-token-123456789',
      refresh_token: 'other-users-refresh-token-123'
    }), res);
    assert.equal(res.statusCode, 401);
    assert.equal(json(res).error, 'magic_link_invalid_or_expired');
    assert.match(res.headers['set-cookie'], /Max-Age=0/);

    // An expired refresh token must not issue an app cookie.
    global.fetch = async (url) => String(url).endsWith('/auth/v1/user')
      ? new Response(JSON.stringify({
          id: 'verified-user', email: 'new@example.test',
          email_confirmed_at: '2026-12-28T00:00:00.000Z'
        }), { status: 200 })
      : new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 });
    res = makeResponse();
    await auth(request({
      action: 'verify_magic_link_session',
      access_token: 'verified-access-token-123456789',
      refresh_token: 'expired-refresh-token-123'
    }), res);
    assert.equal(res.statusCode, 401);
    assert.equal(json(res).error, 'magic_link_invalid_or_expired');
    assert.match(res.headers['set-cookie'], /Max-Age=0/);

    // A live access token for an unconfirmed user must never create a session.
    global.fetch = async () => new Response(JSON.stringify({ id: 'unconfirmed-user', email: 'new@example.test', email_confirmed_at: null }), { status: 200 });
    res = makeResponse();
    await auth(request({
      action: 'verify_magic_link_session',
      access_token: 'unconfirmed-access-token-123456789',
      refresh_token: 'unconfirmed-refresh-token-123'
    }), res);
    assert.equal(res.statusCode, 403);
    assert.equal(json(res).error, 'email_not_verified');
    assert.match(res.headers['set-cookie'], /Max-Age=0/, 'unconfirmed users must have any prior app session cleared');

    global.fetch = async () => new Response(JSON.stringify({ error_code: 'over_email_send_rate_limit' }), { status: 429 });
    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'new@example.test' }), res);
    assert.equal(res.statusCode, 429);
    assert.equal(json(res).error, 'email_rate_limited');

    global.fetch = async () => new Response(JSON.stringify({ error_code: 'redirect_to_not_allowed' }), { status: 400 });
    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'new@example.test' }), res);
    assert.equal(res.statusCode, 503);
    assert.equal(json(res).error, 'auth_redirect_not_allowed');

    global.fetch = async () => new Response(JSON.stringify({ error_code: 'email_address_not_authorized' }), { status: 400 });
    res = makeResponse();
    await auth(request({ action: 'request_magic_link', email: 'external@example.test' }), res);
    assert.equal(res.statusCode, 503);
    assert.equal(json(res).error, 'email_provider_restricted');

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
    assert.match(res.headers['set-cookie'], /Max-Age=0/, 'invalid tokens must have any prior app session cleared');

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
