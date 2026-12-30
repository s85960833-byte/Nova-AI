'use strict';

function getModelProviderConfig() {
  // Explicit provider-neutral configuration takes precedence when complete.
  const apiKey = String(process.env.OPS_PILOT_MODEL_API_KEY || '').trim();
  const model = String(process.env.OPS_PILOT_MODEL_NAME || '').trim();
  const rawBaseUrl = String(process.env.OPS_PILOT_MODEL_BASE_URL || '').trim();
  if (apiKey && model && rawBaseUrl) {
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

  // Gemini Developer API OpenAI-compatible endpoint. The key stays server-side.
  const geminiApiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!geminiApiKey) return null;
  // Stable default for the Gemini Developer API OpenAI-compatible endpoint.
  const geminiModel = String(process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();
  if (!/^[a-zA-Z0-9._-]{1,120}$/.test(geminiModel)) return null;
  return {
    apiKey: geminiApiKey,
    model: geminiModel,
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
  };
}

module.exports = { getModelProviderConfig };
