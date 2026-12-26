'use strict';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getTenantScope(req, body) {
  let value;
  if (body !== undefined) {
    value = body && body.tenant_id;
  } else {
    let parsed;
    try {
      parsed = new URL(req.url || '/', 'https://' + String(req.headers.host || 'localhost'));
    } catch {
      const error = new Error('invalid_tenant_id');
      error.statusCode = 400;
      throw error;
    }
    value = parsed.searchParams.get('tenant_id');
  }
  if (value === undefined || value === null || value === '') {
    return { id: null, filter: 'tenant_id=is.null' };
  }
  if (typeof value !== 'string' || !UUID_RE.test(value)) {
    const error = new Error('invalid_tenant_id');
    error.statusCode = 400;
    throw error;
  }
  return { id: value, filter: 'tenant_id=eq.' + encodeURIComponent(value) };
}

module.exports = { getTenantScope };
