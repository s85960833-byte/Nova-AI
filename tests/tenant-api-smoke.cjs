'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const api = fs.readFileSync(path.join(__dirname, '..', 'api', 'tenants.js'), 'utf8');
const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261225223000_ops_pilot_create_tenant_rpc.sql'), 'utf8');

for (const value of [
  'getUserSession(req, res)',
  'isSameOrigin(req)',
  '/rest/v1/ops_pilot_tenants?select=id,name,status,created_at',
  '/rest/v1/rpc/ops_pilot_create_tenant',
  'p_name: body.name.trim()',
  'tenant_creation_not_authorized'
]) assert.ok(api.includes(value), 'missing API contract: ' + value);

for (const value of [
  'security invoker',
  "set search_path = ''",
  'auth.uid()',
  'ops_pilot_tenant_memberships',
  'grant execute on function public.ops_pilot_create_tenant(text) to authenticated'
]) assert.ok(migration.includes(value), 'missing migration guard: ' + value);

console.log('PASS: OpsPilot authenticated tenant create/list API contract checks');
