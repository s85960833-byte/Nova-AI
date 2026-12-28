'use strict';

const assert = require('node:assert/strict');
const original = {
  NYLAS_API_KEY: process.env.NYLAS_API_KEY,
  NYLAS_GRANT_ID: process.env.NYLAS_GRANT_ID,
  NYLAS_OWNER_EMAIL: process.env.NYLAS_OWNER_EMAIL,
  NYLAS_API_URI: process.env.NYLAS_API_URI
};
const originalFetch = global.fetch;

const nylas = require('../server/api/core/nylas-email');

function restore() {
  for (const [key, value] of Object.entries(original)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  global.fetch = originalFetch;
}

async function main() {
  process.env.NYLAS_API_KEY = 'test-api-key';
  process.env.NYLAS_GRANT_ID = 'test-grant-id';
  process.env.NYLAS_OWNER_EMAIL = 'owner@example.test';
  delete process.env.NYLAS_API_URI;
  const config = nylas.getNylasConfig();
  assert.equal(config.apiUri, 'https://api.us.nylas.com');
  assert.equal(config.ownerEmail, 'owner@example.test');

  let requested;
  global.fetch = async (url, options) => {
    requested = { url: String(url), options };
    return new Response(JSON.stringify({
      data: [{
        id: 'message-1', subject: 'Test subject',
        from: [{ name: 'Sender', email: 'sender@example.test' }],
        date: 1700000000, snippet: 'Safe preview', unread: true
      }]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const messages = await nylas.listRecentMessages(config, 50);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].subject, 'Test subject');
  assert.match(requested.url, /\/v3\/grants\/test-grant-id\/messages\?limit=10$/);
  assert.equal(requested.options.headers.Authorization, 'Bearer test-api-key');

  assert.equal(nylas.validateSendRequest({ to: 'person@example.test', subject: 'Hi', body: 'Hello' }).error, 'explicit_send_confirmation_required');
  assert.equal(nylas.validateSendRequest({ confirm_send: true, to: 'bad', subject: 'Hi', body: 'Hello' }).error, 'valid_recipient_required');
  const send = nylas.validateSendRequest({ confirm_send: true, to: 'person@example.test', subject: 'Hi', body: 'Hello' });
  assert.equal(send.ok, true);
  assert.deepEqual(send.payload.to, [{ email: 'person@example.test' }]);

  let sentRequest;
  global.fetch = async (url, options) => {
    sentRequest = { url: String(url), options };
    return new Response(JSON.stringify({ data: { id: 'sent-1' } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const sent = await nylas.sendMessage(config, { confirm_send: true, to: 'person@example.test', subject: 'Hi', body: 'Hello' });
  assert.equal(sent.data.id, 'sent-1');
  assert.match(sentRequest.url, /\/v3\/grants\/test-grant-id\/messages\/send$/);
  assert.equal(sentRequest.options.method, 'POST');

  process.env.NYLAS_API_URI = 'http://api.us.nylas.com';
  assert.equal(nylas.getNylasConfig(), null, 'non-HTTPS API URI must fail closed');
  restore();
  process.stdout.write('PASS Nylas config validation, bounded message listing, explicit send confirmation, and server-side API authorization.\\n');
}

main().catch((error) => {
  restore();
  process.stderr.write(String(error.stack || error) + '\\n');
  process.exitCode = 1;
});
