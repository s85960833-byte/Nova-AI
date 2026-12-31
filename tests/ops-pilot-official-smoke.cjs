'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { getAgentContract, listAgentContracts } = require('../server/api/core/agent-contracts');
const { canExecuteExternalAction, hasDualApproval, requiresApproval, transitionApproval } = require('../server/api/core/approval-policy');
const { buildAuditEvent } = require('../server/api/core/audit');

const expected = ['marketing', 'opspilot', 'revops'];
assert.deepEqual(listAgentContracts().map((item) => item.id).sort(), expected);

for (const id of expected) {
  const contract = getAgentContract(id);
  assert.ok(contract, id + ' contract exists');
  if (id === 'opspilot') {
    assert.equal(contract.dataScope, 'tenant_membership_with_owner_scoped_legacy_records');
    assert.equal(contract.enterpriseTenantIsolation, 'tenant_membership_rls_v1');
  } else {
    assert.equal(contract.dataScope, 'authenticated_owner_only');
  }
  assert.equal(contract.externalActionsEnabled, false);
  assert.ok(contract.capabilities.length > 0);
  assert.ok(contract.requiresApprovalFor.length > 0);
}

assert.equal(getAgentContract('unknown'), null);
assert.equal(requiresApproval(getAgentContract('opspilot'), 'send_email'), true);
assert.equal(requiresApproval(getAgentContract('marketing'), 'publish_campaign'), true);
assert.equal(requiresApproval(getAgentContract('revops'), 'update_crm_record'), true);
assert.equal(requiresApproval(null, 'anything'), true);
assert.equal(requiresApproval(getAgentContract('opspilot'), 'read_health_snapshot'), false);
assert.equal(requiresApproval(getAgentContract('opspilot'), 'unknown_future_action'), true);
const singleApproval = {
  status: 'approved', action: 'restart_service', owner_id: 'owner-1',
  expires_at: new Date(Date.now() + 60000).toISOString(),
  signoffs: [{ approver_role: 'owner', approver_id: 'owner-1', decision: 'approved' }]
};
assert.equal(hasDualApproval(singleApproval), false);
assert.equal(canExecuteExternalAction({ ...getAgentContract('opspilot'), externalActionsEnabled: true }, 'restart_service', singleApproval), false);
const dualApproval = { ...singleApproval, signoffs: [
  { approver_role: 'owner', approver_id: 'owner-1', decision: 'approved' },
  { approver_role: 'manager', approver_id: 'manager-1', decision: 'approved' }
]};
assert.equal(hasDualApproval(dualApproval), true);
assert.equal(canExecuteExternalAction({ ...getAgentContract('opspilot'), externalActionsEnabled: true }, 'restart_service', dualApproval), true);
assert.equal(hasDualApproval({ ...dualApproval, signoffs: [
  { approver_role: 'owner', approver_id: 'same-user', decision: 'approved' },
  { approver_role: 'manager', approver_id: 'same-user', decision: 'approved' }
]}), false);
assert.equal(transitionApproval({ status: 'pending' }, 'approved').error, 'dual_approval_required');
assert.equal(transitionApproval({ ...dualApproval, status: 'pending' }, 'approved').value.status, 'approved');
assert.equal(transitionApproval({ status: 'approved' }, 'rejected').error, 'approval_not_pending');
assert.equal(transitionApproval({ status: 'pending' }, 'executed').error, 'invalid_approval_transition');
const audit = buildAuditEvent({ agentId: 'opspilot', eventType: 'approval.requested', approvalId: '00000000-0000-4000-8000-000000000001', action: 'send_email' });
assert.equal(audit.error, undefined);
assert.deepEqual(audit.value.metadata, {});
assert.equal(buildAuditEvent({ agentId: 'unknown', eventType: 'approval.requested', approvalId: '00000000-0000-4000-8000-000000000001', action: 'send_email' }).error, 'invalid_agent_id');

const permissionMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224140000_ops_pilot_approval_column_permissions.sql'), 'utf8');
assert.match(permissionMigration, /revoke update on public\.ops_pilot_approvals from authenticated/i);
assert.match(permissionMigration, /grant update \(status, decided_at\) on public\.ops_pilot_approvals to authenticated/i);


const approvalMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224120000_ops_pilot_shared_approvals_audit.sql'), 'utf8');
const runsMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224130000_ops_pilot_specialist_runs.sql'), 'utf8');
const auditHardeningMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224150000_ops_pilot_database_generated_audit.sql'), 'utf8');
const auditPrivacyMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224160000_ops_pilot_audit_privacy_and_function_hardening.sql'), 'utf8');
const encryptedRunMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224170000_ops_pilot_encrypted_run_size_limits.sql'), 'utf8');
const encryptedApprovalMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224180000_ops_pilot_encrypted_approval_payloads.sql'), 'utf8');
const runQuotaMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224190000_ops_pilot_run_usage_limits.sql'), 'utf8');
const gmailConnectionMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224200000_ops_pilot_google_gmail_connections.sql'), 'utf8');
const dualApprovalMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261228095258_ops_pilot_owner_manager_dual_approval.sql'), 'utf8');
const privateAdminRpcBoundary = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261228130000_ops_pilot_private_admin_rpc_boundary.sql'), 'utf8');
const approvalSignoffApproverIndex = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261228133000_ops_pilot_approval_signoffs_approver_index.sql'), 'utf8');
assert.match(approvalMigration, /alter table public\.ops_pilot_approvals enable row level security/i);
assert.match(approvalMigration, /alter table public\.ops_pilot_audit_events enable row level security/i);
assert.match(approvalMigration, /using \(\(select auth\.uid\(\)\) = owner_id\)/i);
assert.match(approvalMigration, /grant select, insert on public\.ops_pilot_audit_events to authenticated/i);
assert.match(approvalMigration, /revoke all on public\.ops_pilot_audit_events from anon, authenticated, public/i);
assert.doesNotMatch(approvalMigration, /grant [^;]*delete[^;]*ops_pilot_audit_events/i);
assert.match(approvalMigration, /revoke all on public\.ops_pilot_approvals from anon, authenticated, public/i);
assert.match(approvalMigration, /revoke all on public\.ops_pilot_audit_events from anon, authenticated, public/i);
assert.match(runsMigration, /revoke all on public\.ops_pilot_specialist_runs from anon, authenticated, public/i);
assert.match(auditHardeningMigration, /security definer/i);
assert.match(auditHardeningMigration, /after insert or update of status on public\.ops_pilot_approvals/i);
assert.match(auditHardeningMigration, /approval\.requested/i);
assert.match(auditHardeningMigration, /'approval\.' \|\| new\.status/i);
assert.match(auditHardeningMigration, /revoke insert, update, delete, truncate on public\.ops_pilot_audit_events from anon, authenticated, public/i);
assert.match(auditHardeningMigration, /grant select on public\.ops_pilot_audit_events to authenticated/i);
assert.match(auditHardeningMigration, /drop policy if exists ops_pilot_audit_owner_insert/i);
assert.match(auditPrivacyMigration, /on delete cascade/i);
assert.match(auditPrivacyMigration, /create schema if not exists private/i);
assert.match(auditPrivacyMigration, /set search_path = ''/i);
assert.match(auditPrivacyMigration, /create or replace function private\.ops_pilot_record_approval_audit/i);
assert.match(auditPrivacyMigration, /execute function private\.ops_pilot_record_approval_audit/i);
assert.match(auditPrivacyMigration, /revoke all on function private\.ops_pilot_record_approval_audit\(\)\s+from public, anon, authenticated/i);
assert.doesNotMatch(auditPrivacyMigration, /create or replace function public\.ops_pilot_record_approval_audit/i);
assert.match(encryptedRunMigration, /input_check[\s\S]*between 2 and 24000/i);
assert.match(encryptedRunMigration, /output_check[\s\S]*between 1 and 70000/i);
assert.match(encryptedApprovalMigration, /add column if not exists payload_ciphertext text/i);
assert.match(encryptedApprovalMigration, /payload_ciphertext_format_check/i);
assert.match(runQuotaMigration, /create table if not exists private\.ops_pilot_run_rate_limits/i);
assert.match(runQuotaMigration, /security definer/i);
assert.match(runQuotaMigration, /set search_path = ''/i);
assert.match(runQuotaMigration, /return v_minute_count <= 10 and v_day_count <= 100/i);
assert.match(runQuotaMigration, /revoke all on function public\.ops_pilot_consume_run_quota\(\) from public, anon, authenticated/i);
assert.match(runQuotaMigration, /grant execute on function public\.ops_pilot_consume_run_quota\(\) to authenticated/i);
assert.match(gmailConnectionMigration, /alter table public\.ops_pilot_google_connections enable row level security/i);
assert.match(gmailConnectionMigration, /using \(owner_id = \(select auth\.uid\(\)\)\)/i);
assert.match(gmailConnectionMigration, /access_token_ciphertext text not null/i);
assert.match(gmailConnectionMigration, /refresh_token_ciphertext text/i);
assert.match(runsMigration, /alter table public\.ops_pilot_specialist_runs enable row level security/i);
assert.match(runsMigration, /grant select, insert on public\.ops_pilot_specialist_runs to authenticated/i);
assert.ok(dualApprovalMigration.includes("role in ('owner', 'admin', 'manager', 'operator', 'viewer')"));
assert.ok(dualApprovalMigration.includes("role in ('admin', 'manager', 'operator', 'viewer')"));
assert.ok(dualApprovalMigration.includes('unique (approval_id, approver_role)'));
assert.ok(dualApprovalMigration.includes('unique (approval_id, approver_id)'));
assert.ok(dualApprovalMigration.includes('revoke update on public.ops_pilot_approvals from public, anon, authenticated'));
assert.ok(dualApprovalMigration.includes('create table if not exists public.ops_pilot_approval_signoffs'));
assert.ok(dualApprovalMigration.includes('alter table public.ops_pilot_approval_signoffs force row level security'));
assert.ok(dualApprovalMigration.includes("'approval.signoff_recorded'"));
assert.ok(dualApprovalMigration.includes('ops_pilot_record_approval_signoff'));
assert.ok(dualApprovalMigration.includes('if v_owner_approved and v_manager_approved then'));
assert.match(privateAdminRpcBoundary, /alter function public\.ops_pilot_record_approval_signoff\(uuid,text\) set schema private/i);
assert.match(privateAdminRpcBoundary, /create or replace function public\.ops_pilot_record_approval_signoff[\s\S]*?language sql security invoker/i);
assert.match(privateAdminRpcBoundary, /select private\.ops_pilot_record_approval_signoff\(\$1, \$2\)/i);
assert.match(privateAdminRpcBoundary, /revoke all on function private\.ops_pilot_record_approval_signoff\(uuid,text\) from public, anon, authenticated/i);
assert.match(privateAdminRpcBoundary, /grant execute on function private\.ops_pilot_record_approval_signoff\(uuid,text\) to authenticated/i);
assert.match(approvalSignoffApproverIndex, /create index if not exists ops_pilot_approval_signoffs_approver_id_idx[\s\S]*?on public\.ops_pilot_approval_signoffs \(approver_id\)/i);
assert.match(runsMigration, /with check \(\(select auth\.uid\(\)\) = owner_id\)/i);
assert.match(runsMigration, /check \(char_length\(input\) between 2 and 8000\)/i);
assert.match(runsMigration, /check \(char_length\(output\) between 1 and 12000\)/i);

process.stdout.write('PASS Ops Pilot Official contracts and fail-closed approval policy.\\n');

const opsWorkspace = fs.readFileSync(path.join(__dirname, '..', 'ops-pilot-workspace.html'), 'utf8');
assert.ok(opsWorkspace.includes('id="data-handling-warning"'));
assert.ok(opsWorkspace.includes('DEVICE-LOCAL WORKSPACE PREVIEW — NOT ZERO-EGRESS.'));
assert.ok(opsWorkspace.includes('configured external AI provider'));
assert.ok(opsWorkspace.includes('id="device-vault-passphrase"'));
assert.ok(opsWorkspace.includes('id="inference-consent"'));
assert.ok(opsWorkspace.includes("deviceVault.list('specialist_run')"));
assert.ok(opsWorkspace.includes('OpsPilotDeviceVault'));
assert.ok(opsWorkspace.includes('OpsPilotLocalWorkspace'));
assert.ok(opsWorkspace.includes('device-local-workspace.js'));
assert.ok(opsWorkspace.includes('Download encrypted backup'));
assert.ok(opsWorkspace.includes('Optional external Nylas Sandbox mailbox preview'));
assert.ok(opsWorkspace.includes('id="incident-console"'));
assert.ok(opsWorkspace.includes('listIncidents(deviceVault,workspaceId,currentUser)'));
assert.ok(opsWorkspace.includes('listIncidentEvents(deviceVault,workspaceId,currentUser)'));
assert.ok(opsWorkspace.includes('createIncident(deviceVault,workspaceId'));
assert.ok(opsWorkspace.includes('transitionIncident(deviceVault,workspaceId'));
assert.ok(opsWorkspace.includes('Incident audit trail'));
assert.ok(opsWorkspace.includes('recordApprovalSignoff'));
assert.ok(opsWorkspace.includes('assignManager(deviceVault,tenantId,email,currentUser)'));
assert.ok(opsWorkspace.includes('signoffApproval(deviceVault,tenantId,item.id,decision,currentUser)'));
assert.ok(opsWorkspace.includes('createApproval(deviceVault,tenantId'));
assert.ok(opsWorkspace.includes('customerConsent:true'));
assert.ok(opsWorkspace.includes('evidence.humanConfirmed=true'));
assert.ok(opsWorkspace.includes('incident-evidence-reviewed'));
assert.ok(opsWorkspace.includes('Local workspace records are ready.'));
for (const endpoint of ['/api/tenants','/api/approvals','/api/audit-events','/api/ops-incidents','/api/ops-incident-events']) {
  assert.equal(opsWorkspace.includes(endpoint), false, 'workspace business records must not call remote endpoint '+endpoint);
}
console.log('PASS OpsPilot encrypted device-local workspaces, incidents, approvals, audit notes, and explicit human review controls');

const publicAgentRoute = fs.readFileSync(path.join(__dirname, '..', 'ops-pilot.html'), 'utf8');
assert.match(publicAgentRoute, /CUSTOM AI AGENT DEVELOPMENT/);
assert.match(publicAgentRoute, /OpsPilot Agent/);
assert.match(publicAgentRoute, /Marketing Agent/);
assert.match(publicAgentRoute, /RevOps Agent/);
assert.match(publicAgentRoute, /id="briefForm"/);
assert.doesNotMatch(publicAgentRoute, /ops-pilot-workspace\.html|access_token|gmail=/i);
console.log('PASS public OpsPilot custom-agent showcase has no customer login or workspace route');
