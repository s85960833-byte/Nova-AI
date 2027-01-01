'use strict';

const ALLOWED_RUN_ROLES = new Set(['owner', 'admin', 'operator', 'analyst']);

function resolveExecutionContext(authorize, agentId, requestedTenantId) {
  if (typeof authorize !== 'function') throw new TypeError('server_authorization_callback_required');
  if (typeof requestedTenantId !== 'string' || !requestedTenantId.trim() || requestedTenantId.length > 128) {
    throw new TypeError('tenant_id_required');
  }
  return Promise.resolve(authorize({ agentId, requestedTenantId: requestedTenantId.trim() }))
    .then((access) => {
      if (!access || access.authorized !== true || access.membershipActive !== true) throw new Error('agent_execution_forbidden');
      if (typeof access.tenantId !== 'string' || access.tenantId !== requestedTenantId.trim()) throw new Error('tenant_scope_mismatch');
      if (typeof access.userId !== 'string' || !access.userId.trim() || access.userId.length > 128) throw new Error('authenticated_user_required');
      if (!ALLOWED_RUN_ROLES.has(access.role)) throw new Error('agent_role_forbidden');
      return Object.freeze({ tenantId: access.tenantId, userId: access.userId, role: access.role });
    });
}

function buildAuditEvent({ agentId, access, startedAt, completedAt, model, promptTokens, completionTokens }) {
  if (!access || typeof access.tenantId !== 'string' || typeof access.userId !== 'string') throw new TypeError('verified_access_context_required');
  return Object.freeze({
    eventType:'agent.run.completed',
    tenantId:access.tenantId,
    actorId:access.userId,
    actorRole:access.role,
    agentId,
    startedAt,
    completedAt,
    status:'draft',
    model:typeof model === 'string' ? model.slice(0,120) : null,
    promptTokens:Number.isInteger(promptTokens) ? promptTokens : null,
    completionTokens:Number.isInteger(completionTokens) ? completionTokens : null,
    humanReviewRequired:true,
    externalActionsPerformed:false
  });
}

module.exports = { ALLOWED_RUN_ROLES, resolveExecutionContext, buildAuditEvent };
