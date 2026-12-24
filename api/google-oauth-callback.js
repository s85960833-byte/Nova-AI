'use strict';

const { getSupabaseConfig, getUserSession } = require('./lib/auth');
const { sendJson } = require('./lib/http');
const { encryptText, getEncryptionKey } = require('./core/data-encryption');
const { clearOAuthCookie, exchangeCode, getCookie, getOAuthConfig, safeEqual } = require('./core/google-oauth');

function redirect(res, status, path) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', path);
  res.end();
}

module.exports = async function googleOAuthCallback(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return sendJson(res, 405, { error: 'method_not_allowed' }); }
  const config = getOAuthConfig();
  const supabase = getSupabaseConfig();
  if (!config || !supabase || !getEncryptionKey()) return sendJson(res, 503, { error: 'google_oauth_not_configured' });
  const url = new URL(req.url, 'https://local.invalid');
  const packed = getCookie(req, 'OPS_PILOT_GOOGLE_OAUTH');
  clearOAuthCookie(res);
  let saved;
  try { saved = JSON.parse(Buffer.from(packed, 'base64url').toString('utf8')); } catch { return redirect(res, 302, '/ops-pilot.html?gmail=state_expired'); }
  const stateParam = url.searchParams.get('state') || '';
  if (!saved || !safeEqual(saved.nonce, stateParam) || !saved.owner ||
      !Number.isFinite(saved.created) || Date.now() - saved.created > 10 * 60 * 1000 ||
      typeof saved.verifier !== 'string') return redirect(res, 302, '/ops-pilot.html?gmail=state_invalid');
  if (url.searchParams.has('error')) return redirect(res, 302, '/ops-pilot.html?gmail=consent_denied');
  const code = url.searchParams.get('code');
  if (!code) return redirect(res, 302, '/ops-pilot.html?gmail=code_missing');
  const session = await getUserSession(req, res);
  if (!session.user || session.user.id !== saved.owner) return redirect(res, 302, '/ops-pilot.html?gmail=session_changed');
  try {
    const tokens = await exchangeCode(config, code, saved.verifier);
    const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: 'Bearer ' + tokens.access_token },
      signal: AbortSignal.timeout(10000)
    });
    const profile = await profileResponse.json().catch(() => ({}));
    if (!profileResponse.ok || typeof profile.email !== 'string' || profile.email_verified !== true) {
      return redirect(res, 302, '/ops-pilot.html?gmail=profile_unavailable');
    }
    const existingResponse = await fetch(supabase.url + '/rest/v1/ops_pilot_google_connections?select=refresh_token_ciphertext&owner_id=eq.' + encodeURIComponent(session.user.id), {
      headers: { apikey: supabase.key, Authorization: 'Bearer ' + session.session.access_token },
      signal: AbortSignal.timeout(10000)
    });
    if (!existingResponse.ok) return redirect(res, 302, '/ops-pilot.html?gmail=storage_unavailable');
    const existing = await existingResponse.json();
    const refreshToken = tokens.refresh_token || (existing[0] && existing[0].refresh_token_ciphertext ? null : null);
    const payload = {
      owner_id: session.user.id,
      google_email: profile.email.toLowerCase(),
      access_token_ciphertext: encryptText(tokens.access_token),
      token_expires_at: new Date(Date.now() + Number(tokens.expires_in) * 1000).toISOString(),
      granted_scope: String(tokens.scope || '').slice(0, 2000),
      updated_at: new Date().toISOString()
    };
    if (refreshToken) payload.refresh_token_ciphertext = encryptText(refreshToken);
    else if (!existing[0] || !existing[0].refresh_token_ciphertext) return redirect(res, 302, '/ops-pilot.html?gmail=refresh_token_missing');
    const save = await fetch(supabase.url + '/rest/v1/ops_pilot_google_connections?on_conflict=owner_id', {
      method: 'POST',
      headers: {
        apikey: supabase.key,
        Authorization: 'Bearer ' + session.session.access_token,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000)
    });
    if (!save.ok) return redirect(res, 302, '/ops-pilot.html?gmail=storage_failed');
    return redirect(res, 302, '/ops-pilot.html?gmail=connected');
  } catch {
    return redirect(res, 302, '/ops-pilot.html?gmail=connection_failed');
  }
};