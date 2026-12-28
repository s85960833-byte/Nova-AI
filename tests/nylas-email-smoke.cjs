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
  try {
    process.env.NYLAS_API_KEY = 'test-api-key';
    process.env.NYLAS_GRANT_ID = 'test-grant-id';
    delete process.env.NYLAS_OWNER_EMAIL;
    delete process.env.NYLAS_API_URI;
    const config = nylas.getNylasConfig();
    assert.equal(config.apiUri, 'https://api.us.nylas.com');
    assert.equal(config.ownerEmail, '');

    let grantRequest;
    let messageRequest;
    let sentRequest;
    let grantHttpStatus = 200;
    let grantStatus = 'valid';
    global.fetch = async (url, options) => {
      const target = String(url);
      if (target.endsWith('/v3/grants/test-grant-id')) {
        grantRequest = { url: target, options };
        if (grantHttpStatus !== 200) {
          return new Response(JSON.stringify({ error: 'grant_request_failed' }), {
            status: grantHttpStatus, headers: { 'Content-Type': 'application/json' }
          });
        }
        return new Response(JSON.stringify({
          data: { id: 'test-grant-id', email: 'Owner@Example.Test', grant_status: grantStatus }
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (target.endsWith('/messages?limit=10')) {
        messageRequest = { url: target, options };
        return new Response(JSON.stringify({
          data: [{
            id: 'message-1', subject: 'Test subject',
            from: [{ name: 'Sender', email: 'sender@example.test' }],
            date: 1700000000, snippet: 'Safe preview', unread: true
          }]
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (target.endsWith('/messages/send')) {
        sentRequest = { url: target, options };
        return new Response(JSON.stringify({ data: { id: 'sent-1' } }), {
          status: 200, headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response(JSON.stringify({ error: 'unexpected_test_request' }), {
        status: 404, headers: { 'Content-Type': 'application/json' }
      });
    };

    const ownerEmail = await nylas.getGrantOwnerEmail(config);
    assert.equal(ownerEmail, 'owner@example.test');
    assert.equal(grantRequest.options.headers.Authorization, 'Bearer test-api-key');
    assert.equal(grantRequest.options.redirect, 'error', 'Nylas requests must not follow redirects with the API key');

    grantStatus = 'invalid';
    await assert.rejects(
      () => nylas.getGrantOwnerEmail(config),
      (error) => error.message === 'nylas_grant_invalid' && error.status === 409
    );
    grantStatus = 'valid';

    for (const status of [401, 404]) {
      grantHttpStatus = status;
      await assert.rejects(
        () => nylas.getGrantOwnerEmail(config),
        (error) => error.message === 'nylas_request_failed' && error.status === status
      );
    }
    grantHttpStatus = 200;

    process.env.NYLAS_OWNER_EMAIL = 'someone-else@example.test';
    const pinnedConfig = nylas.getNylasConfig();
    await assert.rejects(
      () => nylas.getGrantOwnerEmail(pinnedConfig),
      (error) => error.message === 'nylas_owner_mismatch'
    );
    delete process.env.NYLAS_OWNER_EMAIL;

    const messages = await nylas.listRecentMessages(config, 50);
    assert.equal(messages.length, 1);
    assert.equal(messages[0].subject, 'Test subject');
    assert.match(messageRequest.url, /\/v3\/grants\/test-grant-id\/messages\?limit=10$/);
    assert.equal(messageRequest.options.headers.Authorization, 'Bearer test-api-key');

    assert.equal(nylas.validateSendRequest({ to: 'person@example.test', subject: 'Hi', body: 'Hello' }).error, 'explicit_send_confirmation_required');
    assert.equal(nylas.validateSendRequest({ confirm_send: true, to: 'bad', subject: 'Hi', body: 'Hello' }).error, 'valid_recipient_required');
    const send = nylas.validateSendRequest({ confirm_send: true, to: 'person@example.test', subject: 'Hi', body: 'Hello' });
    assert.equal(send.ok, true);
    assert.deepEqual(send.payload.to, [{ email: 'person@example.test' }]);

    const sent = await nylas.sendMessage(config, {
      confirm_send: true, to: 'person@example.test', subject: 'Hi', body: 'Hello'
    });
    assert.equal(sent.data.id, 'sent-1');
    assert.match(sentRequest.url, /\/v3\/grants\/test-grant-id\/messages\/send$/);
    assert.equal(sentRequest.options.method, 'POST');

    const rejectedUris = [
      'http://api.us.nylas.com',
      'https://api.us.nylas.com:8443',
      'https://api.us.nylas.com/proxy',
      'https://user@api.us.nylas.com',
      'https://api.us.nylas.com?debug=1',
      'https://api.us.nylas.com#fragment',
      'https://api.attacker.example'
    ];
    for (const uri of rejectedUris) {
      process.env.NYLAS_API_URI = uri;
      assert.equal(nylas.getNylasConfig(), null, 'untrusted Nylas API URI must fail closed: ' + uri);
    }
    process.env.NYLAS_API_URI = 'https://api.eu.nylas.com';
    assert.equal(nylas.getNylasConfig().apiUri, 'https://api.eu.nylas.com', 'official EU endpoint must remain supported');
    process.stdout.write('PASS Nylas configuration, grant-derived owner validation, bounded message listing, explicit send confirmation, and server-side API authorization.\n');
  } finally {
    restore();
  }
}

main().catch((error) => {
  process.stderr.write(String(error.stack || error) + '\n');
  process.exitCode = 1;
});
