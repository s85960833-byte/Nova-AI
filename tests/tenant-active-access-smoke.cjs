'use strict';

const assert = require('node:assert/strict');
const { checkTenantAccess } = require('../server/server/api/lib/tenant-access');

const tenantId = '00000000-0000-4000-8000-000000000001';
const userId = '00000000-0000-4000-8000-000000000002';
const config = { url: 'https://qa-project.supabase.co', key: 'qa-key' };

async function run() {
  let tenantRows = [{ id: tenantId, status: 'active' }];
  let memberRows = [{ role: 'operator' }];
  let calls = [];
  global.fetch = async (url) => {
    calls.push(String(url));
    if (String(url).includes('/ops_pilot_tenants?')) return { ok: true, status: 200, json: async () => tenantRows };
    if (String(url).includes('/ops_pilot_tenant_memberships?')) return { ok: true, status: 200, json: async () => memberRows };
    throw new Error('unexpected request');
  };

  let result = await checkTenantAccess(config, 'token', userId, tenantId);
  assert.equal(result.ok, true);
  assert.equal(result.role, 'operator');
  assert.equal(calls.length, 2);
  assert.ok(calls[1].includes('user_id=eq.' + userId), 'membership lookup must be bound to the authenticated user');

  tenantRows = []; // status=eq.active query returns no rows for a suspended tenant
  result = await checkTenantAccess(config, 'token', userId, tenantId);
  assert.equal(result.ok, false);
  assert.equal(result.status, 403);
  assert.equal(result.error, 'tenant_not_active_or_not_authorized');
  assert.equal(calls.length, 3, 'suspended tenant must be rejected before membership/data access');

  tenantRows = [{ id: tenantId, status: 'active' }];
  memberRows = [];
  result = await checkTenantAccess(config, 'token', userId, tenantId);
  assert.equal(result.error, 'tenant_membership_required');

  memberRows = [{ role: 'viewer' }];
  result = await checkTenantAccess(config, 'token', userId, tenantId, ['owner', 'admin', 'operator']);
  assert.equal(result.error, 'tenant_operator_role_required');

  console.log('PASS active tenant and current membership authorization guard');
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
