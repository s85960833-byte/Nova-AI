'use strict';

const DEFAULT_API_URI = 'https://api.us.nylas.com';

function getNylasConfig() {
  const apiKey = String(process.env.NYLAS_API_KEY || '').trim();
  const grantId = String(process.env.NYLAS_GRANT_ID || '').trim();
  const ownerEmail = String(process.env.NYLAS_OWNER_EMAIL || '').trim().toLowerCase();
  const apiUri = String(process.env.NYLAS_API_URI || DEFAULT_API_URI).trim().replace(/\/$/, '');
  if (!apiKey || !grantId) return null;
  let parsed;
  try { parsed = new URL(apiUri); } catch { return null; }
  const allowedOrigins = new Set(['https://api.us.nylas.com', 'https://api.eu.nylas.com']);
  if (!allowedOrigins.has(parsed.origin) ||
      parsed.username || parsed.password ||
      parsed.pathname !== '/' || parsed.search || parsed.hash) return null;
  return { apiKey, grantId, ownerEmail, apiUri: parsed.origin };
}

async function nylasRequest(config, path, options = {}) {
  const response = await fetch(config.apiUri + '/v3/grants/' + encodeURIComponent(config.grantId) + path, {
    method: options.method || 'GET',
    redirect: 'error',
    headers: {
      Accept: 'application/json',
      Authorization: 'Bearer ' + config.apiKey,
      'Content-Type': 'application/json'
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(15000)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error('nylas_request_failed');
    error.status = response.status;
    throw error;
  }
  return payload;
}

async function getGrantOwnerEmail(config) {
  const result = await nylasRequest(config, '');
  const grantStatus = String((result.data && result.data.grant_status) || '').trim().toLowerCase();
  if (grantStatus !== 'valid') {
    const error = new Error('nylas_grant_invalid');
    error.status = 409;
    throw error;
  }
  const email = String((result.data && result.data.email) || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const error = new Error('nylas_grant_owner_unavailable');
    error.status = 502;
    throw error;
  }
  if (config.ownerEmail && config.ownerEmail !== email) {
    const error = new Error('nylas_owner_mismatch');
    error.status = 403;
    throw error;
  }
  return email;
}

async function listRecentMessages(config, limit = 10) {
  const safeLimit = Math.min(10, Math.max(1, Number.isInteger(limit) ? limit : 10));
  const query = new URLSearchParams({ limit: String(safeLimit) });
  const result = await nylasRequest(config, '/messages?' + query.toString());
  const data = Array.isArray(result.data) ? result.data : [];
  return data.map((item) => ({
    id: String(item.id || '').slice(0, 200),
    subject: String(item.subject || '(No subject)').slice(0, 180),
    from: Array.isArray(item.from) ? item.from.slice(0, 3).map((entry) => ({
      name: String(entry.name || '').slice(0, 100),
      email: String(entry.email || '').slice(0, 254)
    })) : [],
    date: Number.isFinite(Number(item.date)) ? Number(item.date) : null,
    snippet: String(item.snippet || '').slice(0, 500),
    unread: Boolean(item.unread)
  }));
}

function validateSendRequest(input) {
  if (!input || input.confirm_send !== true) return { ok: false, error: 'explicit_send_confirmation_required' };
  const to = String(input.to || '').trim().toLowerCase();
  const subject = String(input.subject || '').trim();
  const body = String(input.body || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { ok: false, error: 'valid_recipient_required' };
  if (!subject || subject.length > 180) return { ok: false, error: 'valid_subject_required' };
  if (!body || body.length > 10000) return { ok: false, error: 'valid_body_required' };
  return { ok: true, payload: { to: [{ email: to }], subject, body } };
}

async function sendMessage(config, input) {
  const validated = validateSendRequest(input);
  if (!validated.ok) {
    const error = new Error(validated.error);
    error.status = 400;
    throw error;
  }
  return nylasRequest(config, '/messages/send', { method: 'POST', body: validated.payload });
}

module.exports = { getNylasConfig, getGrantOwnerEmail, listRecentMessages, sendMessage, validateSendRequest };
