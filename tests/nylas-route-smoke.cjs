'use strict';

const assert = require('node:assert/strict');

let sessionState = { configured: true, user: { id: 'owner-1', email: 'owner@example.test' }, session: { access_token: 'session-token' } };
let grantOwner = 'owner@example.test';
let readCount = 0;
let grantLookupCount = 0;
let grantLookupError = null;
let sendCount = 0;

const authPath = require.resolve('../server/api/lib/auth');
require.cache[authPath] = {
  id: authPath, filename: authPath, loaded: true,
  exports: {
    getSupabaseConfig: () => null,
    getUserSession: async () => sessionState
  }
};

const nylasPath = require.resolve('../server/api/core/nylas-email');
require.cache[nylasPath] = {
  id: nylasPath, filename: nylasPath, loaded: true,
  exports: {
    getNylasConfig: () => ({ apiKey: 'test-only', grantId: 'grant-test' }),
    getGrantOwnerEmail: async () => { grantLookupCount += 1; if (grantLookupError) throw grantLookupError; return grantOwner; },
    listRecentMessages: async () => {
      readCount += 1;
      return [{ id: 'msg-1', subject: 'Sandbox test', from: [], date: 1700000000, snippet: 'safe', unread: true }];
    },
    sendMessage: async () => {
      sendCount += 1;
      return { data: { id: 'sent-test-1' } };
    }
  }
};

const handler = require('../api/gmail-messages');

function makeResponse() {
  return {
    statusCode: 0, headers: {}, body: '',
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(value) { this.body = value || ''; }
  };
}
function request(method, body, origin = 'https://preview.example', host = 'preview.example') {
  return {
    method,
    url: '/api/gmail-messages?provider=nylas',
    headers: { host, origin, 'x-forwarded-host': host },
    body
  };
}
async function invoke(req) {
  const res = makeResponse();
  await handler(req, res);
  return { status: res.statusCode, payload: res.body ? JSON.parse(res.body) : null };
}

async function main() {
  const previousSendEnabled = process.env.NYLAS_SEND_ENABLED;
  try {
    process.env.NYLAS_SEND_ENABLED = 'false';

    sessionState = { configured: true, user: null, session: null };
    let result = await invoke(request('GET'));
    assert.equal(result.status, 401);
    assert.equal(readCount, 0, 'unauthenticated requests must not read the mailbox');

    sessionState = { configured: true, user: { id: 'owner-1', email: 'owner@example.test' }, session: { access_token: 'session-token' } };
    result = await invoke(request('GET'));
    assert.equal(result.status, 200);
    assert.equal(result.payload.provider, 'nylas');
    assert.equal(result.payload.readOnly, true);
    assert.equal(result.payload.sendEnabled, false);
    assert.equal(result.payload.messages.length, 1);
    assert.equal(readCount, 1);

    grantOwner = 'different-owner@example.test';
    result = await invoke(request('GET'));
    assert.equal(result.status, 403);
    assert.equal(result.payload.error, 'nylas_owner_only');
    assert.equal(readCount, 1, 'a mismatched owner must not read mailbox messages');
    grantOwner = 'owner@example.test';

    grantLookupError = Object.assign(new Error('nylas_grant_invalid'), { status: 409 });
    result = await invoke(request('GET'));
    assert.equal(result.status, 409);
    assert.equal(result.payload.error, 'nylas_grant_invalid');
    assert.equal(readCount, 1, 'an invalid/expired grant must not read mailbox messages');
    grantLookupError = null;

    const ownerLookupsBeforeCrossOrigin = grantLookupCount;
    result = await invoke(request('POST', { confirm_send: true }, 'https://evil.example', 'preview.example'));
    assert.equal(result.status, 403);
    assert.equal(result.payload.error, 'same_origin_required');
    assert.equal(grantLookupCount, ownerLookupsBeforeCrossOrigin, 'cross-origin posts must be rejected before contacting Nylas');
    assert.equal(sendCount, 0, 'cross-origin posts must not send');

    result = await invoke(request('POST', { confirm_send: true }));
    assert.equal(result.status, 403);
    assert.equal(result.payload.error, 'nylas_send_disabled');
    assert.equal(sendCount, 0, 'server-disabled send must not call Nylas');

    process.env.NYLAS_SEND_ENABLED = 'true';
    result = await invoke(request('POST', { confirm_send: true, to: 'person@example.test', subject: 'Test', body: 'Approved test' }));
    assert.equal(result.status, 200);
    assert.equal(result.payload.sent, true);
    assert.equal(result.payload.messageId, 'sent-test-1');
    assert.equal(sendCount, 1);

    result = await invoke(request('DELETE'));
    assert.equal(result.status, 405);
    const fs = require('node:fs');
    const path = require('node:path');
    const workspace = fs.readFileSync(path.join(__dirname, '..', 'ops-pilot-workspace.html'), 'utf8');
    for (const id of ['nylas-to', 'nylas-subject', 'nylas-body', 'nylas-confirm-send', 'nylas-send']) {
      assert.match(workspace, new RegExp('id="' + id + '"[^>]*disabled'), id + ' must start disabled');
    }
    assert.ok(workspace.includes('setNylasSendEnabled(d.sendEnabled===true)'), 'UI send controls must follow the server send flag');
    assert.doesNotMatch(workspace, /NYLAS_API_KEY|Bearer\s+|api\.(?:us|eu)\.nylas\.com/i, 'Nylas secrets and provider API origins must stay server-side');
    process.stdout.write('PASS Nylas route authentication, owner isolation, invalid-grant rejection, read-only response, early same-origin rejection, disabled-send enforcement, explicit send path, method restrictions, disabled-by-default UI, and frontend secret-isolation checks.\n');
  } finally {
    if (previousSendEnabled === undefined) delete process.env.NYLAS_SEND_ENABLED;
    else process.env.NYLAS_SEND_ENABLED = previousSendEnabled;
  }
}

main().catch((error) => {
  process.stderr.write(String(error.stack || error) + '\n');
  process.exitCode = 1;
});
