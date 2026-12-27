'use strict';

function authHeaders(config, token) {
  return { apikey: config.key, Authorization: 'Bearer ' + token };
}

// A tenant-scoped request must prove both that the tenant is active and that
// the authenticated user is currently a member. RLS remains the final boundary.
async function checkTenantAccess(config, accessToken, userId, tenantId, allowedRoles) {
  if (!tenantId) return { ok: false, status: 400, error: 'tenant_id_required' };
  if (typeof userId !== 'string' || !userId) return { ok: false, status: 401, error: 'authentication_required' };
  try {
    const tenantResponse = await fetch(config.url + '/rest/v1/ops_pilot_tenants?select=id,status&id=eq.' +
      encodeURIComponent(tenantId) + '&status=eq.active&limit=1', {
      headers: authHeaders(config, accessToken),
      signal: AbortSignal.timeout(10000)
    });
    if (!tenantResponse.ok) {
      return { ok: false, status: tenantResponse.status === 401 || tenantResponse.status === 403 ? 403 : 503,
        error: 'tenant_status_unavailable' };
    }
    const tenants = await tenantResponse.json();
    if (!Array.isArray(tenants) || !tenants.length) {
      return { ok: false, status: 403, error: 'tenant_not_active_or_not_authorized' };
    }

    const memberResponse = await fetch(config.url + '/rest/v1/ops_pilot_tenant_memberships?select=role&tenant_id=eq.' +
      encodeURIComponent(tenantId) + '&user_id=eq.' + encodeURIComponent(userId) + '&limit=1', {
      headers: authHeaders(config, accessToken),
      signal: AbortSignal.timeout(10000)
    });
    if (!memberResponse.ok) {
      return { ok: false, status: memberResponse.status === 401 || memberResponse.status === 403 ? 403 : 503,
        error: 'tenant_membership_unavailable' };
    }
    const memberships = await memberResponse.json();
    const role = Array.isArray(memberships) && memberships[0] ? memberships[0].role : null;
    if (!role) return { ok: false, status: 403, error: 'tenant_membership_required' };
    if (Array.isArray(allowedRoles) && !allowedRoles.includes(role)) {
      return { ok: false, status: 403, error: 'tenant_operator_role_required' };
    }
    return { ok: true, role };
  } catch {
    return { ok: false, status: 503, error: 'tenant_access_unavailable' };
  }
}

module.exports = { checkTenantAccess };
