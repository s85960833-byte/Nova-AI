'use strict';

(function attach(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.OpsPilotLocalWorkspace = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createApi() {
  const STATES = Object.freeze({
    detected: ['triaged', 'escalated'],
    triaged: ['diagnosing', 'awaiting_human', 'escalated'],
    diagnosing: ['monitoring', 'awaiting_human', 'escalated'],
    monitoring: ['awaiting_human', 'escalated', 'resolved'],
    awaiting_human: ['diagnosing', 'escalated', 'resolved'],
    escalated: ['diagnosing', 'resolved'],
    resolved: ['closed'],
    closed: []
  });
  const ACTIONS = Object.freeze({
    opspilot: ['restart_service', 'isolate_asset', 'change_alarm_threshold'],
    marketing: ['publish_campaign', 'send_marketing_email'],
    revops: ['update_crm_record', 'send_sales_email']
  });
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const SEVERITIES = new Set(['P0', 'P1', 'P2', 'P3']);

  function fail(code) { throw new Error(code); }
  function now() { return new Date().toISOString(); }
  function newId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    if (typeof require === 'function') {
      try { return require('node:crypto').randomUUID(); } catch {}
    }
    fail('secure_uuid_unavailable');
  }
  function normalizeActor(actor) {
    if (!actor || typeof actor.id !== 'string' || !actor.id ||
        typeof actor.email !== 'string' || !EMAIL_RE.test(actor.email)) fail('authenticated_actor_required');
    return { id: actor.id, email: actor.email.trim().toLowerCase() };
  }
  function requireVault(vault) {
    if (!vault || typeof vault.isUnlocked !== 'function' || !vault.isUnlocked()) fail('device_vault_locked');
    if (typeof vault.list !== 'function' || typeof vault.save !== 'function' || typeof vault.update !== 'function') {
      fail('device_vault_api_incomplete');
    }
  }
  async function records(vault, type, workspaceId) {
    const rows = await vault.list(type);
    return rows.filter(row => !workspaceId || row.value.workspace_id === workspaceId);
  }
  async function workspace(vault, id) {
    const row = (await vault.list('workspace')).find(item => item.value.id === id);
    if (!row) fail('local_workspace_not_found');
    return row;
  }
  function isOwner(ws, actor) { return ws.owner_id === actor.id; }
  function isManager(ws, actor) { return !!ws.manager_email && ws.manager_email === actor.email; }
  function requireWorkspaceRole(ws, actor, roles) {
    const role = isOwner(ws, actor) ? 'owner' : isManager(ws, actor) ? 'manager' : null;
    if (!role || !roles.includes(role)) fail('local_workspace_role_required');
    return role;
  }
  async function writeAudit(vault, workspaceId, actor, eventType, entityId, metadata) {
    const event = {
      id: newId(), workspace_id: workspaceId, actor_id: actor.id, actor_email: actor.email,
      event_type: eventType, entity_id: entityId || null, metadata: metadata || {}, created_at: now(),
      integrity: 'encrypted-device-record-not-server-attested'
    };
    await vault.save('audit_event', event);
    return event;
  }

  async function listWorkspaces(vault, actor) {
    requireVault(vault);
    const currentActor = normalizeActor(actor);
    return (await vault.list('workspace')).map(row => row.value)
      .filter(ws => isOwner(ws, currentActor) || isManager(ws, currentActor));
  }

  async function createWorkspace(vault, name, actor) {
    requireVault(vault);
    const owner = normalizeActor(actor);
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) fail('invalid_workspace_name');
    const existing = (await vault.list('workspace')).map(row => row.value);
    if (existing.some(item => item.owner_id === owner.id && item.name.toLowerCase() === name.trim().toLowerCase())) {
      fail('local_workspace_already_exists');
    }
    const item = {
      id: newId(), name: name.trim(), owner_id: owner.id, owner_email: owner.email,
      manager_email: '', status: 'active', storage: 'encrypted_device_vault',
      created_at: now(), updated_at: now()
    };
    await vault.save('workspace', item);
    await writeAudit(vault, item.id, owner, 'workspace.created', item.id, { name: item.name });
    return item;
  }

  async function assignManager(vault, workspaceId, managerEmail, actor) {
    requireVault(vault);
    const currentActor = normalizeActor(actor);
    const row = await workspace(vault, workspaceId);
    const ws = row.value;
    requireWorkspaceRole(ws, currentActor, ['owner']);
    if (typeof managerEmail !== 'string' || !EMAIL_RE.test(managerEmail.trim())) fail('invalid_manager_email');
    const email = managerEmail.trim().toLowerCase();
    if (email === ws.owner_email) fail('manager_must_be_distinct_from_owner');
    const updated = Object.assign({}, ws, { manager_email: email, updated_at: now() });
    await vault.update(row.id, 'workspace', updated);
    await writeAudit(vault, workspaceId, currentActor, 'workspace.manager_assigned', workspaceId, { manager_email: email });
    return updated;
  }

  async function listIncidents(vault, workspaceId, actor) {
    requireVault(vault);
    const ws = (await workspace(vault, workspaceId)).value;
    requireWorkspaceRole(ws, normalizeActor(actor), ['owner', 'manager']);
    return (await records(vault, 'incident', workspaceId)).map(row => row.value);
  }

  async function listIncidentEvents(vault, workspaceId, actor) {
    requireVault(vault);
    const ws = (await workspace(vault, workspaceId)).value;
    requireWorkspaceRole(ws, normalizeActor(actor), ['owner', 'manager']);
    return (await records(vault, 'incident_event', workspaceId)).map(row => row.value);
  }

  async function createIncident(vault, workspaceId, input, actor) {
    requireVault(vault);
    const currentActor = normalizeActor(actor);
    const ws = (await workspace(vault, workspaceId)).value;
    requireWorkspaceRole(ws, currentActor, ['owner', 'manager']);
    const body = input && typeof input === 'object' ? input : {};
    for (const [key, max] of [['assetId', 240], ['title', 240], ['summary', 4000]]) {
      if (typeof body[key] !== 'string' || !body[key].trim() || body[key].length > max) fail('invalid_incident_' + key);
    }
    if (!SEVERITIES.has(body.severity)) fail('invalid_incident_severity');
    if (body.customerConsent !== true) fail('customer_consent_required');
    if (body.source && body.source !== 'customer_operator') fail('connector_source_not_verified');
    const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey : newId();
    if ((await listIncidents(vault, workspaceId, currentActor)).some(item => item.idempotency_key === idempotencyKey)) {
      fail('duplicate_incident_key');
    }
    const severity = body.peopleAtRisk === true || body.environmentAtRisk === true || body.safetyCriticalAsset === true
      ? 'P0' : body.severity;
    const created = now();
    const incident = {
      id: newId(), workspace_id: workspaceId, asset_id: body.assetId.trim(), title: body.title.trim(),
      summary: body.summary.trim(), source: 'customer_operator', occurred_at: created,
      severity, status: severity === 'P0' || severity === 'P1' ? 'awaiting_human' : 'detected',
      automation: severity === 'P0' || severity === 'P1' ? 'stop_and_escalate' : 'read_only_diagnostics',
      human_acknowledgement_required: severity === 'P0' || severity === 'P1',
      idempotency_key: idempotencyKey, customer_consent_at: created, created_by: currentActor.id,
      created_at: created, updated_at: created
    };
    await vault.save('incident', incident);
    const event = {
      id: newId(), workspace_id: workspaceId, incident_id: incident.id, actor_id: currentActor.id,
      actor_email: currentActor.email, event_type: 'incident.created',
      metadata: { severity: incident.severity, status: incident.status }, created_at: created
    };
    await vault.save('incident_event', event);
    await writeAudit(vault, workspaceId, currentActor, 'incident.created', incident.id,
      { severity: incident.severity, status: incident.status });
    return incident;
  }

  async function transitionIncident(vault, workspaceId, incidentId, nextStatus, evidence, actor) {
    requireVault(vault);
    const currentActor = normalizeActor(actor);
    const ws = (await workspace(vault, workspaceId)).value;
    requireWorkspaceRole(ws, currentActor, ['owner', 'manager']);
    if (typeof incidentId !== 'string' || !Object.values(STATES).some(list => list.includes(nextStatus)) &&
        !Object.hasOwn(STATES, nextStatus)) fail('invalid_incident_transition');
    const row = (await records(vault, 'incident', workspaceId)).find(item => item.value.id === incidentId);
    if (!row) fail('incident_not_found');
    const current = row.value;
    if (!STATES[current.status] || !STATES[current.status].includes(nextStatus)) fail('invalid_state_transition');
    const proof = evidence && typeof evidence === 'object' ? evidence : {};
    const updatedAt = now();
    if (nextStatus === 'resolved') {
      if (proof.evidenceReviewed !== true || typeof proof.evidenceRef !== 'string' || !proof.evidenceRef.trim() ||
          proof.evidenceRef.length > 240 || typeof proof.verifiedAt !== 'string' || !Number.isFinite(Date.parse(proof.verifiedAt))) {
        fail('reviewed_resolution_evidence_required');
      }
      if ((current.severity === 'P0' || current.severity === 'P1') && proof.humanConfirmed !== true) {
        fail('human_confirmation_required');
      }
    }
    const updated = Object.assign({}, current, { status: nextStatus, updated_at: updatedAt });
    if (nextStatus === 'resolved') {
      updated.verified_at = proof.verifiedAt;
      updated.resolution_evidence_ref = proof.evidenceRef.trim();
      updated.human_confirmed_by = currentActor.id;
      updated.human_confirmation_at = updatedAt;
    }
    await vault.update(row.id, 'incident', updated);
    const event = {
      id: newId(), workspace_id: workspaceId, incident_id: incidentId, actor_id: currentActor.id,
      actor_email: currentActor.email, event_type: 'incident.status_changed',
      metadata: { from: current.status, to: nextStatus }, created_at: updatedAt
    };
    await vault.save('incident_event', event);
    await writeAudit(vault, workspaceId, currentActor, 'incident.status_changed', incidentId,
      { from: current.status, to: nextStatus });
    return updated;
  }

  async function listApprovals(vault, workspaceId, actor) {
    requireVault(vault);
    const ws = (await workspace(vault, workspaceId)).value;
    requireWorkspaceRole(ws, normalizeActor(actor), ['owner', 'manager']);
    return (await records(vault, 'approval', workspaceId)).map(row => row.value);
  }

  async function createApproval(vault, workspaceId, input, actor) {
    requireVault(vault);
    const currentActor = normalizeActor(actor);
    const ws = (await workspace(vault, workspaceId)).value;
    requireWorkspaceRole(ws, currentActor, ['owner', 'manager']);
    const body = input && typeof input === 'object' ? input : {};
    if (!Object.hasOwn(ACTIONS, body.agent_id) || !ACTIONS[body.agent_id].includes(body.action)) fail('approval_not_required_or_invalid_action');
    if (typeof body.payload !== 'string' || !body.payload.trim() || body.payload.length > 12000) fail('invalid_approval_payload');
    const created = now();
    const approval = {
      id: newId(), workspace_id: workspaceId, agent_id: body.agent_id, action: body.action,
      payload: body.payload, status: 'pending', expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      creator_id: currentActor.id, creator_email: currentActor.email, signoffs: [], created_at: created,
      updated_at: created, execution_status: 'not_executed'
    };
    await vault.save('approval', approval);
    await writeAudit(vault, workspaceId, currentActor, 'approval.requested', approval.id,
      { agent_id: approval.agent_id, action: approval.action });
    return approval;
  }

  async function signoffApproval(vault, workspaceId, approvalId, decision, actor) {
    requireVault(vault);
    const currentActor = normalizeActor(actor);
    const ws = (await workspace(vault, workspaceId)).value;
    const role = requireWorkspaceRole(ws, currentActor, ['owner', 'manager']);
    if (!['approved', 'rejected'].includes(decision)) fail('invalid_approval_decision');
    const row = (await records(vault, 'approval', workspaceId)).find(item => item.value.id === approvalId);
    if (!row) fail('approval_not_found');
    const approval = row.value;
    if (approval.status !== 'pending') fail('approval_not_pending');
    if (Date.parse(approval.expires_at) <= Date.now()) fail('approval_expired');
    if (approval.signoffs.some(item => item.approver_role === role)) fail('approval_role_already_signed');
    if (approval.signoffs.some(item => item.approver_id === currentActor.id)) fail('distinct_approver_required');
    const signoff = { approver_id: currentActor.id, approver_email: currentActor.email, approver_role: role, decision, created_at: now() };
    const signoffs = approval.signoffs.concat(signoff);
    let status = decision === 'rejected' ? 'rejected' : 'pending';
    const ownerApproved = signoffs.some(item => item.approver_role === 'owner' && item.decision === 'approved');
    const managerApproved = signoffs.some(item => item.approver_role === 'manager' && item.decision === 'approved');
    if (decision === 'approved' && ownerApproved && managerApproved) status = 'approved';
    const updated = Object.assign({}, approval, { signoffs, status, updated_at: now() });
    await vault.update(row.id, 'approval', updated);
    await writeAudit(vault, workspaceId, currentActor, 'approval.signoff_recorded', approvalId,
      { decision, approver_role: role, resulting_status: status });
    return updated;
  }

  async function listAudit(vault, workspaceId, actor) {
    requireVault(vault);
    const ws = (await workspace(vault, workspaceId)).value;
    requireWorkspaceRole(ws, normalizeActor(actor), ['owner', 'manager']);
    return (await records(vault, 'audit_event', workspaceId)).map(row => row.value);
  }

  return Object.freeze({
    listWorkspaces, createWorkspace, assignManager, listIncidents, listIncidentEvents,
    createIncident, transitionIncident, listApprovals, createApproval, signoffApproval, listAudit,
    constants: Object.freeze({ ACTIONS, STATES })
  });
});
