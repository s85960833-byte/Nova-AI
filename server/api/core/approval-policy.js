'use strict';
const TERMINAL_STATES = new Set(['approved', 'rejected', 'cancelled']);
function requiresApproval(contract, action) {
  if (!contract || typeof action !== 'string' || !action) return true;
  if (contract.requiresApprovalFor.includes(action)) return true;
  return !contract.allowedActions.includes(action);
}
function hasDualApproval(approval) {
  const signoffs = approval && Array.isArray(approval.signoffs) ? approval.signoffs : [];
  const owner = signoffs.find(item => item && item.approver_role === 'owner' && item.decision === 'approved' && typeof item.approver_id === 'string' && item.approver_id.length > 0);
  const manager = signoffs.find(item => item && item.approver_role === 'manager' && item.decision === 'approved' && typeof item.approver_id === 'string' && item.approver_id.length > 0);
  return Boolean(owner && manager && owner.approver_id !== manager.approver_id);
}
function canExecuteExternalAction(contract, action, approval) {
  if (!contract || contract.externalActionsEnabled !== true) return false;
  if (!contract.requiresApprovalFor.includes(action)) return false;
  return Boolean(approval && approval.status === 'approved' && approval.action === action && approval.owner_id &&
    approval.expires_at && Date.parse(approval.expires_at) > Date.now() && hasDualApproval(approval));
}
function transitionApproval(current, next) {
  if (!current || current.status !== 'pending') return { error: 'approval_not_pending' };
  if (!['approved', 'rejected', 'cancelled'].includes(next)) return { error: 'invalid_approval_transition' };
  if (next === 'approved' && !hasDualApproval(current)) return { error: 'dual_approval_required' };
  return { value: Object.freeze({ ...current, status: next }) };
}
module.exports = { TERMINAL_STATES, canExecuteExternalAction, hasDualApproval, requiresApproval, transitionApproval };
