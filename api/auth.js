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

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        password.length < 10 || password.length > 128) {
      return sendJson(res, 400, { error: 'invalid_credentials_format' });
    }

    if (action === 'signup') {
      const response = await authRequest('signup', config, null, { email, password });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) return sendJson(res, 400, { error: 'signup_not_completed' });
      if (result.access_token && result.refresh_token) {
        setSessionCookie(res, result);
        return sendJson(res, 201, { authenticated: true, message: 'account_created' });
      }
      return sendJson(res, 202, { authenticated: false, message: 'email_confirmation_required' });
    }

    if (action === 'login') {
      const response = await authRequest('token?grant_type=password', config, null, { email, password });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.access_token || !result.refresh_token) {
        return sendJson(res, 401, { error: 'login_failed' });
      }
      setSessionCookie(res, result);
      return sendJson(res, 200, { authenticated: true });
    }

    return sendJson(res, 400, { error: 'invalid_action' });
  } catch (error) {
    return sendJson(res, error.statusCode || 400, { error: error.statusCode === 413 ? 'payload_too_large' : 'invalid_request' });
  }
};
