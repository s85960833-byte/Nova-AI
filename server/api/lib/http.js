'use strict';

const MAX_JSON_BYTES = 16 * 1024;

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  sendJson(res, 405, { error: 'method_not_allowed' });
}

function isSameOrigin(req) {
  const origin = req.headers.origin;
  // Host is the browser request authority. Do not trust X-Forwarded-Host
  // from the request when enforcing CSRF/origin checks; proxies should not let
  // an incoming client header override the authority seen by the application.
  const expectedHost = String(req.headers.host || '').trim().toLowerCase();
  if (!origin || !expectedHost) return false;
  try {
    const parsed = new URL(origin);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

async function readJson(req) {
  const declaredLength = Number(req.headers['content-length'] || 0);
  if (declaredLength > MAX_JSON_BYTES) {
    const error = new Error('payload_too_large');
    error.statusCode = 413;
    throw error;
  }

  let raw = '';
  if (req.body !== undefined) {
    raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  } else {
    for await (const chunk of req) {
      raw += chunk.toString('utf8');
      if (Buffer.byteLength(raw, 'utf8') > MAX_JSON_BYTES) {
        const error = new Error('payload_too_large');
        error.statusCode = 413;
        throw error;
      }
    }
  }

  if (Buffer.byteLength(raw, 'utf8') > MAX_JSON_BYTES) {
    const error = new Error('payload_too_large');
    error.statusCode = 413;
    throw error;
  }
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('invalid_json_object');
    }
    return value;
  } catch {
    const error = new Error('invalid_json');
    error.statusCode = 400;
    throw error;
  }
}

function getCookie(req, name) {
  const header = String(req.headers.cookie || '');
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) {
      return part.slice(index + 1).trim();
    }
  }
  return '';
}

function setSessionCookie(res, session) {
  const value = Buffer.from(JSON.stringify({
    access_token: session.access_token,
    refresh_token: session.refresh_token
  }), 'utf8').toString('base64url');
  res.setHeader('Set-Cookie',
    'NOVA_SESSION=' + value + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000');
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie',
    'NOVA_SESSION=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
}

function readSessionCookie(req) {
  const value = getCookie(req, 'NOVA_SESSION');
  if (!value || value.length > 12000) return null;
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    if (typeof parsed.access_token !== 'string' || typeof parsed.refresh_token !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

module.exports = {
  MAX_JSON_BYTES,
  clearSessionCookie,
  getCookie,
  isSameOrigin,
  methodNotAllowed,
  readJson,
  readSessionCookie,
  sendJson,
  setSessionCookie
};
