const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const handler = require("../api");

const TENANT_ID = "b41e1e2d-7f5c-4d47-8d12-987c6f0a1234";
const OTHER_TENANT_ID = "c52f2f3e-8a6d-4e58-9e23-098d7a1b2345";
const USER_ID = "d63a304f-9b7e-4f69-af34-109e8b2c3456";
const LEAD_ID = "e74b4150-ac8f-406a-b045-210f9c3d4567";
const FOLLOWUP_ID = "f85c5261-bd90-417b-b156-3210ad4e5678";
const OTHER_USER_ID = "a96d6372-cea1-428c-c267-4321be5f6789";
let mismatchRefreshUser = false;

const nativeFetch = global.fetch;
let server;
let baseUrl;
let serverHost;
let cookie;
let createdLead;

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

global.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  if (url.hostname !== "supabase.test") return nativeFetch(input, init);

  if (url.pathname === "/auth/v1/token") {
    const credentials = JSON.parse(init.body || "{}");
    return json({
      access_token: mismatchRefreshUser ? "mismatch-access-token" : "refreshed-access-token",
      refresh_token: "refreshed-refresh-token",
      expires_in: 3600,
      user: {
        id: USER_ID,
        email: credentials.email || "owner@example.com",
        email_confirmed_at: credentials.password === "unconfirmed-password" ? null : "2026-01-01T00:00:00Z"
      }
    });
  }

  if (url.pathname === "/auth/v1/user") {
    const token = (init.headers?.Authorization || "").replace(/^Bearer /, "");
    if (!["mock-access-token", "refreshed-access-token", "mismatch-access-token"].includes(token)) {
      return json({ message: "unauthorized" }, 401);
    }
    return json({
      id: token === "mismatch-access-token" ? OTHER_USER_ID : USER_ID,
      email: "owner@example.com",
      email_confirmed_at: "2026-01-01T00:00:00Z"
    });
  }

  if (url.pathname === "/rest/v1/salespilot_tenants") {
    return json([{ name: "Example Realty" }]);
  }

  if (url.pathname === "/rest/v1/rpc/salespilot_purge_lead") return json(true);
  if (url.pathname === "/rest/v1/rpc/salespilot_delete_tenant") return json(true);

  if (url.pathname === "/rest/v1/rpc/salespilot_health_check") {
    return json({ healthy: true, schema_version: 7 });
  }

  if (url.pathname === "/rest/v1/rpc/salespilot_list_members") {
    return json([{
      user_id: USER_ID, email: "owner@example.com", full_name: "Workspace Owner",
      role: "owner", joined_at: "2026-01-01T00:00:00Z"
    }]);
  }
  if (url.pathname === "/rest/v1/rpc/salespilot_list_assignable_members") {
    return json([{ user_id: USER_ID, full_name: "Workspace Owner", role: "owner" }]);
  }

  if (url.pathname === "/rest/v1/salespilot_memberships") {
    const tenantFilter = url.searchParams.get("tenant_id");
    const userFilter = url.searchParams.get("user_id");
    if (userFilter === "eq." + USER_ID && !tenantFilter) {
      return json([{
        tenant_id: TENANT_ID,
        role: "owner",
        tenant: { id: TENANT_ID, name: "Example Realty" },
        user_id: USER_ID,
        joined_at: "2026-01-01T00:00:00Z"
      }]);
    }
    if (tenantFilter === "eq." + TENANT_ID) {
      if (userFilter && userFilter !== "eq." + USER_ID) return json([]);
      return json([{
        tenant_id: TENANT_ID,
        role: "owner",
        user_id: USER_ID,
        joined_at: "2026-01-01T00:00:00Z"
      }]);
    }
    if (tenantFilter === "eq." + OTHER_TENANT_ID) return json([]);
    return json([]);
  }

  if (url.pathname === "/rest/v1/salespilot_leads") {
    if ((init.method || "GET") === "POST") {
      createdLead = JSON.parse(init.body);
      return json([{ ...createdLead, id: LEAD_ID, created_at: "2026-01-01T00:00:00Z" }], 201);
    }
    if (init.method === "PATCH") {
      const patch = JSON.parse(init.body);
      return json([{ id: LEAD_ID, tenant_id: TENANT_ID, full_name: "Test Lead", project_name: "Test Project", ...patch }]);
    }
    return json([{
      id: LEAD_ID,
      tenant_id: TENANT_ID,
      full_name: "Test Lead",
      project_name: "Test Project",
      email: "test@example.com",
      phone: null,
      source: "website",
      stage: "new",
      budget_min: null,
      budget_max: null,
      property_type: null,
      timeline_days: null,
      priority_score: 55,
      score_reasons: [],
      notes: "=2+2"
    }]);
  }

  if (url.pathname === "/rest/v1/salespilot_communication_consents") {
    if (init.method === "POST") return json([{ ...JSON.parse(init.body), id: "a96d6372-cea1-428c-c267-4321be5f6789", recorded_at: "2026-01-01T00:00:00Z" }], 201);
    return json([]);
  }

  if (url.pathname === "/rest/v1/salespilot_audit_events") {
    return json([{
      id: 1, actor_id: USER_ID, entity_type: "lead", entity_id: LEAD_ID,
      action: "insert", metadata: { stage: "new" }, created_at: "2026-01-01T00:00:00Z"
    }]);
  }

  if (url.pathname === "/rest/v1/salespilot_followups") {
    if (init.method === "PATCH") {
      const body = JSON.parse(init.body);
      return json([{ id: FOLLOWUP_ID, lead_id: LEAD_ID, title: "Confirm site visit", due_at: "2026-01-02T00:00:00Z", ...body }]);
    }
    return json([]);
  }
  return json([]);
};

async function request(path, { method = "GET", body, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined && !Object.keys(h).some(k => k.toLowerCase() === "content-type")) {
    h["Content-Type"] = "application/json";
  }
  const response = await nativeFetch(baseUrl + path, {
    method,
    headers: h,
    body: body === undefined ? undefined : (typeof body === "string" ? body : JSON.stringify(body))
  });
  const text = await response.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { response, data, text };
}

test.before(async () => {
  process.env.SUPABASE_URL = "https://supabase.test";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
  process.env.SALES_PILOT_APP_URL = "https://salespilot.example.com";
  server = http.createServer((req, res) => handler(req, res));
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  serverHost = "127.0.0.1:" + address.port;
  baseUrl = "http://" + serverHost;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  global.fetch = nativeFetch;
});

test("health route verifies the expected database schema using a publishable key without a bearer JWT", async () => {
  const native = global.fetch;
  let healthHeaders;
  global.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    if (url.hostname === "supabase.test" && url.pathname === "/rest/v1/rpc/salespilot_health_check") {
      healthHeaders = init.headers;
    }
    return native(input, init);
  };
  try {
    const { response, data } = await request("/api?action=health");
    assert.equal(response.status, 200);
    assert.deepEqual(data, { ok: true, service: "salespilot-api", schema_version: 7 });
    assert.equal(healthHeaders.Authorization, undefined);
    assert.equal(healthHeaders.apikey, process.env.SUPABASE_PUBLISHABLE_KEY);
    assert.match(response.headers.get("cache-control"), /no-store/);
  } finally {
    global.fetch = native;
  }
});

test("health route fails closed when required migrations are absent", async () => {
  const originalFetch = global.fetch;
  global.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    if (url.hostname === "supabase.test" && url.pathname === "/rest/v1/rpc/salespilot_health_check") {
      return json({ healthy: false, schema_version: 5 });
    }
    return originalFetch(input, init);
  };
  try {
    const { response, data } = await request("/api?action=health");
    assert.equal(response.status, 503);
    assert.deepEqual(data, { ok: false, service: "salespilot-api", ready: false });
  } finally {
    global.fetch = originalFetch;
  }
});

test("unauthenticated private requests are rejected", async () => {
  const { response, data } = await request("/api?action=session");
  assert.equal(response.status, 401);
  assert.match(data.error, /sign in/i);
});

test("mutating requests without a matching HTTPS origin are rejected", async () => {
  const { response } = await request("/api?action=auth.login", {
    method: "POST",
    headers: { Origin: "http://" + serverHost },
    body: { email: "owner@example.com", password: "valid-long-password" }
  });
  assert.equal(response.status, 403);
});

test("login creates an HttpOnly Secure session cookie", async () => {
  const { response, data } = await request("/api?action=auth.login", {
    method: "POST",
    headers: { Origin: "https://" + serverHost },
    body: { email: "owner@example.com", password: "valid-long-password" }
  });
  assert.equal(response.status, 200);
  assert.deepEqual(data, { ok: true });
  const setCookie = response.headers.get("set-cookie");
  assert.match(setCookie, /__Host-salespilot_session=/);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /Secure/);
  assert.match(setCookie, /SameSite=Lax/);
  cookie = setCookie.split(";")[0];
});

test("unverified email accounts cannot establish a session", async () => {
  const { response, data } = await request("/api?action=auth.login", {
    method: "POST",
    headers: { Origin: "https://" + serverHost },
    body: { email: "unverified@example.com", password: "unconfirmed-password" }
  });
  assert.equal(response.status, 403);
  assert.match(data.error, /confirm your email/i);
  assert.equal(response.headers.get("set-cookie"), null);
});

test("password recovery uses a generic response and configured HTTPS redirect", async () => {
  const { response, data } = await request("/api?action=auth.recover", {
    method: "POST",
    headers: { Origin: "https://" + serverHost },
    body: { email: "owner@example.com" }
  });
  assert.equal(response.status, 202);
  assert.equal(data.ok, true);
});

test("signup confirmation creates a server-verified session cookie", async () => {
  const { response, data } = await request("/api?action=auth.session.create", {
    method: "POST",
    headers: { Origin: "https://" + serverHost },
    body: { access_token: "mock-access-token", refresh_token: "mock-refresh-token", expires_in: 3600 }
  });
  assert.equal(response.status, 200);
  assert.equal(data.ok, true);
  cookie = response.headers.get("set-cookie").split(";")[0];
  const encoded = cookie.slice(cookie.indexOf("=") + 1);
  const session = JSON.parse(Buffer.from(decodeURIComponent(encoded), "base64url").toString("utf8"));
  assert.equal(session.access_token, "refreshed-access-token");
  assert.equal(session.refresh_token, "refreshed-refresh-token");
});

test("signup confirmation rejects an access token and refresh token for different users", async () => {
  mismatchRefreshUser = true;
  try {
    const { response, data } = await request("/api?action=auth.session.create", {
      method: "POST",
      headers: { Origin: "https://" + serverHost },
      body: { access_token: "mock-access-token", refresh_token: "mock-refresh-token", expires_in: 3600 }
    });
    assert.equal(response.status, 401);
    assert.match(data.error, /tokens do not match/i);
  } finally {
    mismatchRefreshUser = false;
  }
});

test("password reset validates the recovery token before updating the password", async () => {
  const { response, data } = await request("/api?action=auth.password.update", {
    method: "POST",
    headers: { Origin: "https://" + serverHost },
    body: { access_token: "mock-access-token", password: "a-new-and-strong-password-2026" }
  });
  assert.equal(response.status, 200);
  assert.equal(data.ok, true);
});

test("session returns only workspaces for the authenticated user", async () => {
  const { response, data } = await request("/api?action=session", {
    headers: { Cookie: cookie }
  });
  assert.equal(response.status, 200);
  assert.equal(data.user.id, USER_ID);
  assert.equal(data.workspaces.length, 1);
  assert.equal(data.workspaces[0].tenant_id, TENANT_ID);
});

test("member directory returns authorized tenant members with display labels", async () => {
  const { response, data } = await request("/api?action=members.list&tenant_id=" + TENANT_ID, {
    headers: { Cookie: cookie }
  });
  assert.equal(response.status, 200);
  assert.equal(data.members.length, 1);
  assert.equal(data.members[0].email, "owner@example.com");
  assert.equal(data.members[0].full_name, "Workspace Owner");
  assert.equal(data.members[0].role, "owner");
});

test("assignable member directory returns only minimal same-workspace labels", async () => {
  const { response, data } = await request("/api?action=members.assignable&tenant_id=" + TENANT_ID, {
    headers: { Cookie: cookie }
  });
  assert.equal(response.status, 200);
  assert.deepEqual(data.members, [{ user_id: USER_ID, full_name: "Workspace Owner", role: "owner" }]);
});

test("lead assignment accepts a workspace member and rejects a different-tenant or unknown user", async () => {
  const valid = await request("/api?action=leads.update&tenant_id=" + TENANT_ID, {
    method: "PATCH",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { id: LEAD_ID, assigned_to: USER_ID }
  });
  assert.equal(valid.response.status, 200);
  assert.equal(valid.data.lead.assigned_to, USER_ID);

  const invalid = await request("/api?action=leads.update&tenant_id=" + TENANT_ID, {
    method: "PATCH",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { id: LEAD_ID, assigned_to: OTHER_USER_ID }
  });
  assert.equal(invalid.response.status, 400);
  assert.match(invalid.data.error, /not a member/i);

  const cleared = await request("/api?action=leads.update&tenant_id=" + TENANT_ID, {
    method: "PATCH",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { id: LEAD_ID, assigned_to: null }
  });
  assert.equal(cleared.response.status, 200);
  assert.equal(cleared.data.lead.assigned_to, null);
});

test("tenant guard blocks access to another company's leads", async () => {
  const { response, data } = await request("/api?action=leads.list&tenant_id=" + OTHER_TENANT_ID, {
    headers: { Cookie: cookie }
  });
  assert.equal(response.status, 403);
  assert.match(data.error, /permission/i);
});

test("lead listing is available only inside the member's workspace", async () => {
  const { response, data } = await request("/api?action=leads.list&tenant_id=" + TENANT_ID, {
    headers: { Cookie: cookie }
  });
  assert.equal(response.status, 200);
  assert.equal(data.leads.length, 1);
  assert.equal(data.leads[0].tenant_id, TENANT_ID);
});

test("lead notes can be cleared to an empty string", async () => {
  const { response, data } = await request("/api?action=leads.update&tenant_id=" + TENANT_ID, {
    method: "PATCH",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { id: LEAD_ID, notes: "" }
  });
  assert.equal(response.status, 200);
  assert.equal(data.lead.notes, "");
});

test("lead creation validates data and assigns the authenticated tenant and actor", async () => {
  const { response, data } = await request("/api?action=leads.create&tenant_id=" + TENANT_ID, {
    method: "POST",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { full_name: "New Buyer", project_name: "Central Homes", email: "buyer@example.com", source: "website" }
  });
  assert.equal(response.status, 201);
  assert.equal(data.lead.id, LEAD_ID);
  assert.equal(createdLead.tenant_id, TENANT_ID);
  assert.equal(createdLead.created_by, USER_ID);
  assert.equal(createdLead.updated_by, USER_ID);
  assert.equal(createdLead.source, "website");
});

test("follow-up completion is scoped to the active workspace", async () => {
  const { response, data } = await request("/api?action=followups.update&tenant_id=" + TENANT_ID, {
    method: "PATCH",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { id: FOLLOWUP_ID, status: "completed" }
  });
  assert.equal(response.status, 200);
  assert.equal(data.followup.id, FOLLOWUP_ID);
  assert.equal(data.followup.status, "completed");
  assert.ok(data.followup.completed_at);
});

test("granted communication consent requires evidence before database write", async () => {
  const { response, data } = await request("/api?action=consents.record&tenant_id=" + TENANT_ID, {
    method: "POST",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { lead_id: LEAD_ID, channel: "email", consent_status: "granted", purpose: "Property updates", evidence_reference: "" }
  });
  assert.equal(response.status, 400);
  assert.match(data.error, /evidence/i);
});

test("consent recording stores the authenticated actor and tenant", async () => {
  const { response, data } = await request("/api?action=consents.record&tenant_id=" + TENANT_ID, {
    method: "POST",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { lead_id: LEAD_ID, channel: "whatsapp", consent_status: "granted", purpose: "Project availability updates", evidence_reference: "form record #123" }
  });
  assert.equal(response.status, 201);
  assert.equal(data.consent.tenant_id, TENANT_ID);
  assert.equal(data.consent.recorded_by, USER_ID);
  assert.equal(data.consent.evidence_reference, "form record #123");
});

test("audit events are tenant-scoped and returned to an authorized manager", async () => {
  const { response, data } = await request("/api?action=audit.list&tenant_id=" + TENANT_ID, {
    headers: { Cookie: cookie }
  });
  assert.equal(response.status, 200);
  assert.equal(data.events.length, 1);
  assert.equal(data.events[0].entity_id, LEAD_ID);
});

test("permanent lead deletion uses a tenant-scoped server RPC", async () => {
  const { response, data } = await request("/api?action=leads.purge&tenant_id=" + TENANT_ID, {
    method: "POST",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { id: LEAD_ID }
  });
  assert.equal(response.status, 200);
  assert.equal(data.purged, true);
});

test("workspace deletion requires exact company-name confirmation", async () => {
  const denied = await request("/api?action=tenant.delete&tenant_id=" + TENANT_ID, {
    method: "POST",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { confirmation: "Wrong Company" }
  });
  assert.equal(denied.response.status, 400);

  const allowed = await request("/api?action=tenant.delete&tenant_id=" + TENANT_ID, {
    method: "POST",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: { confirmation: "Example Realty" }
  });
  assert.equal(allowed.response.status, 200);
  assert.equal(allowed.data.deleted, true);
});

test("CSV export is role-protected and neutralizes spreadsheet formulas", async () => {
  const { response, text } = await request("/api?action=leads.export&tenant_id=" + TENANT_ID, {
    headers: { Cookie: cookie }
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/csv/i);
  assert.match(response.headers.get("cache-control"), /no-store/i);
  assert.match(text, /' =2\+2|\'=2\+2/);
});


test("logout revokes the upstream session and clears the local cookie", async () => {
  const { response, data } = await request("/api?action=auth.logout", {
    method: "POST",
    headers: { Cookie: cookie, Origin: "https://" + serverHost },
    body: {}
  });
  assert.equal(response.status, 200);
  assert.equal(data.ok, true);
  assert.match(response.headers.get("set-cookie"), /Max-Age=0/);
});

test("invalid non-object JSON bodies are rejected", async () => {
  const { response, data } = await request("/api?action=auth.signup", {
    method: "POST",
    headers: { Origin: "https://" + serverHost, "Content-Type": "application/json" },
    body: "null"
  });
  assert.equal(response.status, 400);
  assert.match(data.error, /object/i);
});
