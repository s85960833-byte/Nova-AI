'use strict';

const {
  clearSessionCookie,
  isSameOrigin,
  methodNotAllowed,
  readJson,
  sendJson,
  setSessionCookie
} = require('../server/api/lib/http');
const { authRequest, getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');

function getVerificationRedirectUrl(req) {
  const configured = [];
  const single = String(process.env.OPS_PILOT_AUTH_REDIRECT_URL || '').trim();
  if (single) configured.push(single);
  const list = String(process.env.OPS_PILOT_AUTH_REDIRECT_URLS || '').trim();
  if (list) {
    try {
      const parsed = JSON.parse(list);
      if (Array.isArray(parsed)) configured.push(...parsed.filter(value => typeof value === 'string'));
    } catch {}
  }

  const allowed = [...new Set(configured)].filter(value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && url.pathname === '/auth-callback.html' &&
        !url.username && !url.password && !url.search && !url.hash;
    } catch { return false; }
  });
  if (!allowed.length) return null;

  const requestOrigin = req && req.headers && req.headers.origin;
  if (requestOrigin) {
    try {
      const origin = new URL(requestOrigin).origin;
      const match = allowed.find(value => new URL(value).origin === origin);
      if (match) return match;
    } catch {}
  }
  return allowed.length === 1 ? allowed[0] : null;
}

module.exports = async function auth(req, res) {
  if (req.method === 'GET') {
    const state = await getUserSession(req, res);
    if (!state.configured) return sendJson(res, 503, { error: 'service_not_configured' });
    if (!state.user) return sendJson(res, 401, { authenticated: false });
    return sendJson(res, 200, {
      authenticated: true,
      user: { id: state.user.id, email: state.user.email || '' }
    });
  }

  if (req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST']);
  if (!isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });

  try {
    const body = await readJson(req);
    const action = body.action;
    if (action === 'logout') {
      const state = await getUserSession(req, res);
      if (state.session) {
        try { await authRequest('logout', config, state.session.access_token, {}); } catch {}
      }
      clearSessionCookie(res);
      return sendJson(res, 200, { authenticated: false });
    }

    if (action === 'request_magic_link') {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || email.length > 254) {
        return sendJson(res, 400, { error: 'invalid_email' });
      }
      const redirectTo = getVerificationRedirectUrl(req);
      if (!redirectTo) return sendJson(res, 503, { error: 'auth_redirect_not_configured' });
      const response = await authRequest('otp?redirect_to=' + encodeURIComponent(redirectTo), config, null, {
        email,
        create_user: true
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => ({}));
        if (response.status === 429) return sendJson(res, 429, { error: 'email_rate_limited' });
        if (response.status === 400 && /redirect/i.test(String(failure.msg || failure.message || ''))) {
          return sendJson(res, 400, { error: 'auth_redirect_not_allowed' });
        }
        return sendJson(res, 502, { error: 'verification_email_not_sent' });
      }
      return sendJson(res, 202, { sent: true, message: 'verification_email_sent' });
    }

    if (action === 'verify_magic_link_session') {
      const accessToken = typeof body.access_token === 'string' ? body.access_token : '';
      const refreshToken = typeof body.refresh_token === 'string' ? body.refresh_token : '';
      if (accessToken.length < 20 || accessToken.length > 8192 ||
          refreshToken.length < 20 || refreshToken.length > 8192) {
        return sendJson(res, 400, { error: 'invalid_verification_session' });
      }
      const response = await authRequest('user', config, accessToken);
      if (!response.ok) return sendJson(res, 401, { error: 'email_verification_invalid_or_expired' });
      const user = await response.json().catch(() => ({}));
      if (!user || typeof user.id !== 'string' || !user.email_confirmed_at) {
        return sendJson(res, 403, { error: 'email_not_verified' });
      }
      setSessionCookie(res, {
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: Number(body.expires_in) || 3600,
        token_type: 'bearer'
      });
      return sendJson(res, 200, { authenticated: true });
    }

    return sendJson(res, 400, { error: 'invalid_action' });
  } catch (error) {
    return sendJson(res, error.statusCode || 400, { error: error.statusCode === 413 ? 'payload_too_large' : 'invalid_request' });
  }
};
