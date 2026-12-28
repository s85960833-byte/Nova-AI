'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const originalFetch = global.fetch;
let currentUser = { id: 'owner-1', email: 'owner@example.test' };
const originalEnv = {
  NOVA_SUPABASE_URL: process.env.NOVA_SUPABASE_URL,
  NOVA_SUPABASE_ANON_KEY: process.env.NOVA_SUPABASE_ANON_KEY,
  OPS_PILOT_MODEL_API_KEY: process.env.OPS_PILOT_MODEL_API_KEY,
  OPS_PILOT_MODEL_BASE_URL: process.env.OPS_PILOT_MODEL_BASE_URL,
  OPS_PILOT_MODEL_NAME: process.env.OPS_PILOT_MODEL_NAME,
  OPS_PILOT_DATA_ENCRYPTION_KEY: process.env.OPS_PILOT_DATA_ENCRYPTION_KEY
};

process.env.NOVA_SUPABASE_URL = 'https://project.example.supabase.co';
process.env.NOVA_SUPABASE_ANON_KEY = 'test-anon-key';
process.env.OPS_PILOT_MODEL_API_KEY = 'test-model-key';
process.env.OPS_PILOT_MODEL_BASE_URL = 'https://api.example-provider.com/v1';
process.env.OPS_PILOT_MODEL_NAME = 'test-model';
process.env.OPS_PILOT_DATA_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64url');
const { decryptText, encryptText } = require('../server/api/core/data-encryption');

function response(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function request(method, body, url) {
  return {
    method,
    url: url || '/api/test',
    headers: {
      host: 'nova.example',
      origin: 'https://nova.example',
      cookie: 'NOVA_SESSION=' + Buffer.from(JSON.stringify({
        access_token: 'test-access-token',
        refresh_token: 'test-refresh-token'
      })).toString('base64url'),
      'content-length': String(Buffer.byteLength(JSON.stringify(body || {})))
    },
    body: body || {}
  };
}

async function invoke(handler, method, body, fetchMock, url) {
  global.fetch = fetchMock;
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(value) { this.body = value || ''; }
  };
  await handler(request(method, body, url), res);
  return { status: res.statusCode, headers: res.headers, body: JSON.parse(res.body || '{}') };
}

function authFetch(url) {
  if (url.includes('/auth/v1/user')) return response(200, currentUser);
  throw new Error('Unexpected fetch URL: ' + url);
}

async function main() {
  const specialistRun = require('../api/specialist-run');
  const agentRun = require('../api/agent-run');
  const approvals = require('../api/approvals');
  const approvalId = '00000000-0000-4000-8000-000000000001';
  const tenantId = '00000000-0000-4000-8000-000000000010';
  let modelRequest;
  let savedRun;

  let result = await invoke(specialistRun, 'POST', {
    agent_id: 'opspilot',
    input: 'Summarize the supplied sample inbox item.',
    context: { source: 'test fixture' }
  }, async (url, options = {}) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/rpc/ops_pilot_consume_run_quota')) return response(200, true);
    if (url === 'https://api.example-provider.com/v1/chat/completions') {
      modelRequest = JSON.parse(options.body);
      return response(200, {
        choices: [{ message: { content: 'Priority: normal. Draft: review before sending.' } }],
        usage: { prompt_tokens: 21, completion_tokens: 12 }
      });
    }
    if (url.includes('/rest/v1/ops_pilot_specialist_runs')) {
      savedRun = JSON.parse(options.body);
      return response(201, [{
        id: 'run-1', agent_id: savedRun.agent_id, output: savedRun.output,
        model: savedRun.model, prompt_tokens: savedRun.prompt_tokens,
        completion_tokens: savedRun.completion_tokens, created_at: new Date().toISOString()
      }]);
    }
    throw new Error('Unexpected fetch URL: ' + url);
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.humanReviewRequired, true);
  assert.equal(result.body.externalActionsPerformed, false);
  assert.equal(savedRun.agent_id, 'opspilot');
  assert.equal(decryptText(savedRun.input), 'Summarize the supplied sample inbox item.');
  assert.equal(decryptText(savedRun.output), 'Priority: normal. Draft: review before sending.');
  assert.equal(result.body.run.output, 'Priority: normal. Draft: review before sending.');
  assert.equal(savedRun.prompt_tokens, 21);
  assert.match(modelRequest.messages[0].content, /Do not perform external actions/);

  let modelCalled = false;
  result = await invoke(specialistRun, 'POST', {
    agent_id: 'unknown', input: 'This should not reach the model.'
  }, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    modelCalled = true;
    throw new Error('Model must not be called for invalid agent');
  });
  assert.equal(result.status, 400);
  assert.equal(result.body.error, 'invalid_agent_id');
  assert.equal(modelCalled, false);

  let limitedModelCalled = false;
  result = await invoke(specialistRun, 'POST', {
    agent_id: 'opspilot', input: 'Valid prompt.'
  }, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/rpc/ops_pilot_consume_run_quota')) return response(200, false);
    limitedModelCalled = true;
    throw new Error('Model must not be called after quota is exhausted');
  });
  assert.equal(result.status, 429);
  assert.equal(result.body.error, 'run_limit_reached');
  assert.equal(limitedModelCalled, false);

  result = await invoke(specialistRun, 'POST', {
    agent_id: 'opspilot', input: 'Valid prompt.'
  }, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/rpc/ops_pilot_consume_run_quota')) return response(200, true);
    if (url === 'https://api.example-provider.com/v1/chat/completions') return response(429, { error: 'rate_limited' });
    throw new Error('Unexpected fetch URL: ' + url);
  });
  assert.equal(result.status, 502);
  assert.equal(result.body.error, 'model_request_failed');

  let approvalPayload;
  let auditEndpointCalled = false;
  result = await invoke(approvals, 'POST', {
    agent_id: 'opspilot', action: 'send_email', payload: 'Email action is not part of OpsPilot.'
  }, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    throw new Error('Unexpected fetch URL: ' + url);
  });
  assert.equal(result.status, 400);
  result = await invoke(approvals, 'POST', {
    tenant_id: tenantId,
    agent_id: 'opspilot',
    action: 'restart_service',
    payload: 'Restart request for approval.'
  }, async (url, options = {}) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_tenants?')) return response(200, [{ id: tenantId, status: 'active' }]);
    if (url.includes('/rest/v1/ops_pilot_tenant_memberships?')) return response(200, [{ role: 'owner' }]);
    if (url.includes('/rest/v1/ops_pilot_approvals')) {
      approvalPayload = JSON.parse(options.body);
      return response(201, [{
        id: approvalId, agent_id: approvalPayload.agent_id, action: approvalPayload.action,
        payload_sha256: approvalPayload.payload_sha256, status: 'pending', payload_ciphertext: approvalPayload.payload_ciphertext, expires_at: approvalPayload.expires_at, created_at: new Date().toISOString()
      }]);
    }
    if (url.includes('/rest/v1/ops_pilot_audit_events')) { auditEndpointCalled = true; throw new Error('Audit writes must be database-triggered'); }
    throw new Error('Unexpected fetch URL: ' + url);
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.externalActionPerformed, false);
  assert.equal(approvalPayload.payload_sha256, crypto.createHash('sha256').update('Restart request for approval.').digest('hex'));
  assert.equal(decryptText(approvalPayload.payload_ciphertext), 'Restart request for approval.');
  assert.equal(result.body.approval.payload, 'Restart request for approval.');
  assert.equal(Object.hasOwn(approvalPayload, 'payload'), false);
  assert.equal(auditEndpointCalled, false);

  result = await invoke(approvals, 'GET', {}, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_tenants?')) return response(200, [{ id: tenantId, status: 'active' }]);
    if (url.includes('/rest/v1/ops_pilot_tenant_memberships?')) return response(200, [{ role: currentUser.id === 'manager-1' ? 'manager' : 'owner' }]);
    if (url.includes('/rest/v1/ops_pilot_approvals')) return response(200, [{
      id: approvalId, tenant_id: tenantId, signoffs: [], agent_id: 'opspilot', action: 'restart_service',
      payload_sha256: approvalPayload.payload_sha256,
      payload_ciphertext: approvalPayload.payload_ciphertext,
      status: 'pending', expires_at: approvalPayload.expires_at,
      created_at: new Date().toISOString()
    }]);
    throw new Error('Unexpected fetch URL: ' + url);
  }, '/api/approvals?tenant_id=' + tenantId);
  assert.equal(result.status, 200);
  assert.equal(result.body.approvals[0].payload, 'Restart request for approval.');
  assert.deepEqual(result.body.approvals[0].signoffs, []);

  result = await invoke(approvals, 'GET', {}, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_approvals')) return response(200, [{
      id: approvalId, agent_id: 'opspilot', action: 'restart_service',
      payload_sha256: crypto.createHash('sha256').update('different payload').digest('hex'),
      payload_ciphertext: approvalPayload.payload_ciphertext,
      status: 'pending', expires_at: approvalPayload.expires_at,
      created_at: new Date().toISOString()
    }]);
    throw new Error('Unexpected fetch URL: ' + url);
  });
  assert.equal(result.status, 502);
  assert.equal(result.body.error, 'approval_request_failed');

  let signoffRpcBody;
  result = await invoke(approvals, 'PATCH', {
    tenant_id: tenantId, id: approvalId, decision: 'approved'
  }, async (url, options = {}) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_tenants?')) return response(200, [{ id: tenantId, status: 'active' }]);
    if (url.includes('/rest/v1/ops_pilot_tenant_memberships?')) return response(200, [{ role: 'owner' }]);
    if (url.includes('/rest/v1/rpc/ops_pilot_record_approval_signoff')) {
      signoffRpcBody = JSON.parse(options.body);
      return response(200, { approval_id: approvalId, status: 'pending', approver_role: 'owner',
        signoffs_required: 2, signoffs: { owner_approved: true, manager_approved: false }, external_action_performed: false });
    }
    throw new Error('Approval must use dual-signoff RPC: ' + url);
  }, '/api/approvals?tenant_id=' + tenantId);
  assert.equal(result.status, 200);
  assert.equal(result.body.approval.status, 'pending');
  assert.equal(result.body.approval.approver_role, 'owner');
  assert.equal(result.body.externalActionPerformed, false);
  assert.deepEqual(signoffRpcBody, { p_approval_id: approvalId, p_decision: 'approved' });

  currentUser = { id: 'manager-1', email: 'manager@example.test' };
  result = await invoke(approvals, 'PATCH', {
    tenant_id: tenantId, id: approvalId, decision: 'approved'
  }, async (url, options = {}) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_tenants?')) return response(200, [{ id: tenantId, status: 'active' }]);
    if (url.includes('/rest/v1/ops_pilot_tenant_memberships?')) return response(200, [{ role: 'manager' }]);
    if (url.includes('/rest/v1/rpc/ops_pilot_record_approval_signoff')) {
      return response(200, { approval_id: approvalId, status: 'approved', approver_role: 'manager',
        signoffs_required: 2, signoffs: { owner_approved: true, manager_approved: true }, external_action_performed: false });
    }
    throw new Error('Manager sign-off must use dual-signoff RPC: ' + url);
  }, '/api/approvals?tenant_id=' + tenantId);
  assert.equal(result.status, 200);
  assert.equal(result.body.approval.status, 'approved');
  assert.equal(result.body.approval.approver_role, 'manager');
  assert.equal(result.body.externalActionPerformed, false);

  currentUser = { id: 'viewer-1', email: 'viewer@example.test' };
  let viewerReachedRpc = false;
  result = await invoke(approvals, 'PATCH', {
    tenant_id: tenantId, id: approvalId, decision: 'approved'
  }, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_tenants?')) return response(200, [{ id: tenantId, status: 'active' }]);
    if (url.includes('/rest/v1/ops_pilot_tenant_memberships?')) return response(200, [{ role: 'viewer' }]);
    if (url.includes('/rest/v1/rpc/ops_pilot_record_approval_signoff')) viewerReachedRpc = true;
    throw new Error('Viewer must not sign off approvals: ' + url);
  }, '/api/approvals?tenant_id=' + tenantId);
  assert.equal(result.status, 403);
  assert.equal(viewerReachedRpc, false);

  currentUser = { id: 'owner-1', email: 'owner@example.test' };
  result = await invoke(approvals, 'PATCH', {
    tenant_id: tenantId, id: approvalId, decision: 'approved'
  }, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_tenants?')) return response(200, [{ id: tenantId, status: 'active' }]);
    if (url.includes('/rest/v1/ops_pilot_tenant_memberships?')) return response(200, [{ role: 'owner' }]);
    if (url.includes('/rest/v1/rpc/ops_pilot_record_approval_signoff')) return response(409, { message: 'approval_not_pending_or_expired' });
    throw new Error('Expected a closed approval to be rejected by sign-off RPC: ' + url);
  }, '/api/approvals?tenant_id=' + tenantId);
  assert.equal(result.status, 409);
  assert.equal(result.body.error, 'approval_not_pending_or_signoff_conflict');

  result = await invoke(specialistRun, 'GET', {}, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_specialist_runs')) {
      return response(200, [{
        id: 'history-1', tenant_id: null, agent_id: 'opspilot',
        input: encryptText('History input'), output: encryptText('History output'),
        model: 'test-model', prompt_tokens: 3, completion_tokens: 4,
        created_at: new Date().toISOString()
      }]);
    }
    throw new Error('Unexpected fetch URL: ' + url);
  }, '/api/specialist-run?view=history');
  assert.equal(result.status, 200);
  assert.equal(result.body.runs[0].input, 'History input');
  assert.equal(result.body.runs[0].output, 'History output');

  result = await invoke(agentRun, 'GET', {}, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/nova_agent_runs')) return response(200, [{ id: 'legacy-run-1', status: 'succeeded' }]);
    throw new Error('Unexpected fetch URL: ' + url);
  }, '/api/agent-run');
  assert.equal(result.status, 200);
  assert.equal(result.body.runs[0].id, 'legacy-run-1');

  result = await invoke(approvals, 'GET', {}, async (url) => {
    if (url.includes('/auth/v1/user')) return authFetch(url);
    if (url.includes('/rest/v1/ops_pilot_audit_events')) return response(200, [{
      id: 'audit-1', event_type: 'approval_created', action: 'restart_service'
    }]);
    throw new Error('Unexpected fetch URL: ' + url);
  }, '/api/approvals?view=audit');
  assert.equal(result.status, 200);
  assert.equal(result.body.events[0].id, 'audit-1');

  process.stdout.write('PASS specialist execution/history, legacy run history, approval/audit routing, fail-closed model errors, hashing, and decision updates.\\n');
}

main().catch(error => {
  process.stderr.write(String(error.stack || error) + '\\n');
  process.exitCode = 1;
}).finally(() => {
  global.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});
