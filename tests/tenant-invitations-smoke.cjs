'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const api = fs.readFileSync(path.join(root, 'api', 'tenant-invitations.js'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261225232000_ops_pilot_tenant_invitations_and_member_admin.sql'), 'utf8');

for (const value of [
  'getUserSession(req, res)',
  'isSameOrigin(req)',
  'crypto.randomBytes(32)',
  "createHash('sha256')",
  'ops_pilot_create_tenant_invitation',
  'ops_pilot_accept_tenant_invitation',
  'ops_pilot_revoke_tenant_invitation',
  'ops_pilot_change_tenant_member_role',
  'ops_pilot_remove_tenant_member',
  'ops_pilot_list_tenant_members',
  'manual_share_required',
  'view === \'audit\''
]) assert.ok(api.includes(value), 'missing invitation API control: ' + value);

for (const value of [
  'token_hash text not null unique',
  'security definer',
  "set search_path = ''",
  "email_confirmed_at is not null",
  "coalesce(v_actor_role, '') not in ('owner', 'admin')",
  "p_role = 'admin' and v_actor_role <> 'owner'",
  'invitation_invalid_expired_or_email_mismatch',
  'ops_pilot_tenant_membership_audit',
  'ops_pilot_log_tenant_membership_change',
  'ops_pilot_membership_change_audit',
  'ops_pilot_invitation_change_audit',
  'ops_pilot_list_tenant_members'
]) assert.ok(migration.includes(value), 'missing database security control: ' + value);

assert.ok(!/token\s+text\s+not null/i.test(migration), 'raw invitation token must not be stored');
assert.ok(!api.includes('service_role'), 'tenant invitation API must not use a service-role key');

console.log('PASS: secure tenant invitations, verified-email acceptance, member role gates, and audit contract');
