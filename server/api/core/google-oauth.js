'use strict';

const crypto = require('node:crypto');

const SCOPES = ['openid', 'email', 'https://www.googleapis.com/auth/gmail.readonly'];
const STATE_COOKIE = 'OPS_PILOT_GOOGLE_OAUTH';

function getOAuthConfig() {
  const clientId = String(process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  const redirectUri = String(process.env.GOOGLE_OAUTH_REDIRECT_URI || '').trim();
  if (!clientId || !clientSecret || !redirectUri) return null;
  try {
    const url = new URL(redirectUri);
    if (url.protocol !== 'https:' || !url.pathname.startsWith('/api/google-oauth-callback')) return null;
  } catch { return null; }
  return { clientId, clientSecret, redirectUri };
}

function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ''), 'utf8');
  const right = Buffer.from(String(b || ''), 'utf8');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function appendSetCookie(res, cookie) {
  const current = res.getHeader ? res.getHeader('Set-Cookie') : null;
  const values = current ? (Array.isArray(current) ? current.slice() : [current]) : [];
  values.push(cookie);
  res.setHeader('Set-Cookie', values);
}

function setOAuthCookie(res, value) {
  appendSetCookie(res, STATE_COOKIE + '=' + encodeURIComponent(value) +
    '; Path=/api/google-oauth-callback; HttpOnly; Secure; SameSite=Lax; Max-Age=600');
}

function clearOAuthCookie(res) {
  appendSetCookie(res, STATE_COOKIE + '=; Path=/api/google-oauth-callback; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
}

function getCookie(req, name) {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const index = part.indexOf('=');
    if (index >= 0 && part.slice(0, index).trim() === name) return decodeURIComponent(part.slice(index + 1).trim());
  }
  return '';
}

function buildAuthorizationUrl(config, state, challenge) {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256'
  }).toString();
  return url.toString();
}

async function exchangeCode(config, code, verifier) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    redirect: 'error',
    body: new URLSearchParams({
      code, client_id: config.clientId, client_secret: config.clientSecret,
      redirect_uri: config.redirectUri, grant_type: 'authorization_code',
      code_verifier: verifier
    }),
    signal: AbortSignal.timeout(15000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.access_token || !result.expires_in) throw new Error('google_token_exchange_failed');
  return result;
}

async function refreshAccessToken(config, refreshToken) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    redirect: 'error',
    body: new URLSearchParams({
      client_id: config.clientId, client_secret: config.clientSecret,
      refresh_token: refreshToken, grant_type: 'refresh_token'
    }),
    signal: AbortSignal.timeout(15000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.access_token || !result.expires_in) throw new Error('google_token_refresh_failed');
  return result;
}

module.exports = {
  SCOPES, STATE_COOKIE, buildAuthorizationUrl, clearOAuthCookie,
  exchangeCode, getCookie, getOAuthConfig, randomToken, refreshAccessToken,
  safeEqual, setOAuthCookie
};