'use strict';

const assert = require('node:assert/strict');
const { createOpenAICompatibleProvider, createProviderFromEnv } = require('../src/provider');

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

  process.stdout.write('PASS customer provider adapter: HTTPS-only config, redirect rejection, server-side auth header, bounded request and generic provider errors.\n');
}

main().catch((error) => {
  process.stderr.write(String(error.stack || error) + '\n');
  process.exitCode = 1;
});
