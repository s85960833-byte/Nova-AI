'use strict';

const assert = require('node:assert/strict');
const { createOpenAICompatibleProvider, createGeminiProvider, createProviderFromEnv } = require('../src/provider');

async function main() {
  assert.throws(() => createOpenAICompatibleProvider(), /provider_config_required/);
  assert.throws(() => createOpenAICompatibleProvider({ apiKey: '', model: 'm', endpoint: 'https://provider.example.test/v1/chat/completions' }), /provider_api_key_required/);
  assert.throws(() => createOpenAICompatibleProvider({ apiKey: 'test', model: 'm', endpoint: 'http://provider.example.test/v1/chat/completions' }), /provider_endpoint_must_be_https/);
  assert.throws(() => createOpenAICompatibleProvider({ apiKey: 'test', model: 'm', endpoint: 'https://user:pass@provider.example.test/v1/chat/completions' }), /provider_endpoint_must_be_https/);

  let captured = null;
  const provider = createOpenAICompatibleProvider({
    apiKey: 'unit-test-api-key',
    model: 'unit-test-model',
    endpoint: 'https://provider.example.test/v1/chat/completions'
  }, {
    timeoutMs: 5000,
    fetchImpl: async (url, options) => {
      captured = { url, options };
      return {
        ok: true,
        async json() { return { choices: [{ message: { content: 'Provider draft result' } }], usage: { prompt_tokens: 12, completion_tokens: 9 } }; }
      };
    }
  });
  const result = await provider.complete({
    messages: [{ role: 'system', content: 'safe rules' }, { role: 'user', content: 'synthetic sample' }],
    maxTokens: 1200,
    temperature: 0.1
  });
  assert.equal(result.output, 'Provider draft result');
  assert.equal(result.model, 'unit-test-model');
  assert.equal(result.promptTokens, 12);
  assert.equal(captured.url, 'https://provider.example.test/v1/chat/completions');
  assert.equal(captured.options.redirect, 'error');
  assert.equal(captured.options.headers.Authorization, 'Bearer unit-test-api-key');
  const requestBody = JSON.parse(captured.options.body);
  assert.equal(requestBody.model, 'unit-test-model');
  assert.equal(requestBody.stream, false);
  assert.equal(requestBody.max_tokens, 1200);

  const envProvider = createProviderFromEnv({
    OPSPILOT_CUSTOMER_MODEL_API_KEY: 'env-test-key',
    OPSPILOT_CUSTOMER_MODEL_NAME: 'env-test-model',
    OPSPILOT_CUSTOMER_MODEL_ENDPOINT: 'https://env-provider.example.test/v1/chat/completions'
  }, {
    fetchImpl: async () => ({ ok: true, async json() { return { choices: [{ message: { content: 'ok' } }] }; } })
  });
  assert.equal(envProvider.model, 'env-test-model');
  await assert.rejects(() => envProvider.complete({ messages: [] }), /provider_messages_invalid/);

  const failing = createOpenAICompatibleProvider({
    apiKey: 'unit-test-api-key',
    model: 'unit-test-model',
    endpoint: 'https://provider.example.test/v1/chat/completions'
  }, {
    fetchImpl: async () => ({ ok: false, async json() { return { error: 'secret provider detail' }; } })
  });
  await assert.rejects(() => failing.complete({
    messages: [{ role: 'system', content: 'safe' }, { role: 'user', content: 'input' }]
  }), /model_provider_request_failed/);

  assert.throws(() => createGeminiProvider(), /gemini_provider_config_required/);
  assert.throws(() => createGeminiProvider({ apiKey: '', model: 'gemini-test' }), /gemini_api_key_required/);
  assert.throws(() => createGeminiProvider({ apiKey: 'test-key', model: '../unsafe' }), /gemini_model_invalid/);

  let geminiCaptured = null;
  const geminiProvider = createGeminiProvider({
    apiKey: 'unit-test-gemini-key',
    model: 'gemini-test-model'
  }, {
    timeoutMs: 5000,
    fetchImpl: async (url, options) => {
      geminiCaptured = { url, options };
      return {
        ok: true,
        async json() {
          return {
            candidates: [{ content: { role: 'model', parts: [{ text: 'Gemini draft ' }, { text: 'result' }] } }],
            usageMetadata: { promptTokenCount: 18, candidatesTokenCount: 11 }
          };
        }
      };
    }
  });
  const geminiResult = await geminiProvider.complete({
    messages: [
      { role: 'system', content: 'Follow safe draft-only rules.' },
      { role: 'user', content: 'Review synthetic operational evidence.' },
      { role: 'assistant', content: 'The sample evidence is ready.' },
      { role: 'user', content: 'Prepare a draft, not an external action.' }
    ],
    maxTokens: 300,
    temperature: 0.1
  });
  assert.equal(geminiResult.output, 'Gemini draft result');
  assert.equal(geminiResult.model, 'gemini-test-model');
  assert.equal(geminiResult.promptTokens, 18);
  assert.equal(geminiResult.completionTokens, 11);
  assert.equal(geminiCaptured.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent');
  assert.equal(geminiCaptured.options.method, 'POST');
  assert.equal(geminiCaptured.options.redirect, 'error');
  assert.equal(geminiCaptured.options.headers['x-goog-api-key'], 'unit-test-gemini-key');
  assert.equal(geminiCaptured.options.headers.Authorization, undefined);
  assert.equal(geminiCaptured.options.body.includes('unit-test-gemini-key'), false);
  const geminiBody = JSON.parse(geminiCaptured.options.body);
  assert.equal(geminiBody.systemInstruction.parts[0].text, 'Follow safe draft-only rules.');
  assert.deepEqual(geminiBody.contents.map(item => item.role), ['user', 'model', 'user']);
  assert.equal(geminiBody.generationConfig.maxOutputTokens, 300);
  assert.equal(geminiBody.generationConfig.temperature, 0.1);

  const geminiEnvProvider = createProviderFromEnv({
    OPSPILOT_CUSTOMER_MODEL_PROVIDER: 'gemini',
    OPSPILOT_CUSTOMER_GEMINI_API_KEY: 'env-gemini-key',
    OPSPILOT_CUSTOMER_GEMINI_MODEL: 'gemini-env-test'
  }, {
    fetchImpl: async () => ({
      ok: true,
      async json() { return { candidates: [{ content: { parts: [{ text: 'env Gemini ok' }] } }] }; }
    })
  });
  assert.equal(geminiEnvProvider.model, 'gemini-env-test');
  assert.equal((await geminiEnvProvider.complete({
    messages: [{ role: 'system', content: 'safe' }, { role: 'user', content: 'synthetic' }]
  })).output, 'env Gemini ok');

  assert.throws(() => createProviderFromEnv({
    OPSPILOT_CUSTOMER_MODEL_PROVIDER: 'unknown-provider',
    OPSPILOT_CUSTOMER_MODEL_API_KEY: 'key',
    OPSPILOT_CUSTOMER_MODEL_NAME: 'model',
    OPSPILOT_CUSTOMER_MODEL_ENDPOINT: 'https://example.test/chat'
  }), /provider_type_unsupported/);

  const failingGemini = createGeminiProvider({
    apiKey: 'unit-test-gemini-key',
    model: 'gemini-test-model'
  }, {
    fetchImpl: async () => ({
      ok: false,
      async json() { return { error: { message: 'private provider failure detail' } }; }
    })
  });
  await assert.rejects(() => failingGemini.complete({
    messages: [{ role: 'system', content: 'safe' }, { role: 'user', content: 'synthetic' }]
  }), /gemini_provider_request_failed/);

  process.stdout.write('PASS customer provider adapter: HTTPS-only config, redirect rejection, server-side auth header, bounded request and generic provider errors.\n');
}

main().catch((error) => {
  process.stderr.write(String(error.stack || error) + '\n');
  process.exitCode = 1;
});
