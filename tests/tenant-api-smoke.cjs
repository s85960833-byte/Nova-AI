'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const api = fs.readFileSync(path.join(__dirname, '..', 'api', 'tenants.js'), 'utf8');
const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261225223000_ops_pilot_create_tenant_rpc.sql'), 'utf8');

assert.match(api, /getUserSession\\(req, res\\)/);
assert.match(api, /isSameOrigin\\(req\\)/);
assert.match(api, /ops_pilot_tenants\\?select=id,name,status,created_at/);
assert.ok(api.includes('/rpc/ops_pilot_create_tenant'));
assert.match(api, /p_name: body\\.name\\.trim\\(\\)/);
assert.match(api, /tenant_creation_not_authorized/);
assert.match(migration, /security invoker/i);
assert.match(migration, /set search_path = ''/i);
assert.match(migration, /auth\\.uid\\(\\)/);
assert.match(migration, /ops_pilot_tenant_memberships/);
assert.match(migration, /grant execute on function public\\.ops_pilot_create_tenant\\(text\\) to authenticated/i);
console.log('PASS: OpsPilot authenticated tenant create/list API contract checks');
