'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20261225220000_ops_pilot_tenant_registry_foundation.sql');
const sql = fs.readFileSync(migrationPath, 'utf8');

for (const table of ['ops_pilot_tenants', 'ops_pilot_tenant_memberships', 'ops_pilot_connectors']) {
  assert.match(sql, new RegExp('create table if not exists public\\.' + table));
  assert.match(sql, new RegExp('alter table public\\.' + table + ' enable row level security'));
  assert.match(sql, new RegExp('alter table public\\.' + table + ' force row level security'));
}

assert.match(sql, /ops_pilot_tenants_member_select[\s\S]*?auth\.uid\(\)/);
assert.match(sql, /ops_pilot_tenants_creator_insert[\s\S]*?created_by = \(select auth\.uid\(\)\)/);
assert.match(sql, /ops_pilot_memberships_self_select[\s\S]*?user_id = \(select auth\.uid\(\)\)/);
assert.match(sql, /ops_pilot_memberships_creator_bootstrap[\s\S]*?role = 'owner'[\s\S]*?created_by = \(select auth\.uid\(\)\)/);
assert.match(sql, /ops_pilot_connectors_admin_insert[\s\S]*?role in \('owner', 'admin'\)/);
assert.match(sql, /ops_pilot_connectors_admin_update[\s\S]*?role in \('owner', 'admin'\)/);
assert.match(sql, /ops_pilot_connectors_admin_delete[\s\S]*?role in \('owner', 'admin'\)/);
assert.match(sql, /resource_allowlist jsonb[\s\S]*?jsonb_typeof\(resource_allowlist\) = 'array'/);
assert.doesNotMatch(sql, /^\\s*(?:access_token|refresh_token|client_secret|private_key|password)\\s+/im);
assert.match(sql, /Existing operational tables remain owner-scoped/);
console.log('PASS: OpsPilot tenant registry foundation static security checks');
