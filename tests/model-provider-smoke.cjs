'use strict';

const assert = require('node:assert/strict');
const ENV = [
  'OPS_PILOT_MODEL_API_KEY',
  'OPS_PILOT_MODEL_NAME',
  'OPS_PILOT_MODEL_BASE_URL',
  'GEMINI_API_KEY',
  'GEMINI_MODEL'
];
const original = Object.fromEntries(ENV.map((key) => [key, process.env[key]]));

function clearConfig() {
  for (const key of ENV) delete process.env[key];
}

function setConfig({ apiKey = 'test-only-not-a-real-secret', model = 'test-model', baseUrl = 'https://api.example.test' } = {}) {
  clearConfig();
  process.env.OPS_PILOT_MODEL_API_KEY = apiKey;
  process.env.OPS_PILOT_MODEL_NAME = model;
  process.env.OPS_PILOT_MODEL_BASE_URL = baseUrl;
}

try {
  const { getModelProviderConfig } = require('../server/api/core/model-provider');

  clearConfig();
  assert.equal(getModelProviderConfig(), null, 'missing configuration must fail closed');

  process.env.GEMINI_API_KEY = 'test-only-gemini-key';
  assert.deepEqual(getModelProviderConfig(), {
    apiKey: 'test-only-gemini-key',
    model: 'gemini-3.8-flash',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
  }, 'Gemini key alone selects the supported Gemini OpenAI-compatible endpoint and stable default model');

  process.env.GEMINI_MODEL = 'gemini-test-model';
  assert.equal(getModelProviderConfig().model, 'gemini-test-model', 'explicit Gemini model override is respected');
  process.env.GEMINI_MODEL = 'bad model name';
  assert.equal(getModelProviderConfig(), null, 'invalid Gemini model names fail closed');

  setConfig();
  assert.deepEqual(getModelProviderConfig(), {
    apiKey: 'test-only-not-a-real-secret',
    model: 'test-model',
    endpoint: 'https://api.example.test/v1/chat/completions'
  }, 'complete provider-neutral configuration takes precedence');
  setConfig({ baseUrl: 'https://api.example.test/v1/' });
  assert.equal(getModelProviderConfig().endpoint, 'https://api.example.test/v1/chat/completions',
    'base URL ending in /v1 gets only the chat-completions path appended');

  for (const baseUrl of [
    'http://api.example.test',
    'ftp://api.example.test',
    'https://user:pass@api.example.test',
    'https://api.example.test?token=secret',
    'https://api.example.test#fragment',
    'not-a-url'
  ]) {
    setConfig({ baseUrl });
    assert.equal(getModelProviderConfig(), null, 'unsafe or malformed base URL must fail closed: ' + baseUrl);
  }

  setConfig({ apiKey: '' });
  assert.equal(getModelProviderConfig(), null, 'missing provider key must fail closed');
  setConfig({ model: '  ' });
  assert.equal(getModelProviderConfig(), null, 'missing model name must fail closed');

  process.stdout.write('PASS model provider configuration, Gemini compatibility, and HTTPS endpoint guardrails.\\n');
} finally {
  for (const key of ENV) {
    if (original[key] === undefined) delete process.env[key];
    else process.env[key] = original[key];
  }
}
