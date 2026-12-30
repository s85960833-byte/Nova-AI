'use strict';

const {
  clearSessionCookie,
  readSessionCookie,
  sendJson,
  setSessionCookie
} = require('./http');

function getSupabaseConfig() {
  const url = String(process.env.NOVA_SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.NOVA_SUPABASE_ANON_KEY || '';
  if (!url || !key) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return { url, key };
}

async function authRequest(path, config, accessToken, body) {
  const headers = { apikey: config.key, 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = 'Bearer ' + accessToken;
  return fetch(config.url + '/auth/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'error',
    signal: AbortSignal.timeout(10000)
  });
}

async function getUserSession(req, res) {
  const config = getSupabaseConfig();
  if (!config) return { configured: false, session: null, user: null };

  let session = readSessionCookie(req);
  if (!session) return { configured: true, session: null, user: null };

  let response;
  try {
    response = await authRequest('user', config, session.access_token);
    if (response.status === 401 && session.refresh_token) {
      const refreshed = await authRequest('token?grant_type=refresh_token', config, null, {
        refresh_token: session.refresh_token
      });
      if (!refreshed.ok) {
        clearSessionCookie(res);
        return { configured: true, session: null, user: null };
      }
      session = await refreshed.json();
      if (!session.access_token || !session.refresh_token) {
        clearSessionCookie(res);
        return { configured: true, session: null, user: null };
      }
      setSessionCookie(res, session);
      response = await authRequest('user', config, session.access_token);
    }
    if (!response.ok) {
      clearSessionCookie(res);
      return { configured: true, session: null, user: null };
    }
    const user = await response.json();
    if (!user || typeof user.id !== 'string') {
      clearSessionCookie(res);
      return { configured: true, session: null, user: null };
    }
    return { configured: true, session, user };
  } catch {
    return { configured: true, session: null, user: null };
  }
}

function requireConfigured(res) {
  const config = getSupabaseConfig();
  if (!config) {
    sendJson(res, 503, { error: 'service_not_configured' });
    return null;
  }
  return config;
}

module.exports = { authRequest, getSupabaseConfig, getUserSession, requireConfigured };
