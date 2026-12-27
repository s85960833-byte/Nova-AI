'use strict';

function getModelProviderConfig() {
  const apiKey = String(process.env.OPS_PILOT_MODEL_API_KEY || '').trim();
  const model = String(process.env.OPS_PILOT_MODEL_NAME || '').trim();
  const rawBaseUrl = String(process.env.OPS_PILOT_MODEL_BASE_URL || '').trim();
  if (!apiKey || !model || !rawBaseUrl) return null;
  try {
    const url = new URL(rawBaseUrl);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null;
    const basePath = url.pathname.replace(/[/]+$/, '');
    url.pathname = basePath.endsWith('/v1') ? basePath + '/chat/completions' : basePath + '/v1/chat/completions';
    return { apiKey, model, endpoint: url.toString() };
  } catch {
    return null;
  }
}

module.exports = { getModelProviderConfig };
