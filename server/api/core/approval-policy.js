'use strict';

const TERMINAL_STATES = new Set(['approved', 'rejected', 'cancelled']);

function requiresApproval(contract, action) {
  if (!contract || typeof action !== 'string' || !action) return true;
  if (contract.requiresApprovalFor.includes(action)) return true;
  // Unknown actions fail closed. Only contract-declared actions are eligible
  // for the no-approval path, and those are still non-executing in this release.
  return !contract.allowedActions.includes(action);
}

function canExecuteExternalAction(contract, action, approval) {
  if (!contract || contract.externalActionsEnabled !== true) return false;
  if (!contract.requiresApprovalFor.includes(action)) return false;
  return Boolean(approval && approval.status === 'approved' &&
    approval.action === action && approval.owner_id &&
    approval.expires_at && Date.parse(approval.expires_at) > Date.now());
}

function transitionApproval(current, next) {
  if (!current || current.status !== 'pending') return { error: 'approval_not_pending' };
  if (!['approved', 'rejected', 'cancelled'].includes(next)) return { error: 'invalid_approval_transition' };
  return { value: Object.freeze({ ...current, status: next }) };
}

module.exports = { TERMINAL_STATES, canExecuteExternalAction, requiresApproval, transitionApproval };
