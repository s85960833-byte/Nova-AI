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

function getMagicLinkRedirect(req) {
  const redirectsRaw = String(process.env.OPS_PILOT_AUTH_REDIRECT_URLS || '').trim();
  if (redirectsRaw) {
    let redirects;
    try {
      redirects = JSON.parse(redirectsRaw);
    } catch {
      return null;
    }
    if (!redirects || typeof redirects !== 'object' || Array.isArray(redirects)) return null;

    // Only an exact hostname explicitly named in server-side configuration can
    // select a callback. Never derive a redirect URL from Origin or Forwarded.
    const rawHost = String(req.headers.host || '').trim().toLowerCase();
    if (!/^[a-z0-9.-]+$/.test(rawHost)) return null;
    const host = rawHost;
    if (!Object.prototype.hasOwnProperty.call(redirects, host)) return null;

    const configured = redirects[host];
    if (typeof configured !== 'string' || !configured.trim()) return null;
    try {
      const redirect = new URL(configured.trim());
      if (redirect.protocol !== 'https:' ||
          redirect.hostname.toLowerCase() !== host ||
          redirect.port ||
          redirect.username ||
          redirect.password ||
          redirect.pathname !== '/ops-pilot.html' ||
          redirect.search ||
          redirect.hash) return null;
      return redirect.toString();
    } catch {
      return null;
    }
  }

  // Backward-compatible single callback for customer-owned installs and older
  // deployments. It remains an explicit server-side value, never Origin-derived.
  const configuredRedirect = String(process.env.OPS_PILOT_AUTH_REDIRECT_URL || '').trim();
  if (!configuredRedirect) return null;
  try {
    const redirect = new URL(configuredRedirect);
    if ((redirect.protocol !== 'https:' && redirect.hostname !== 'localhost') ||
        redirect.username ||
        redirect.password ||
        redirect.pathname !== '/ops-pilot.html' ||
        redirect.search ||
        redirect.hash) return null;
    return redirect.toString();
  } catch {
    return null;
  }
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
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        return sendJson(res, 400, { error: 'invalid_email_format' });
      }
      // Never derive a magic-link destination from the incoming Origin header.
      // Multi-Preview deployments may configure an exact hostname-to-callback map.
      const redirectTo = getMagicLinkRedirect(req);
      if (!redirectTo) {
        return sendJson(res, 503, { error: 'auth_redirect_not_configured' });
      }
      const response = await authRequest(
        'otp?redirect_to=' + encodeURIComponent(redirectTo),
        config,
        null,
        { email, create_user: true }
      );
      if (!response.ok) {
        const upstream = await response.clone().json().catch(() => ({}));
        const upstreamCode = String(upstream.error_code || upstream.code || upstream.msg || upstream.message || '').toLowerCase();
        if (response.status === 429 || upstreamCode.includes('rate_limit')) {
          return sendJson(res, 429, { error: 'email_rate_limited' });
        }
        if (/redirect.*not[_ ]allowed/.test(upstreamCode)) {
          return sendJson(res, 503, { error: 'auth_redirect_not_allowed' });
        }
        if (upstreamCode.includes('email_address_not_authorized')) {
          return sendJson(res, 503, { error: 'email_provider_restricted' });
        }
        if (upstreamCode.includes('smtp') || upstreamCode.includes('email_provider')) {
          return sendJson(res, 503, { error: 'email_delivery_not_configured' });
        }
        return sendJson(res, 400, { error: 'email_sign_in_unavailable' });
      }
      return sendJson(res, 202, { sent: true, message: 'check_email_for_sign_in_link' });
    }

    if (action === 'verify_magic_link_session') {
      const accessToken = typeof body.access_token === 'string' ? body.access_token : '';
      const refreshToken = typeof body.refresh_token === 'string' ? body.refresh_token : '';
      if (accessToken.length < 20 || accessToken.length > 8192 ||
          refreshToken.length < 10 || refreshToken.length > 2048) {
        return sendJson(res, 400, { error: 'invalid_sign_in_session' });
      }
      const response = await authRequest('user', config, accessToken, null);
      const user = response.ok ? await response.json().catch(() => null) : null;
      if (!user || typeof user.id !== 'string' || typeof user.email !== 'string') {
        return sendJson(res, 401, { error: 'magic_link_invalid_or_expired' });
      }
      // A valid access token alone is not enough: only a confirmed email may
      // be exchanged for the application session cookie.
      if (!user.email_confirmed_at) {
        return sendJson(res, 403, { error: 'email_not_verified' });
      }
      setSessionCookie(res, { access_token: accessToken, refresh_token: refreshToken });
      return sendJson(res, 200, {
        authenticated: true,
        user: { id: user.id, email: user.email }
      });
    }

    return sendJson(res, 400, { error: 'invalid_action' });
  } catch (error) {
    return sendJson(res, error.statusCode || 400, {
      error: error.statusCode === 413 ? 'payload_too_large' : 'invalid_request'
    });
  }
};
