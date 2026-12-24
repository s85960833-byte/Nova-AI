'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { getAgentContract, listAgentContracts } = require('../api/core/agent-contracts');
const { canExecuteExternalAction, requiresApproval, transitionApproval } = require('../api/core/approval-policy');
const { buildAuditEvent } = require('../api/core/audit');

const expected = ['marketing', 'opspilot', 'revops'];
assert.deepEqual(listAgentContracts().map((item) => item.id).sort(), expected);

for (const id of expected) {
  const contract = getAgentContract(id);
  assert.ok(contract, id + ' contract exists');
  assert.equal(contract.dataScope, 'authenticated_owner_only');
  assert.equal(contract.externalActionsEnabled, false);
  assert.ok(contract.capabilities.length > 0);
  assert.ok(contract.requiresApprovalFor.length > 0);
}

assert.equal(getAgentContract('unknown'), null);
assert.equal(requiresApproval(getAgentContract('opspilot'), 'send_email'), true);
assert.equal(requiresApproval(getAgentContract('marketing'), 'publish_campaign'), true);
assert.equal(requiresApproval(getAgentContract('revops'), 'update_crm_record'), true);
assert.equal(requiresApproval(null, 'anything'), true);
assert.equal(canExecuteExternalAction(getAgentContract('opspilot'), 'send_email', {
  status: 'approved', action: 'send_email', owner_id: 'owner-1',
  expires_at: new Date(Date.now() + 60000).toISOString()
}), false);
assert.equal(transitionApproval({ status: 'pending' }, 'approved').value.status, 'approved');
assert.equal(transitionApproval({ status: 'approved' }, 'rejected').error, 'approval_not_pending');
assert.equal(transitionApproval({ status: 'pending' }, 'executed').error, 'invalid_approval_transition');
const audit = buildAuditEvent({ agentId: 'opspilot', eventType: 'approval.requested', approvalId: '00000000-0000-4000-8000-000000000001', action: 'send_email' });
assert.equal(audit.error, undefined);
assert.deepEqual(audit.value.metadata, {});
assert.equal(buildAuditEvent({ agentId: 'unknown', eventType: 'approval.requested', approvalId: '00000000-0000-4000-8000-000000000001', action: 'send_email' }).error, 'invalid_agent_id');

const permissionMigration = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261224140000_ops_pilot_approval_column_permissions.sql'), 'utf8');
assert.match(permissionMigration, /revoke update on public\\.ops_pilot_approvals from authenticated/i);
assert.match(permissionMigration, /grant update \\(status, decided_at\\) on public\\.ops_pilot_approvals to authenticated/i);

process.stdout.write('PASS Ops Pilot Official contracts and fail-closed approval policy.\n');
