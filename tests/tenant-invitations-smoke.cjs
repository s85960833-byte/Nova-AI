'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const api = fs.readFileSync(path.join(root, 'api', 'tenant-invitations.js'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261225232000_ops_pilot_tenant_invitations_and_member_admin.sql'), 'utf8');
const invokerMigration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261225233000_ops_pilot_tenant_rpc_invoker_rls.sql'), 'utf8');
const verifiedEmailMigration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261225234000_ops_pilot_invitation_verified_email_invoker_fix.sql'), 'utf8');
const invitationReadGrants = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261226175859_ops_pilot_tenant_invitation_read_column_grants.sql'), 'utf8');
const tokenHashRevoke = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261226175919_ops_pilot_tenant_invitation_token_hash_select_revoke.sql'), 'utf8');
const dualApprovalMigration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261228095258_ops_pilot_owner_manager_dual_approval.sql'), 'utf8');
const privateAdminRpcBoundary = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261228130000_ops_pilot_private_admin_rpc_boundary.sql'), 'utf8');
const tenantAdminPage = fs.readFileSync(path.join(root, 'tenant-admin.html'), 'utf8');

for (const value of [
  'alter function public.ops_pilot_create_tenant_invitation(uuid,text,text,text,timestamptz) set schema private',
  'alter function public.ops_pilot_revoke_tenant_invitation(uuid) set schema private',
  'alter function public.ops_pilot_change_tenant_member_role(uuid,uuid,text) set schema private',
  'alter function public.ops_pilot_remove_tenant_member(uuid,uuid) set schema private',
  'alter function public.ops_pilot_record_approval_signoff(uuid,text) set schema private',
  'language sql security invoker set search_path =',
  'select private.ops_pilot_create_tenant_invitation',
  'select private.ops_pilot_revoke_tenant_invitation',
  'select private.ops_pilot_change_tenant_member_role',
  'select private.ops_pilot_remove_tenant_member',
  'select private.ops_pilot_record_approval_signoff',
  'revoke all on schema private from public, anon',
  'grant usage on schema private to authenticated'
]) assert.ok(privateAdminRpcBoundary.toLowerCase().includes(value.toLowerCase()), 'missing private RPC boundary: ' + value);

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
  'invitationUrl',
  '/tenant-admin.html#invite=',
  "view === 'audit'"
]) assert.ok(api.includes(value), 'missing invitation API control: ' + value);

for (const value of [
  'token_hash text not null unique',
  'security definer',
  "set search_path = ''",
  'email_confirmed_at is not null',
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
for (const value of [
  'security invoker',
  'private.ops_pilot_current_tenant_role',
  'ops_pilot_memberships_admin_select',
  'ops_pilot_memberships_invitation_accept',
  'ops_pilot_memberships_admin_update',
  'ops_pilot_memberships_admin_delete',
  'ops_pilot_invites_admin_insert',
  'ops_pilot_invites_invitee_accept'
]) assert.ok(invokerMigration.includes(value), 'missing invoker/RLS control: ' + value);

for (const value of [
  'private.ops_pilot_is_verified_email',
  'email_confirmed_at is not null',
  'security invoker',
  'already_a_member'
]) assert.ok(verifiedEmailMigration.includes(value), 'missing verified-email control: ' + value);

for (const value of [
  'grant select (',
  'id',
  'tenant_id',
  'email',
  'role',
  'invited_by',
  'created_at',
  'expires_at',
  'accepted_at',
  'accepted_by',
  'revoked_at',
  'to authenticated'
]) assert.ok(invitationReadGrants.includes(value), 'missing least-privilege invitation read grant: ' + value);
assert.match(tokenHashRevoke, /revoke\s+select\s*\(token_hash\)[\s\S]*from authenticated/i);

for (const value of [
  '/api/tenant-invitations',
  "credentials:'same-origin'",
  'textContent',
  'location.hash.slice(1)',
  ".get('invite')",
  'copyInvite'
]) assert.ok(tenantAdminPage.includes(value), 'missing mobile admin UI contract: ' + value);

assert.ok(api.includes("['admin', 'manager', 'operator', 'viewer']"), 'Manager role must be supported by invitation API');
assert.ok(dualApprovalMigration.includes("role in ('owner', 'admin', 'manager', 'operator', 'viewer')"));
assert.ok(!api.includes('service_role'), 'tenant invitation API must not use a service-role key');

console.log('PASS: secure tenant invitations, verified-email acceptance, member role gates, audit contract, and least-privilege read grants');
