'use strict';

const { blockCloudBusinessRecords } = require('../server/api/core/cloud-records-policy');

const { isSameOrigin, methodNotAllowed, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');
const { decryptText, encryptText, getEncryptionKey } = require('../server/api/core/data-encryption');
const { getOAuthConfig, refreshAccessToken } = require('../server/api/core/google-oauth');
const { getNylasConfig, getGrantOwnerEmail, listRecentMessages, sendMessage } = require('../server/api/core/nylas-email');

function dbHeaders(config, token) {
  return { apikey: config.key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
}

function queryProvider(req) {
  try { return new URL(req.url || '/', 'https://local.invalid').searchParams.get('provider') || 'google'; }
  catch { return 'google'; }
}

async function handleNylas(req, res, session) {
  if (req.method === 'POST' && !isSameOrigin(req)) {
    return sendJson(res, 403, { error: 'same_origin_required' });
  }
  const config = getNylasConfig();
  if (!config) return sendJson(res, 503, { error: 'nylas_not_configured' });
  try {
    const grantOwnerEmail = await getGrantOwnerEmail(config);
    if (String(session.user.email || '').trim().toLowerCase() !== grantOwnerEmail) {
      return sendJson(res, 403, { error: 'nylas_owner_only' });
    }
    if (req.method === 'GET') {
      const messages = await listRecentMessages(config, 10);
      return sendJson(res, 200, {
        provider: 'nylas', messages, readOnly: true,
        sendEnabled: String(process.env.NYLAS_SEND_ENABLED || '').toLowerCase() === 'true'
      });
    }
    if (req.method === 'POST') {
      if (String(process.env.NYLAS_SEND_ENABLED || '').toLowerCase() !== 'true') {
        return sendJson(res, 403, { error: 'nylas_send_disabled' });
      }
      const sent = await sendMessage(config, req.body || {});
      return sendJson(res, 200, {
        provider: 'nylas',
        sent: true,
        messageId: String((sent.data && sent.data.id) || '').slice(0, 200)
      });
    }
    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (error) {
    if (error.message === 'nylas_owner_mismatch' || error.message === 'nylas_grant_owner_unavailable') {
      return sendJson(res, 403, { error: 'nylas_owner_only' });
    }
    if (error.message === 'nylas_grant_invalid') {
      return sendJson(res, 409, { error: 'nylas_grant_invalid' });
    }
    const status = Number.isInteger(error.status) ? error.status : 502;
    return sendJson(res, status >= 400 && status <= 599 ? status : 502, {
      error: error.message === 'explicit_send_confirmation_required' ||
        error.message === 'valid_recipient_required' ||
        error.message === 'valid_subject_required' ||
        error.message === 'valid_body_required'
        ? error.message : 'nylas_request_failed'
    });
  }
}

module.exports = async function gmailMessages(req, res) {
  const provider = queryProvider(req);
  if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST']);
  // Google OAuth connections persist customer tokens in OpsPilot Supabase.
  // The device-local release blocks that legacy provider. Nylas Sandbox
  // remains an explicit external read-only preview and never saves messages.
  if (provider !== 'nylas' && blockCloudBusinessRecords(res, 'Google OAuth tokens and Gmail connection records')) return;
  const session = await getUserSession(req, res);
  if (!session.user) return sendJson(res, session.configured ? 401 : 503, { error: session.configured ? 'authentication_required' : 'service_not_configured' });
  if (provider === 'nylas') return handleNylas(req, res, session);
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const config = getSupabaseConfig();
  if (!config || !getEncryptionKey() || !getOAuthConfig()) return sendJson(res, 503, { error: 'gmail_not_configured' });
  try {
    const headers = dbHeaders(config, session.session.access_token);
    const stored = await fetch(config.url + '/rest/v1/ops_pilot_google_connections?select=google_email,access_token_ciphertext,refresh_token_ciphertext,token_expires_at&owner_id=eq.' + encodeURIComponent(session.user.id), {
      headers, redirect: 'error', signal: AbortSignal.timeout(10000)
    });
    if (!stored.ok) return sendJson(res, 502, { error: 'gmail_connection_lookup_failed' });
    const rows = await stored.json();
    if (!rows[0]) return sendJson(res, 404, { error: 'gmail_not_connected' });
    const connection = rows[0];
    let accessToken = decryptText(connection.access_token_ciphertext);
    if (Date.parse(connection.token_expires_at) < Date.now() + 60000) {
      if (!connection.refresh_token_ciphertext) return sendJson(res, 401, { error: 'gmail_reconnect_required' });
      const refreshed = await refreshAccessToken(getOAuthConfig(), decryptText(connection.refresh_token_ciphertext));
      accessToken = refreshed.access_token;
      const update = await fetch(config.url + '/rest/v1/ops_pilot_google_connections?owner_id=eq.' + encodeURIComponent(session.user.id), {
        method: 'PATCH', headers: Object.assign({}, headers, { Prefer: 'return=minimal' }),
        body: JSON.stringify({
          access_token_ciphertext: encryptText(accessToken),
          token_expires_at: new Date(Date.now() + Number(refreshed.expires_in) * 1000).toISOString(),
          updated_at: new Date().toISOString()
        }), redirect: 'error', signal: AbortSignal.timeout(10000)
      });
      if (!update.ok) return sendJson(res, 502, { error: 'gmail_token_update_failed' });
    }
    const query = new URLSearchParams({ maxResults: '10', q: 'in:anywhere -in:spam -in:trash' });
    const list = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?' + query, {
      headers: { Authorization: 'Bearer ' + accessToken }, redirect: 'error', signal: AbortSignal.timeout(15000)
    });
    const listBody = await list.json().catch(() => ({}));
    if (!list.ok) return sendJson(res, list.status === 401 ? 401 : 502, { error: 'gmail_messages_unavailable' });
    const messages = await Promise.all((listBody.messages || []).slice(0, 10).map(async (item) => {
      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(item.id) + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date', {
        headers: { Authorization: 'Bearer ' + accessToken }, redirect: 'error', signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return null;
      const message = await response.json().catch(() => ({}));
      const headers = (message.payload && message.payload.headers) || [];
      const pick = (name) => {
        const found = headers.find((header) => String(header.name).toLowerCase() === name.toLowerCase());
        return found ? String(found.value).slice(0, 500) : '';
      };
      return { id: String(message.id || '').slice(0, 200), threadId: String(message.threadId || '').slice(0, 200), from: pick('From'), subject: pick('Subject'), date: pick('Date'), snippet: String(message.snippet || '').slice(0, 500) };
    }));
    return sendJson(res, 200, { account: connection.google_email, messages: messages.filter(Boolean), readOnly: true });
  } catch {
    return sendJson(res, 502, { error: 'gmail_messages_unavailable' });
  }
};
