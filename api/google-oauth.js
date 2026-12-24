'use strict';

const crypto = require('node:crypto');
const { getUserSession } = require('./lib/auth');
const { sendJson, methodNotAllowed, isSameOrigin } = require('./lib/http');
const { buildAuthorizationUrl, getOAuthConfig, randomToken, setOAuthCookie } = require('./core/google-oauth');

module.exports = async function googleOAuth(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  if (!isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });
  const config = getOAuthConfig();
  if (!config) return sendJson(res, 503, { error: 'google_oauth_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });
  const nonce = randomToken();
  const verifier = randomToken(48);
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  setOAuthCookie(res, Buffer.from(JSON.stringify({ nonce, verifier, owner: state.user.id, created: Date.now() })).toString('base64url'));
  res.statusCode = 302;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', buildAuthorizationUrl(config, nonce, challenge));
  res.end();
};