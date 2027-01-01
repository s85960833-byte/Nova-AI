'use strict';

function validateProviderConfig(config) {
  if (!config || typeof config !== 'object') throw new TypeError('provider_config_required');
  const apiKey = typeof config.apiKey === 'string' ? config.apiKey.trim() : '';
  const model = typeof config.model === 'string' ? config.model.trim() : '';
  const endpoint = typeof config.endpoint === 'string' ? config.endpoint.trim() : '';
  if (!apiKey) throw new TypeError('provider_api_key_required');
  if (!model || model.length > 120) throw new TypeError('provider_model_required');
  if (!endpoint || endpoint.length > 2048) throw new TypeError('provider_endpoint_required');
  let parsed;
  try { parsed = new URL(endpoint); } catch { throw new TypeError('provider_endpoint_invalid'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new TypeError('provider_endpoint_must_be_https_without_credentials_or_query');
  }
  return { apiKey, model, endpoint: parsed.toString() };
}

function createOpenAICompatibleProvider(config, options = {}) {
  const safe = validateProviderConfig(config);
  const fetchImpl = options.fetchImpl || global.fetch;
  if (typeof fetchImpl !== 'function') throw new TypeError('fetch_implementation_required');
  const timeoutMs = Number.isInteger(options.timeoutMs) ? options.timeoutMs : 45000;
  if (timeoutMs < 1000 || timeoutMs > 120000) throw new RangeError('provider_timeout_out_of_range');

  return Object.freeze({
    model: safe.model,
    async complete(request = {}) {
      if (!Array.isArray(request.messages) || request.messages.length < 2 || request.messages.length > 10) {
        throw new TypeError('provider_messages_invalid');
      }
      const maxTokens = Number.isInteger(request.maxTokens) ? Math.min(Math.max(request.maxTokens, 100), 4000) : 1800;
      const temperature = Number.isFinite(request.temperature) ? Math.min(Math.max(request.temperature, 0), 1) : 0.2;
      let response;
      try {
        response = await fetchImpl(safe.endpoint, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + safe.apiKey, 'Content-Type': 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs),
          body: JSON.stringify({ model: safe.model, messages: request.messages, max_tokens: maxTokens, temperature, stream: false })
        });
      } catch {
        throw new Error('model_provider_unavailable');
      }
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error('model_provider_request_failed');
      const output = payload && payload.choices && payload.choices[0] && payload.choices[0].message && payload.choices[0].message.content;
      if (typeof output !== 'string' || !output.trim()) throw new Error('model_provider_empty_output');
      if (output.length > 24000) throw new RangeError('model_provider_output_too_large');
      const usage = payload.usage || {};
      return Object.freeze({
        output: output.slice(0, 20000),
        model: safe.model,
        promptTokens: Number.isInteger(usage.prompt_tokens) ? usage.prompt_tokens : null,
        completionTokens: Number.isInteger(usage.completion_tokens) ? usage.completion_tokens : null
      });
    }
  });
}

function validateGeminiProviderConfig(config) {
  if (!config || typeof config !== 'object') throw new TypeError('gemini_provider_config_required');
  const apiKey = typeof config.apiKey === 'string' ? config.apiKey.trim() : '';
  const model = typeof config.model === 'string' ? config.model.trim() : '';
  if (!apiKey) throw new TypeError('gemini_api_key_required');
  if (!model || model.length > 120 || !/^[A-Za-z0-9._-]+$/.test(model)) {
    throw new TypeError('gemini_model_invalid');
  }
  return { apiKey, model };
}

function createGeminiProvider(config, options = {}) {
  const safe = validateGeminiProviderConfig(config);
  const fetchImpl = options.fetchImpl || global.fetch;
  if (typeof fetchImpl !== 'function') throw new TypeError('fetch_implementation_required');
  const timeoutMs = Number.isInteger(options.timeoutMs) ? options.timeoutMs : 45000;
  if (timeoutMs < 1000 || timeoutMs > 120000) throw new RangeError('provider_timeout_out_of_range');
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(safe.model) + ':generateContent';

  return Object.freeze({
    model: safe.model,
    async complete(request = {}) {
      if (!Array.isArray(request.messages) || request.messages.length < 2 || request.messages.length > 10) {
        throw new TypeError('provider_messages_invalid');
      }
      const systemParts = [];
      const contents = [];
      for (const message of request.messages) {
        if (!message || typeof message.content !== 'string' || !message.content.trim()) {
          throw new TypeError('provider_message_invalid');
        }
        if (message.role === 'system') {
          systemParts.push(message.content);
        } else if (message.role === 'user' || message.role === 'assistant') {
          contents.push({
            role: message.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: message.content }]
          });
        } else {
          throw new TypeError('provider_message_role_invalid');
        }
      }
      if (!contents.length || contents[0].role !== 'user') throw new TypeError('provider_messages_invalid');
      const maxOutputTokens = Number.isInteger(request.maxTokens)
        ? Math.min(Math.max(request.maxTokens, 100), 4000)
        : 1800;
      const temperature = Number.isFinite(request.temperature)
        ? Math.min(Math.max(request.temperature, 0), 1)
        : 0.2;
      const body = {
        contents,
        generationConfig: { maxOutputTokens, temperature }
      };
      if (systemParts.length) {
        body.systemInstruction = { parts: [{ text: systemParts.join('\n\n') }] };
      }

      let response;
      try {
        response = await fetchImpl(endpoint, {
          method: 'POST',
          headers: { 'x-goog-api-key': safe.apiKey, 'Content-Type': 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs),
          body: JSON.stringify(body)
        });
      } catch {
        throw new Error('gemini_provider_unavailable');
      }
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error('gemini_provider_request_failed');
      const parts = payload && payload.candidates && payload.candidates[0] &&
        payload.candidates[0].content && payload.candidates[0].content.parts;
      const output = Array.isArray(parts)
        ? parts.filter(part => part && typeof part.text === 'string').map(part => part.text).join('\n').trim()
        : '';
      if (!output) throw new Error('gemini_provider_empty_output');
      if (output.length > 24000) throw new RangeError('gemini_provider_output_too_large');
      const usage = payload.usageMetadata || {};
      return Object.freeze({
        output: output.slice(0, 20000),
        model: safe.model,
        promptTokens: Number.isInteger(usage.promptTokenCount) ? usage.promptTokenCount : null,
        completionTokens: Number.isInteger(usage.candidatesTokenCount) ? usage.candidatesTokenCount : null
      });
    }
  });
}

function createGeminiProviderFromEnv(env = process.env, options = {}) {
  return createGeminiProvider({
    apiKey: env.OPSPILOT_CUSTOMER_GEMINI_API_KEY,
    model: env.OPSPILOT_CUSTOMER_GEMINI_MODEL
  }, options);
}

function createProviderFromEnv(env = process.env, options = {}) {
  const providerType = typeof env.OPSPILOT_CUSTOMER_MODEL_PROVIDER === 'string'
    ? env.OPSPILOT_CUSTOMER_MODEL_PROVIDER.trim().toLowerCase()
    : 'openai-compatible';
  if (providerType === 'gemini') return createGeminiProviderFromEnv(env, options);
  if (providerType !== 'openai-compatible') throw new TypeError('provider_type_unsupported');
  return createOpenAICompatibleProvider({
    apiKey: env.OPSPILOT_CUSTOMER_MODEL_API_KEY,
    model: env.OPSPILOT_CUSTOMER_MODEL_NAME,
    endpoint: env.OPSPILOT_CUSTOMER_MODEL_ENDPOINT
  }, options);
}

module.exports = {
  createOpenAICompatibleProvider,
  createGeminiProvider,
  createGeminiProviderFromEnv,
  createProviderFromEnv,
  validateProviderConfig,
  validateGeminiProviderConfig
};
