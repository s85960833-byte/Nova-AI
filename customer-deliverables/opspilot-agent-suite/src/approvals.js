'use strict';

const REQUIRED_APPROVER_ROLES = Object.freeze(['owner','manager']);

function createApprovalRequest(input) {
  if (!input || typeof input !== 'object') throw new TypeError('approval_input_required');
  const tenantId = typeof input.tenantId === 'string' ? input.tenantId.trim() : '';
  const action = typeof input.action === 'string' ? input.action.trim() : '';
  const requester = input.requestedBy && typeof input.requestedBy.userId === 'string' ? input.requestedBy : null;
  const resourceRef = typeof input.resourceRef === 'string' ? input.resourceRef.trim() : '';
  if (!tenantId || tenantId.length > 128) throw new TypeError('approval_tenant_required');
  if (!/^[a-z][a-z0-9_]{1,63}$/.test(action)) throw new TypeError('approval_action_invalid');
  if (!requester || !requester.userId.trim() || requester.userId.length > 128) throw new TypeError('approval_requester_invalid');
  if (!resourceRef || resourceRef.length > 256) throw new TypeError('approval_resource_required');
  const expiry = Date.parse(input.expiresAt || '');
  if (!Number.isFinite(expiry) || expiry <= Date.now()) throw new TypeError('approval_expiry_invalid');
  return Object.freeze({
    id:typeof input.id === 'string' && input.id.trim() ? input.id.trim() : null,
    tenantId,action,resourceRef,
    requestedBy:Object.freeze({userId:requester.userId.trim(),role:requester.role||null}),
    requiredApproverRoles:REQUIRED_APPROVER_ROLES.slice(),
    signoffs:Object.freeze([]),
    status:'pending',
    createdAt:new Date().toISOString(),
    expiresAt:new Date(expiry).toISOString()
  });
}

function signApproval(approval, approver, decision, now = Date.now()) {
  if (!approval || approval.status !== 'pending') throw new Error('approval_not_pending');
  if (Date.parse(approval.expiresAt) <= now) throw new Error('approval_expired');
  if (!approver || typeof approver.userId !== 'string' || !approver.userId.trim()) throw new Error('approver_identity_required');
  if (approver.tenantId !== approval.tenantId || approver.membershipActive !== true) throw new Error('approver_tenant_access_denied');
  if (!REQUIRED_APPROVER_ROLES.includes(approver.role)) throw new Error('approver_role_forbidden');
  if (approver.userId === approval.requestedBy.userId) throw new Error('requester_cannot_approve_own_request');
  if (!['approved','rejected'].includes(decision)) throw new Error('approval_decision_invalid');
  if (approval.signoffs.some(item => item.userId === approver.userId || item.role === approver.role)) throw new Error('duplicate_approver_signoff');
  const signoffs=approval.signoffs.concat([Object.freeze({
    userId:approver.userId,role:approver.role,decision,signedAt:new Date(now).toISOString()
  })]);
  let status='pending';
  if(decision==='rejected') status='rejected';
  else {
    const roles=new Set(signoffs.filter(x=>x.decision==='approved').map(x=>x.role));
    const users=new Set(signoffs.filter(x=>x.decision==='approved').map(x=>x.userId));
    if(REQUIRED_APPROVER_ROLES.every(role=>roles.has(role)) && users.size>=2) status='approved';
  }
  return Object.freeze({...approval,signoffs:Object.freeze(signoffs),status});
}

// Deliberately no external-action executor, even after a fully approved record.
function canExecuteExternalAction() { return false; }

module.exports = { REQUIRED_APPROVER_ROLES, createApprovalRequest, signApproval, canExecuteExternalAction };
