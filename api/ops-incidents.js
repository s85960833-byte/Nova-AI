'use strict';

const { blockCloudBusinessRecords } = require('../server/api/core/cloud-records-policy');

const { isSameOrigin, methodNotAllowed, readJson, sendJson } = require('../server/api/lib/http');
const { getSupabaseConfig, getUserSession } = require('../server/api/lib/auth');
const { getTenantScope } = require('../server/api/lib/tenant-scope');
const { normalizeIncident, transitionIncident } = require('../server/api/core/incident-lifecycle');

function authHeaders(config, token, extra) {
  return Object.assign({
    apikey: config.key,
    Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json'
  }, extra || {});
}

module.exports = async function opsIncidents(req, res) {
  if (!['GET', 'POST', 'PATCH'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
  if (blockCloudBusinessRecords(res, 'incident records and incident audit')) return;
  if (req.method !== 'GET' && !isSameOrigin(req)) return sendJson(res, 403, { error: 'same_origin_required' });

  const config = getSupabaseConfig();
  if (!config) return sendJson(res, 503, { error: 'service_not_configured' });
  const state = await getUserSession(req, res);
  if (!state.user) return sendJson(res, state.configured ? 401 : 503, { error: state.configured ? 'authentication_required' : 'service_not_configured' });

  try {
    const body = req.method === 'GET' ? null : await readJson(req);
    const scope = getTenantScope(req, body || undefined);
    if (!scope.id) return sendJson(res, 400, { error: 'tenant_id_required' });

    const tenantState = await fetch(config.url + '/rest/v1/ops_pilot_tenants?select=id,status&id=eq.' +
      encodeURIComponent(scope.id) + '&status=eq.active&limit=1', {
      headers: { apikey: config.key, Authorization: 'Bearer ' + state.session.access_token },
      signal: AbortSignal.timeout(10000)
    });
    if (!tenantState.ok) return sendJson(res, 502, { error: 'tenant_status_unavailable' });
    const activeTenants = await tenantState.json();
    if (!Array.isArray(activeTenants) || !activeTenants.length) return sendJson(res, 403, { error: 'tenant_not_active_or_not_authorized' });

    const membership = await fetch(config.url + '/rest/v1/ops_pilot_tenant_memberships?select=role&tenant_id=eq.' +
      encodeURIComponent(scope.id) + '&user_id=eq.' + encodeURIComponent(state.user.id), {
      headers: authHeaders(config, state.session.access_token),
      signal: AbortSignal.timeout(10000)
    });
    if (!membership.ok) return sendJson(res, membership.status === 401 || membership.status === 403 ? 403 : 503, { error: 'tenant_membership_unavailable' });
    const memberships = await membership.json();
    const role = Array.isArray(memberships) && memberships[0] ? memberships[0].role : null;
    if (!role) return sendJson(res, 403, { error: 'tenant_membership_required' });

    if (req.method === 'GET') {
      const requestUrl = new URL(req.url || '/', 'https://' + String(req.headers.host || 'localhost'));
      if (requestUrl.searchParams.get('view') === 'events') {
        const eventResponse = await fetch(config.url + '/rest/v1/ops_pilot_incident_events?select=id,tenant_id,incident_id,actor_id,event_type,metadata,created_at&' +
          scope.filter + '&order=created_at.desc&limit=100', {
          headers: authHeaders(config, state.session.access_token),
          signal: AbortSignal.timeout(10000)
        });
        if (!eventResponse.ok) return sendJson(res, eventResponse.status === 401 || eventResponse.status === 403 ? 403 : 502, { error: 'incident_audit_unavailable' });
        return sendJson(res, 200, { events: await eventResponse.json() });
      }
      const response = await fetch(config.url + '/rest/v1/ops_pilot_incidents?select=id,tenant_id,asset_id,title,summary,source,occurred_at,severity,status,automation,human_acknowledgement_required,observations,verified_at,resolution_evidence_ref,created_at,updated_at&' +
        scope.filter + '&order=created_at.desc&limit=100', {
        headers: authHeaders(config, state.session.access_token),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, 502, { error: 'incident_list_unavailable' });
      return sendJson(res, 200, { incidents: await response.json() });
    }

    if (!['owner', 'admin', 'operator'].includes(role)) return sendJson(res, 403, { error: 'tenant_operator_role_required' });

    if (req.method === 'POST') {
      if (body.source !== undefined && body.source !== 'customer_operator') return sendJson(res, 400, { error: 'connector_source_not_verified' });
      const normalized = normalizeIncident(Object.assign({}, body, { source: 'customer_operator',
        tenantId: scope.id,
        customerConsent: body.customerConsent === true,
        scopeVerified: false
      }));
      if (!normalized.value) return sendJson(res, 400, { error: normalized.error });
      const incident = normalized.value;
      const response = await fetch(config.url + '/rest/v1/ops_pilot_incidents?select=id,tenant_id,asset_id,title,summary,source,occurred_at,severity,status,automation,human_acknowledgement_required,created_at', {
        method: 'POST',
        headers: authHeaders(config, state.session.access_token, { Prefer: 'return=representation' }),
        body: JSON.stringify({
          tenant_id: scope.id,
          created_by: state.user.id,
          idempotency_key: incident.idempotencyKey,
          asset_id: incident.assetId,
          title: incident.title,
          summary: incident.summary,
          source: incident.source,
          occurred_at: incident.occurredAt,
          severity: incident.severity,
          status: incident.status,
          automation: incident.automation,
          human_acknowledgement_required: incident.humanAcknowledgementRequired,
          customer_consent_at: new Date().toISOString(),
          scope_verified_at: null
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return sendJson(res, response.status === 409 ? 409 : response.status === 401 || response.status === 403 ? 403 : 502, { error: response.status === 409 ? 'duplicate_incident_key' : 'incident_create_failed' });
      const rows = await response.json();
      return sendJson(res, 201, { incident: rows[0] || null, externalActionsPerformed: false });
    }

    if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id) || typeof body.status !== 'string') {
      return sendJson(res, 400, { error: 'invalid_incident_transition' });
    }
    const lookup = await fetch(config.url + '/rest/v1/ops_pilot_incidents?select=id,tenant_id,asset_id,title,severity,status,verified_at,human_confirmation_at,human_confirmed_by&' +
      scope.filter + '&id=eq.' + encodeURIComponent(body.id) + '&limit=1', {
      headers: authHeaders(config, state.session.access_token),
      signal: AbortSignal.timeout(10000)
    });
    if (!lookup.ok) return sendJson(res, 502, { error: 'incident_lookup_failed' });
    const rows = await lookup.json();
    const current = rows[0];
    if (!current) return sendJson(res, 404, { error: 'incident_not_found' });
    const transition = transitionIncident(current, body.status, {
      evidenceReviewed: body.evidenceReviewed === true,
      humanConfirmed: body.humanConfirmed === true,
      verifiedAt: body.verifiedAt,
      evidenceRef: body.evidenceRef
    });
    if (!transition.value) return sendJson(res, 409, { error: transition.error });
    const patch = { status: transition.value.status, updated_at: new Date().toISOString() };
    if (transition.value.status === 'resolved') {
      patch.verified_at = transition.value.verifiedAt;
      patch.resolution_evidence_ref = transition.value.resolutionEvidenceRef;
      // The database trigger derives the authenticated resolver/acknowledger from auth.uid().
      // Never accept actor identity or confirmation timestamps from API-supplied column values.
    }
    const updated = await fetch(config.url + '/rest/v1/ops_pilot_incidents?id=eq.' + encodeURIComponent(body.id) +
      '&' + scope.filter + '&status=eq.' + encodeURIComponent(current.status) + '&select=id,status,severity,verified_at,human_confirmation_at,human_confirmed_by,updated_at', {
      method: 'PATCH',
      headers: authHeaders(config, state.session.access_token, { Prefer: 'return=representation' }),
      body: JSON.stringify(patch),
      signal: AbortSignal.timeout(10000)
    });
    if (!updated.ok) return sendJson(res, 502, { error: 'incident_update_failed' });
    const updatedRows = await updated.json();
    if (!updatedRows[0]) return sendJson(res, 409, { error: 'incident_changed_retry' });
    return sendJson(res, 200, { incident: updatedRows[0], externalActionsPerformed: false });
  } catch (error) {
    return sendJson(res, error.statusCode || 502, {
      error: error.statusCode === 400 ? 'invalid_tenant_id' :
        error.statusCode === 413 ? 'payload_too_large' : 'incident_request_failed'
    });
  }
};
