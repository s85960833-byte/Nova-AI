'use strict';

const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const vaultApi = require('../device-vault');
const local = require('../device-local-workspace');

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}
function memoryStorage() {
  const state = { meta: null, records: new Map(), closed: false };
  return {
    state,
    async getMeta() { return clone(state.meta); },
    async putMeta(value) { state.meta = clone(value); return true; },
    async getRecords() { return Array.from(state.records.values(), clone); },
    async putRecord(value) { state.records.set(value.id, clone(value)); return true; },
    async deleteRecord(id) { state.records.delete(id); return true; },
    async clearAll() { state.meta = null; state.records.clear(); return true; },
    async close() { state.closed = true; return true; },
    async deleteDatabase() { state.meta = null; state.records.clear(); state.closed = true; return true; }
  };
}

async function main() {
  const storage = memoryStorage();
  const vault = await vaultApi.create({
    passphrase: 'local-workspace-device-passphrase-2026',
    storage, crypto: webcrypto, autoLockMs: 60000
  });
  const owner = { id: 'auth-user-owner-1', email: 'owner@example.test' };
  const manager = { id: 'auth-user-manager-2', email: 'manager@example.test' };
  const outsider = { id: 'auth-user-outsider-3', email: 'outsider@example.test' };

  const ws = await local.createWorkspace(vault, 'Example Factory', owner);
  assert.equal(ws.storage, 'encrypted_device_vault');
  assert.deepEqual((await local.listWorkspaces(vault, owner)).map(item => item.id), [ws.id]);
  await assert.rejects(() => local.assignManager(vault, ws.id, owner.email, owner), /manager_must_be_distinct_from_owner/);
  await local.assignManager(vault, ws.id, manager.email, owner);
  assert.equal((await local.listWorkspaces(vault, manager)).length, 1, 'assigned manager can see the local workspace');
  assert.equal((await local.listWorkspaces(vault, outsider)).length, 0, 'unassigned account cannot discover local workspaces');
  await assert.rejects(() => local.listIncidents(vault, ws.id, outsider), /local_workspace_role_required/);
  await assert.rejects(() => local.assignManager(vault, ws.id, 'bad-address', owner), /invalid_manager_email/);
  await assert.rejects(() => local.createIncident(vault, ws.id, {
    assetId: 'A-1', title: 'Observed vibration', summary: 'Sample', severity: 'P2', customerConsent: true
  }, outsider), /local_workspace_role_required/);

  const incident = await local.createIncident(vault, ws.id, {
    assetId: 'A-1', title: 'Safety observation', summary: 'Operator reported a safety-critical sample condition.',
    severity: 'P1', customerConsent: true, idempotencyKey: 'incident-test-001'
  }, owner);
  assert.equal(incident.status, 'awaiting_human');
  assert.equal(incident.automation, 'stop_and_escalate');
  await assert.rejects(() => local.createIncident(vault, ws.id, {
    assetId: 'A-1', title: 'Duplicate', summary: 'Duplicate idempotency key', severity: 'P2',
    customerConsent: true, idempotencyKey: 'incident-test-001'
  }, owner), /duplicate_incident_key/);
  await assert.rejects(() => local.transitionIncident(vault, ws.id, incident.id, 'resolved', {
    evidenceReviewed: true, evidenceRef: 'QA-1', verifiedAt: new Date().toISOString(), humanConfirmed: false
  }, manager), /human_confirmation_required/);
  const resolved = await local.transitionIncident(vault, ws.id, incident.id, 'resolved', {
    evidenceReviewed: true, evidenceRef: 'QA-1', verifiedAt: new Date().toISOString(), humanConfirmed: true
  }, manager);
  assert.equal(resolved.status, 'resolved');
  assert.equal(resolved.human_confirmed_by, manager.id);
  const closed = await local.transitionIncident(vault, ws.id, incident.id, 'closed', {}, owner);
  assert.equal(closed.status, 'closed');
  const incidentEvents = await local.listIncidentEvents(vault, ws.id, owner);
  assert.equal(incidentEvents.length, 3);
  assert.deepEqual(incidentEvents.map(event => event.event_type), [
    'incident.status_changed', 'incident.status_changed', 'incident.created'
  ]);

  const proposal = await local.createApproval(vault, ws.id, {
    agent_id: 'marketing', action: 'publish_campaign', payload: 'Sample campaign proposal'
  }, owner);
  assert.equal(proposal.status, 'pending');
  const ownerSigned = await local.signoffApproval(vault, ws.id, proposal.id, 'approved', owner);
  assert.equal(ownerSigned.status, 'pending');
  await assert.rejects(() => local.signoffApproval(vault, ws.id, proposal.id, 'approved', owner), /approval_role_already_signed/);
  const approved = await local.signoffApproval(vault, ws.id, proposal.id, 'approved', manager);
  assert.equal(approved.status, 'approved');
  assert.equal(approved.signoffs.length, 2);
  assert.notEqual(approved.signoffs[0].approver_id, approved.signoffs[1].approver_id);
  await assert.rejects(() => local.signoffApproval(vault, ws.id, proposal.id, 'rejected', manager), /approval_not_pending/);

  const rejectProposal = await local.createApproval(vault, ws.id, {
    agent_id: 'revops', action: 'update_crm_record', payload: 'Proposed CRM change; do not execute.'
  }, owner);
  await local.signoffApproval(vault, ws.id, rejectProposal.id, 'rejected', manager);
  assert.equal((await local.listApprovals(vault, ws.id, owner)).find(item => item.id === rejectProposal.id).status, 'rejected');

  const audit = await local.listAudit(vault, ws.id, owner);
  assert.ok(audit.some(event => event.event_type === 'workspace.manager_assigned'));
  assert.ok(audit.some(event => event.event_type === 'approval.signoff_recorded'));
  assert.ok(audit.every(event => event.integrity === 'encrypted-device-record-not-server-attested'));

  const stored = Array.from(storage.state.records.values());
  const ciphertextText = stored.map(row => Buffer.from(row.ciphertext).toString('utf8')).join('\n');
  assert.equal(ciphertextText.includes('Sample campaign proposal'), false, 'approval payload must be encrypted at rest');
  assert.equal(ciphertextText.includes('Safety-critical sample'), false, 'incident text must be encrypted at rest');

  await vault.lock();
  await assert.rejects(() => local.listWorkspaces(vault), /device_vault_locked/);
  await vault.destroy();
  process.stdout.write('PASS device-local workspace, encrypted incidents/events, manager assignment, distinct-account dual sign-off, and append-only local audit records.\n');
}

main().catch(error => {
  process.stderr.write(String(error && error.stack || error) + '\n');
  process.exitCode = 1;
});
