'use strict';

const { methodNotAllowed, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');
const { decryptText, encryptText, getEncryptionKey } = require('../server/api/core/data-encryption');
const { getOAuthConfig, refreshAccessToken } = require('../server/api/core/google-oauth');

function dbHeaders(config, token) {
  return { apikey: config.key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
}

module.exports = async function gmailMessages(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const config = getSupabaseConfig();
  if (!config || !getEncryptionKey() || !getOAuthConfig()) return sendJson(res, 503, { error: 'gmail_not_configured' });
  const session = await getUserSession(req, res);
  if (!session.user) return sendJson(res, session.configured ? 401 : 503, { error: session.configured ? 'authentication_required' : 'service_not_configured' });
  try {
    const headers = dbHeaders(config, session.session.access_token);
    const stored = await fetch(config.url + '/rest/v1/ops_pilot_google_connections?select=google_email,access_token_ciphertext,refresh_token_ciphertext,token_expires_at&owner_id=eq.' + encodeURIComponent(session.user.id), {
      headers, signal: AbortSignal.timeout(10000)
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
        }), signal: AbortSignal.timeout(10000)
      });
      if (!update.ok) return sendJson(res, 502, { error: 'gmail_token_update_failed' });
    }
    const query = new URLSearchParams({ maxResults: '10', q: 'in:anywhere -in:spam -in:trash' });
    const list = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?' + query, {
      headers: { Authorization: 'Bearer ' + accessToken }, signal: AbortSignal.timeout(15000)
    });
    const listBody = await list.json().catch(() => ({}));
    if (!list.ok) return sendJson(res, list.status === 401 ? 401 : 502, { error: 'gmail_messages_unavailable' });
    const messages = await Promise.all((listBody.messages || []).slice(0, 10).map(async (item) => {
      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(item.id) + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date', {
        headers: { Authorization: 'Bearer ' + accessToken }, signal: AbortSignal.timeout(10000)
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