'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const originalEnv = {
  NOVA_SUPABASE_URL: process.env.NOVA_SUPABASE_URL,
  NOVA_SUPABASE_ANON_KEY: process.env.NOVA_SUPABASE_ANON_KEY,
  OPS_PILOT_DATA_ENCRYPTION_KEY: process.env.OPS_PILOT_DATA_ENCRYPTION_KEY,
  GOOGLE_OAUTH_CLIENT_ID: process.env.GOOGLE_OAUTH_CLIENT_ID,
  GOOGLE_OAUTH_CLIENT_SECRET: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
  GOOGLE_OAUTH_REDIRECT_URI: process.env.GOOGLE_OAUTH_REDIRECT_URI
};
process.env.NOVA_SUPABASE_URL = 'https://project.example.supabase.co';
process.env.NOVA_SUPABASE_ANON_KEY = 'test-anon-key';
process.env.OPS_PILOT_DATA_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64url');
process.env.GOOGLE_OAUTH_CLIENT_ID = 'test-client.apps.googleusercontent.com';
process.env.GOOGLE_OAUTH_CLIENT_SECRET = 'test-client-secret';
process.env.GOOGLE_OAUTH_REDIRECT_URI = 'https://nova.example/api/google-oauth-callback';

const oauth = require('../server/api/core/google-oauth');
const { decryptText } = require('../server/api/core/data-encryption');
const originalFetch = global.fetch;

function response(status, data) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

function request(method, url, cookie) {
  return {
    method, url,
    headers: {
      host: 'nova.example',
      origin: 'https://nova.example',
      cookie: 'NOVA_SESSION=' + Buffer.from(JSON.stringify({
        access_token: 'supabase-access-token', refresh_token: 'supabase-refresh-token'
      })).toString('base64url') + (cookie ? '; ' + cookie : '')
    }
  };
}

function makeRes() {
  return {
    statusCode: 200, headers: {}, body: '',
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    getHeader(name) { return this.headers[name.toLowerCase()]; },
    end(value) { this.body = value || ''; }
  };
}

async function main() {
  const config = oauth.getOAuthConfig();
  assert.ok(config);
  assert.equal(oauth.SCOPES.includes('https://www.googleapis.com/auth/gmail.readonly'), true);
  const authUrl = new URL(oauth.buildAuthorizationUrl(config, 'state-value', 'challenge-value'));
  assert.equal(authUrl.origin, 'https://accounts.google.com');
  assert.equal(authUrl.searchParams.get('state'), 'state-value');
  assert.equal(authUrl.searchParams.get('code_challenge_method'), 'S256');
  assert.match(authUrl.searchParams.get('scope'), /gmail\.readonly/);
  assert.equal(oauth.getOAuthConfig() !== null, true);

  const start = require('../api/google-oauth');
  const startRes = makeRes();
  global.fetch = async (url) => {
    if (url.includes('/auth/v1/user')) return response(200, { id: 'owner-1' });
    throw new Error('Unexpected OAuth start fetch: ' + url);
  };
  await start(request('GET', '/api/google-oauth'), startRes);
  assert.equal(startRes.statusCode, 302);
  assert.match(startRes.headers.location, /^https:\/\/accounts\.google\.com/);
  assert.equal(Array.isArray(startRes.headers['set-cookie']), true);
  assert.match(startRes.headers['set-cookie'][0], /HttpOnly/);

  const callback = start;
  const nonce = 'test-state';
  const verifier = 'test-verifier';
  const stateCookie = Buffer.from(JSON.stringify({
    nonce, verifier, owner: 'owner-1', created: Date.now()
  })).toString('base64url');
  const callbackRes = makeRes();
  let saved;
  global.fetch = async (url, options = {}) => {
    if (url.includes('/auth/v1/user')) return response(200, { id: 'owner-1' });
    if (url === 'https://oauth2.googleapis.com/token') {
      assert.equal(options.redirect, 'error', 'OAuth token exchange must reject redirects with the client secret');
      assert.equal(new URLSearchParams(options.body).get('code_verifier'), verifier);
      return response(200, {
        access_token: 'google-access-token', refresh_token: 'google-refresh-token',
        expires_in: 3600, scope: oauth.SCOPES.join(' ')
      });
    }
    if (url === 'https://openidconnect.googleapis.com/v1/userinfo') {
      return response(200, { email: 'owner@gmail.test', email_verified: true });
    }
    if (url.includes('/rest/v1/ops_pilot_google_connections?select=')) return response(200, []);
    if (url.includes('/rest/v1/ops_pilot_google_connections?on_conflict=')) {
      saved = JSON.parse(options.body);
      return response(201, []);
    }
    throw new Error('Unexpected callback fetch URL: ' + url);
  };
  await callback(request('GET', '/api/google-oauth?callback=1&code=auth-code&state=' + nonce,
    'OPS_PILOT_GOOGLE_OAUTH=' + encodeURIComponent(stateCookie)), callbackRes);
  assert.equal(callbackRes.statusCode, 302);
  assert.equal(callbackRes.headers.location, '/ops-pilot.html?gmail=connected');
  assert.equal(Array.isArray(callbackRes.headers['set-cookie']), true);
  assert.equal(saved.owner_id, 'owner-1');
  assert.equal(saved.google_email, 'owner@gmail.test');
  assert.equal(decryptText(saved.access_token_ciphertext), 'google-access-token');
  assert.equal(decryptText(saved.refresh_token_ciphertext), 'google-refresh-token');

  // Reconnecting without a newly issued refresh token must preserve the existing encrypted token.
  const reconnectRes = makeRes();
  let reconnectPayload;
  global.fetch = async (url, options = {}) => {
    if (url.includes('/auth/v1/user')) return response(200, { id: 'owner-1' });
    if (url === 'https://oauth2.googleapis.com/token') {
      assert.equal(options.redirect, 'error', 'OAuth token refresh must reject redirects with refresh credentials');
      return response(200, { access_token: 'google-access-token-2', expires_in: 3600, scope: oauth.SCOPES.join(' ') });
    }
    if (url === 'https://openidconnect.googleapis.com/v1/userinfo') return response(200, { email: 'owner@gmail.test', email_verified: true });
    if (url.includes('/rest/v1/ops_pilot_google_connections?select=')) return response(200, [{ refresh_token_ciphertext: saved.refresh_token_ciphertext }]);
    if (url.includes('/rest/v1/ops_pilot_google_connections?on_conflict=')) { reconnectPayload = JSON.parse(options.body); return response(201, []); }
    throw new Error('Unexpected reconnect fetch URL: ' + url);
  };
  await callback(request('GET', '/api/google-oauth?callback=1&code=auth-code-2&state=' + nonce,
    'OPS_PILOT_GOOGLE_OAUTH=' + encodeURIComponent(stateCookie)), reconnectRes);
  assert.equal(reconnectRes.headers.location, '/ops-pilot.html?gmail=connected');
  assert.equal(Object.hasOwn(reconnectPayload, 'refresh_token_ciphertext'), false);

  const invalidRes = makeRes();
  global.fetch = async (url) => {
    if (url.includes('/auth/v1/user')) return response(200, { id: 'owner-1' });
    throw new Error('Invalid state must stop before token exchange: ' + url);
  };
  await callback(request('GET', '/api/google-oauth?callback=1&code=auth-code&state=wrong',
    'OPS_PILOT_GOOGLE_OAUTH=' + encodeURIComponent(stateCookie)), invalidRes);
  assert.equal(invalidRes.statusCode, 302);
  assert.equal(invalidRes.headers.location, '/ops-pilot.html?gmail=state_invalid');

  global.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  process.stdout.write('PASS Google OAuth initiation, PKCE, owner-bound state, encrypted token persistence, and invalid-state rejection.\\n');
}

main().catch((error) => {
  global.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  process.stderr.write(String(error.stack || error) + '\\n');
  process.exitCode = 1;
});
