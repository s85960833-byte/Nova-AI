const crypto = require("node:crypto");
const {
  STAGES, SOURCES, config, appOrigin, send, readBody, setSessionCookie, clearSessionCookie,
  supabaseAuth, rest, currentSession, checkSameOrigin, validUuid, cleanText, scoreLead
} = require("./_lib");

function queryPath(table, params) {
  const query = new URLSearchParams(params);
  return table + "?" + query.toString();
}

async function requireTenantRole(session, tenantId, allowedRoles) {
  if (!validUuid(tenantId)) {
    const err = new Error("A valid company workspace is required.");
    err.status = 400;
    throw err;
  }
  const params = {
    select: "tenant_id,role",
    tenant_id: "eq." + tenantId,
    user_id: "eq." + session.user.id,
    limit: "1"
  };
  const rows = await rest(queryPath("salespilot_memberships", params), session.accessToken);
  const membership = Array.isArray(rows) ? rows[0] : null;
  if (!membership || !allowedRoles.includes(membership.role)) {
    const err = new Error("You do not have permission to access this workspace.");
    err.status = 403;
    throw err;
  }
  return membership;
}

async function handle(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (["POST", "PATCH", "DELETE"].includes(req.method) && !checkSameOrigin(req)) {
    return send(res, 403, { error: "Request origin could not be verified." });
  }

  const url = new URL(req.url, "https://" + (req.headers.host || "localhost"));
  const action = url.searchParams.get("action") || "";
  if (req.method === "GET" && action === "health") {
    try {
      const { url, key } = config();
      appOrigin();
      const response = await fetch(url + "/rest/v1/rpc/salespilot_health_check", {
        method: "POST",
        headers: {
          apikey: key,
          ...(!key.startsWith("sb_publishable_") ? { Authorization: "Bearer " + key } : {}),
          "Content-Type": "application/json"
        },
        body: "{}"
      });
      if (!response.ok) throw new Error("SalesPilot database readiness check failed.");
      const status = await response.json();
      if (!status || status.healthy !== true || Number(status.schema_version) !== 7) {
        throw new Error("SalesPilot database migrations are incomplete.");
      }
      return send(res, 200, { ok: true, service: "salespilot-api", schema_version: 7 });
    } catch {
      return send(res, 503, { ok: false, service: "salespilot-api", ready: false });
    }
  }

  if (req.method === "POST" && action === "auth.signup") {
    const body = await readBody(req);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const fullName = cleanText(body.full_name, 120, true);
    const inviteToken = body.invite_token == null ? "" : String(body.invite_token);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128 || !fullName ||
        (inviteToken && !/^[0-9a-f]{64}$/.test(inviteToken))) {
      return send(res, 400, { error: "Enter a valid email, a password of at least 12 characters, and your name." });
    }
    let redirectTo;
    try {
      redirectTo = appOrigin() + "/workspace.html" + (inviteToken ? "?invite=" + encodeURIComponent(inviteToken) : "");
    } catch {
      return send(res, 503, { error: "Account verification is not configured for this deployment." });
    }
    await supabaseAuth("/auth/v1/signup?redirect_to=" + encodeURIComponent(redirectTo), {
      email, password, data: { full_name: fullName }
    });
    return send(res, 202, { ok: true, message: "Check your email to confirm your account. You will return here to finish setup." });
  }

  if (req.method === "POST" && action === "auth.recover") {
    const body = await readBody(req);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return send(res, 400, { error: "Enter a valid work email address." });
    }
    let recoveryUrl;
    try {
      recoveryUrl = appOrigin() + "/workspace.html?recover=1";
    } catch {
      return send(res, 503, { error: "Password recovery is not configured for this deployment." });
    }
    try {
      await supabaseAuth("/auth/v1/recover?redirect_to=" + encodeURIComponent(recoveryUrl), { email });
    } catch (err) {
      // Avoid disclosing whether an account exists.
      if (err.status >= 500 || err.status === 503) throw err;
    }
    return send(res, 202, { ok: true, message: "If the account is eligible, password recovery instructions will arrive by email." });
  }

  if (req.method === "POST" && action === "auth.password.update") {
    const body = await readBody(req);
    const accessToken = typeof body.access_token === "string" ? body.access_token : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!accessToken || accessToken.length > 8192 || password.length < 12 || password.length > 128) {
      return send(res, 400, { error: "A valid recovery session and a password of at least 12 characters are required." });
    }
    const { url, key } = config();
    const verify = await fetch(url + "/auth/v1/user", {
      headers: { apikey: key, Authorization: "Bearer " + accessToken }
    });
    if (!verify.ok) return send(res, 401, { error: "This recovery link is invalid or expired. Request a new one." });
    const update = await fetch(url + "/auth/v1/user", {
      method: "PUT",
      headers: {
        apikey: key,
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ password })
    });
    if (!update.ok) return send(res, 400, { error: "Password could not be updated. Request a new recovery link." });
    clearSessionCookie(res);
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && action === "auth.session.create") {
    const body = await readBody(req);
    const accessToken = typeof body.access_token === "string" ? body.access_token : "";
    const refreshToken = typeof body.refresh_token === "string" ? body.refresh_token : "";
    if (!accessToken || accessToken.length > 8192 || !refreshToken || refreshToken.length > 8192) {
      return send(res, 400, { error: "The sign-in confirmation is incomplete." });
    }
    const { url, key } = config();
    const verify = await fetch(url + "/auth/v1/user", {
      headers: { apikey: key, Authorization: "Bearer " + accessToken }
    });
    if (!verify.ok) return send(res, 401, { error: "The sign-in confirmation has expired. Please sign in again." });
    const verifiedUser = await verify.json();
    if (!verifiedUser.email_confirmed_at) return send(res, 403, { error: "Confirm your email address before continuing." });
    const refreshed = await supabaseAuth("/auth/v1/token?grant_type=refresh_token", {
      refresh_token: refreshToken
    });
    if (!refreshed.access_token || !refreshed.refresh_token) {
      return send(res, 401, { error: "The sign-in confirmation could not be renewed. Please sign in again." });
    }
    const refreshedResponse = await fetch(url + "/auth/v1/user", {
      headers: { apikey: key, Authorization: "Bearer " + refreshed.access_token }
    });
    if (!refreshedResponse.ok) return send(res, 401, { error: "The sign-in confirmation is invalid. Please sign in again." });
    const refreshedUser = await refreshedResponse.json();
    if (verifiedUser.id !== refreshedUser.id) return send(res, 401, { error: "The sign-in confirmation tokens do not match." });
    setSessionCookie(res, {
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token,
      expires_at: Date.now() + (Number(refreshed.expires_in || 3600) * 1000)
    });
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && action === "auth.login") {
    const body = await readBody(req);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password || password.length > 128) return send(res, 400, { error: "Email and password are required." });
    const session = await supabaseAuth("/auth/v1/token?grant_type=password", { email, password });
    if (!session.user || !session.user.email_confirmed_at) {
      return send(res, 403, { error: "Confirm your email address before signing in." });
    }
    setSessionCookie(res, {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: Date.now() + (Number(session.expires_in || 3600) * 1000)
    });
    return send(res, 200, { ok: true });
  }

  if (req.method === "POST" && action === "auth.logout") {
    try {
      const activeSession = await currentSession(req, res);
      if (activeSession) await supabaseAuth("/auth/v1/logout", {}, activeSession.accessToken);
    } catch {
      // Clear the local session even if the upstream logout endpoint is unavailable.
    }
    clearSessionCookie(res);
    return send(res, 200, { ok: true });
  }

  const session = await currentSession(req, res);
  if (!session) return send(res, 401, { error: "Please sign in to continue." });

  if (req.method === "GET" && action === "session") {
    const rows = await rest(queryPath("salespilot_memberships", {
      select: "tenant_id,role,tenant:salespilot_tenants(id,name)",
      user_id: "eq." + session.user.id,
      order: "joined_at.asc"
    }), session.accessToken);
    return send(res, 200, { user: { id: session.user.id, email: session.user.email }, workspaces: rows || [] });
  }

  if (req.method === "POST" && action === "tenant.create") {
    const body = await readBody(req);
    const name = cleanText(body.name, 120, true);
    if (!name) return send(res, 400, { error: "Company name must be between 2 and 120 characters." });
    const result = await rest("rpc/salespilot_create_tenant", session.accessToken, {
      method: "POST", body: { p_name: name }, prefer: "return=representation"
    });
    return send(res, 201, { tenant_id: result });
  }

  if (req.method === "POST" && action === "tenant.delete") {
    const tenantId = url.searchParams.get("tenant_id");
    await requireTenantRole(session, tenantId, ["owner"]);
    const body = await readBody(req);
    const rows = await rest(queryPath("salespilot_tenants", {
      select: "name",
      id: "eq." + tenantId,
      limit: "1"
    }), session.accessToken);
    const tenant = Array.isArray(rows) ? rows[0] : null;
    const confirmation = typeof body.confirmation === "string" ? body.confirmation.trim() : "";
    if (!tenant || confirmation !== tenant.name) {
      return send(res, 400, { error: "Type the exact workspace name to confirm permanent deletion." });
    }
    const deleted = await rest("rpc/salespilot_delete_tenant", session.accessToken, {
      method: "POST",
      body: { p_tenant_id: tenantId }
    });
    return send(res, 200, { deleted: deleted === true });
  }

  if (req.method === "POST" && action === "tenant.invite") {
    const body = await readBody(req);
    const tenantId = url.searchParams.get("tenant_id");
    const membership = await requireTenantRole(session, tenantId, ["owner", "admin"]);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = typeof body.role === "string" ? body.role : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return send(res, 400, { error: "Enter a valid invitation email address." });
    }
    if (!["admin", "manager", "agent", "read_only"].includes(role)) {
      return send(res, 400, { error: "Choose a valid team role." });
    }
    if (membership.role !== "owner" && role === "admin") {
      return send(res, 403, { error: "Only the company owner can invite an admin." });
    }
    let origin;
    try {
      origin = appOrigin();
    } catch {
      return send(res, 503, { error: "Invitation link configuration is invalid." });
    }
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await rest("salespilot_invitations", session.accessToken, {
      method: "POST",
      body: {
        tenant_id: tenantId, invited_email: email, role,
        token_hash: tokenHash, invited_by: session.user.id, expires_at: expiresAt
      },
      prefer: "return=minimal"
    });
    return send(res, 201, {
      invitation_url: origin + "/workspace.html?invite=" + token,
      expires_at: expiresAt,
      email
    });
  }

  if (req.method === "POST" && action === "invitation.accept") {
    const body = await readBody(req);
    if (typeof body.token !== "string" || !/^[0-9a-f]{64}$/.test(body.token)) {
      return send(res, 400, { error: "Invitation link is invalid." });
    }
    const tokenHash = crypto.createHash("sha256").update(body.token).digest("hex");
    const tenantId = await rest("rpc/salespilot_accept_invitation", session.accessToken, {
      method: "POST", body: { p_token_hash: tokenHash }
    });
    return send(res, 200, { accepted: true, tenant_id: tenantId });
  }

  if (req.method === "GET" && action === "members.assignable") {
    const tenantId = url.searchParams.get("tenant_id");
    await requireTenantRole(session, tenantId, ["owner", "admin", "manager"]);
    const members = await rest("rpc/salespilot_list_assignable_members", session.accessToken, {
      method: "POST",
      body: { p_tenant_id: tenantId }
    });
    return send(res, 200, { members: members || [] });
  }

  if (req.method === "GET" && action === "members.list") {
    const tenantId = url.searchParams.get("tenant_id");
    await requireTenantRole(session, tenantId, ["owner", "admin"]);
    const members = await rest("rpc/salespilot_list_members", session.accessToken, {
      method: "POST",
      body: { p_tenant_id: tenantId }
    });
    return send(res, 200, { members: members || [] });
  }

  if (req.method === "POST" && action === "members.role") {
    const tenantId = url.searchParams.get("tenant_id");
    await requireTenantRole(session, tenantId, ["owner", "admin"]);
    const body = await readBody(req);
    if (!validUuid(body.user_id) || !["owner", "admin", "manager", "agent", "read_only"].includes(body.role)) {
      return send(res, 400, { error: "A valid member and role are required." });
    }
    await rest("rpc/salespilot_update_member_role", session.accessToken, {
      method: "POST",
      body: { p_tenant_id: tenantId, p_user_id: body.user_id, p_role: body.role }
    });
    return send(res, 200, { updated: true });
  }

  if (req.method === "DELETE" && action === "members.remove") {
    const tenantId = url.searchParams.get("tenant_id");
    await requireTenantRole(session, tenantId, ["owner", "admin"]);
    const userId = url.searchParams.get("user_id");
    if (!validUuid(userId) || userId === session.user.id) {
      return send(res, 400, { error: "Choose another valid member to remove." });
    }
    const data = await rest(queryPath("salespilot_memberships", {
      tenant_id: "eq." + tenantId, user_id: "eq." + userId, select: "user_id"
    }), session.accessToken, { method: "DELETE", prefer: "return=representation" });
    return send(res, 200, { removed: Array.isArray(data) && data.length === 1 });
  }

  if (req.method === "GET" && action === "audit.list") {
    const tenantId = url.searchParams.get("tenant_id");
    await requireTenantRole(session, tenantId, ["owner", "admin", "manager"]);
    const events = await rest(queryPath("salespilot_audit_events", {
      select: "id,actor_id,entity_type,entity_id,action,metadata,created_at",
      tenant_id: "eq." + tenantId,
      order: "created_at.desc",
      limit: "100"
    }), session.accessToken);
    return send(res, 200, { events: events || [] });
  }

  if (req.method === "GET" && action === "leads.export") {
    const tenantId = url.searchParams.get("tenant_id");
    await requireTenantRole(session, tenantId, ["owner", "admin"]);
    const exportParams = {
      select: "full_name,email,phone,project_name,source,budget_min,budget_max,currency,property_type,timeline_days,stage,assigned_to,notes,created_at,updated_at",
      tenant_id: "eq." + tenantId,
      deleted_at: "is.null",
      order: "created_at.desc",
      limit: "1000"
    };
    const rows = [];
    for (let start = 0; start < 10000; start += 1000) {
      const batch = await rest(queryPath("salespilot_leads", exportParams), session.accessToken, {
        range: { from: start, to: start + 999 }
      });
      if (Array.isArray(batch)) rows.push(...batch);
      if (!Array.isArray(batch) || batch.length < 1000) break;
    }
    if (rows.length === 10000) {
      const probe = await rest(queryPath("salespilot_leads", { ...exportParams, limit: "1" }), session.accessToken, {
        range: { from: 10000, to: 10000 }
      });
      if (Array.isArray(probe) && probe.length) return send(res, 413, { error: "This workspace exceeds the 10,000-row export limit. Export smaller filtered batches." });
    }
    await rest("rpc/salespilot_log_lead_export", session.accessToken, {
      method: "POST",
      body: { p_tenant_id: tenantId, p_row_count: rows.length }
    });

    const columns = ["full_name","email","phone","project_name","source","budget_min","budget_max","currency","property_type","timeline_days","stage","assigned_to","notes","created_at","updated_at"];
    const csvCell = value => {
      let text = value === null || value === undefined ? "" : String(value);
      if (typeof value === "string" && /^[\t\r\n ]*[=+@-]/.test(text)) text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    };
    const csv = [columns.map(csvCell).join(","), ...(rows || []).map(row => columns.map(key => csvCell(row[key])).join(","))].join("\r\n");
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="salespilot-leads.csv"');
    res.setHeader("Cache-Control", "private, no-store, max-age=0");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end("\uFEFF" + csv);
    return;
  }

  if (action.startsWith("consents.")) {
    const tenantId = url.searchParams.get("tenant_id");
    const membership = await requireTenantRole(session, tenantId, ["owner", "admin", "manager", "agent", "read_only"]);
    if (req.method === "GET" && action === "consents.list") {
      const leadId = url.searchParams.get("lead_id");
      if (leadId && !validUuid(leadId)) return send(res, 400, { error: "Invalid lead ID." });
      const params = {
        select: "id,lead_id,channel,consent_status,purpose,evidence_reference,recorded_at,recorded_by",
        tenant_id: "eq." + tenantId,
        order: "recorded_at.desc",
        limit: "200"
      };
      if (leadId) params.lead_id = "eq." + leadId;
      const records = await rest(queryPath("salespilot_communication_consents", params), session.accessToken);
      return send(res, 200, { consents: records || [] });
    }
    if (req.method === "POST" && action === "consents.record") {
      if (membership.role === "read_only") return send(res, 403, { error: "Read-only members cannot record consent." });
      const body = await readBody(req);
      const channel = body.channel;
      const consentStatus = body.consent_status;
      const purpose = cleanText(body.purpose, 300, true);
      const evidence = cleanText(body.evidence_reference || "", 500);
      if (!validUuid(body.lead_id) || !["email", "phone", "whatsapp"].includes(channel) ||
          !["granted", "revoked"].includes(consentStatus) || !purpose || evidence === null ||
          (consentStatus === "granted" && !evidence)) {
        return send(res, 400, { error: "A lead, valid channel, purpose and evidence reference for granted consent are required." });
      }
      const records = await rest("salespilot_communication_consents", session.accessToken, {
        method: "POST",
        body: {
          tenant_id: tenantId, lead_id: body.lead_id, channel,
          consent_status: consentStatus, purpose, evidence_reference: evidence || null,
          recorded_by: session.user.id
        },
        prefer: "return=representation"
      });
      return send(res, 201, { consent: Array.isArray(records) ? records[0] : records });
    }
  }

  if (action.startsWith("leads.")) {
    const tenantId = url.searchParams.get("tenant_id");
    const tenantRole = await requireTenantRole(session, tenantId, ["owner", "admin", "manager", "agent", "read_only"]);

    if (req.method === "GET" && action === "leads.list") {
      const params = {
        select: "id,full_name,email,phone,project_name,source,budget_min,budget_max,currency,property_type,timeline_days,stage,assigned_to,notes,priority_score,score_reasons,created_at,updated_at",
        tenant_id: "eq." + tenantId,
        deleted_at: "is.null",
        order: "created_at.desc",
        limit: String(Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 50)))
      };
      const stage = url.searchParams.get("stage");
      if (stage && STAGES.has(stage)) params.stage = "eq." + stage;
      const data = await rest(queryPath("salespilot_leads", params), session.accessToken);
      return send(res, 200, { leads: data || [] });
    }

    if (req.method === "POST" && action === "leads.create") {
      if (tenantRole.role === "read_only") return send(res, 403, { error: "Read-only members cannot create leads." });
      const body = await readBody(req);
      const fullName = cleanText(body.full_name, 120, true);
      const projectName = cleanText(body.project_name, 160, true);
      const notes = cleanText(body.notes || "", 5000);
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      const source = SOURCES.has(body.source) ? body.source : "manual";
      const stage = STAGES.has(body.stage) ? body.stage : "new";
      const propertyType = cleanText(body.property_type || "", 80);
      const timelineDays = body.timeline_days === "" || body.timeline_days == null ? null : Number(body.timeline_days);
      const budgetMin = body.budget_min === "" || body.budget_min == null ? null : Number(body.budget_min);
      const budgetMax = body.budget_max === "" || body.budget_max == null ? null : Number(body.budget_max);
      if (!fullName || !projectName || notes === null || email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || phone.length > 32 || propertyType === null ||
        (timelineDays !== null && (!Number.isInteger(timelineDays) || timelineDays < 0 || timelineDays > 3650)) ||
        (budgetMin !== null && (!Number.isFinite(budgetMin) || budgetMin < 0)) ||
        (budgetMax !== null && (!Number.isFinite(budgetMax) || budgetMax < 0)) ||
        (budgetMin !== null && budgetMax !== null && budgetMax < budgetMin)) {
        return send(res, 400, { error: "Lead details are invalid. Check name, project, contact details, budget and timeline." });
      }
      const lead = {
        tenant_id: tenantId, full_name: fullName, project_name: projectName,
        email: email || null, phone: phone || null, source, stage, notes,
        property_type: propertyType || null, timeline_days: timelineDays,
        budget_min: budgetMin, budget_max: budgetMax,
        created_by: session.user.id, updated_by: session.user.id
      };
      Object.assign(lead, scoreLead(lead));
      const data = await rest("salespilot_leads", session.accessToken, {
        method: "POST", body: lead, prefer: "return=representation"
      });
      return send(res, 201, { lead: Array.isArray(data) ? data[0] : data });
    }

    if (req.method === "PATCH" && action === "leads.update") {
      if (tenantRole.role === "read_only") return send(res, 403, { error: "Read-only members cannot edit leads." });
      const body = await readBody(req);
      if (!validUuid(body.id)) return send(res, 400, { error: "A valid lead ID is required." });
      const patch = { updated_by: session.user.id };
      const allowedText = { full_name: 120, project_name: 160, notes: 5000, property_type: 80 };
      for (const [key, max] of Object.entries(allowedText)) {
        if (Object.prototype.hasOwnProperty.call(body, key)) {
          const value = cleanText(body[key], max, key !== "notes" && key !== "property_type");
          if (value === null) return send(res, 400, { error: "One or more lead fields are invalid." });
          patch[key] = key === "notes" ? value : (value || null);
        }
      }
      if (Object.prototype.hasOwnProperty.call(body, "stage")) {
        if (!STAGES.has(body.stage)) return send(res, 400, { error: "Invalid lead stage." });
        patch.stage = body.stage;
      }
      if (Object.prototype.hasOwnProperty.call(body, "assigned_to")) {
        if (!["owner", "admin", "manager"].includes(tenantRole.role)) {
          return send(res, 403, { error: "Only owners, admins or managers can assign leads." });
        }
        const assignee = body.assigned_to === "" || body.assigned_to == null ? null : body.assigned_to;
        if (assignee !== null) {
          if (!validUuid(assignee)) return send(res, 400, { error: "Choose a valid team member." });
          const membershipRows = await rest(queryPath("salespilot_memberships", {
            select: "user_id", tenant_id: "eq." + tenantId, user_id: "eq." + assignee, limit: "1"
          }), session.accessToken);
          if (!Array.isArray(membershipRows) || !membershipRows.length) {
            return send(res, 400, { error: "The selected person is not a member of this workspace." });
          }
        }
        patch.assigned_to = assignee;
      }
      if (Object.prototype.hasOwnProperty.call(body, "email")) {
        const value = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
        if (value && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 254)) return send(res, 400, { error: "Invalid email address." });
        patch.email = value || null;
      }
      if (Object.prototype.hasOwnProperty.call(body, "phone")) {
        const value = typeof body.phone === "string" ? body.phone.trim() : "";
        if (value.length > 32) return send(res, 400, { error: "Invalid phone number." });
        patch.phone = value || null;
      }
      if (Object.prototype.hasOwnProperty.call(body, "timeline_days")) {
        const value = body.timeline_days === "" || body.timeline_days == null ? null : Number(body.timeline_days);
        if (value !== null && (!Number.isInteger(value) || value < 0 || value > 3650)) return send(res, 400, { error: "Invalid timeline." });
        patch.timeline_days = value;
      }
      for (const key of ["budget_min", "budget_max"]) {
        if (Object.prototype.hasOwnProperty.call(body, key)) {
          const value = body[key] === "" || body[key] == null ? null : Number(body[key]);
          if (value !== null && (!Number.isFinite(value) || value < 0)) return send(res, 400, { error: "Invalid budget." });
          patch[key] = value;
        }
      }
      if (Object.prototype.hasOwnProperty.call(body, "source")) {
        if (!SOURCES.has(body.source)) return send(res, 400, { error: "Invalid lead source." });
        patch.source = body.source;
      }
      if (patch.budget_min !== undefined || patch.budget_max !== undefined || patch.timeline_days !== undefined ||
          patch.email !== undefined || patch.phone !== undefined || patch.project_name !== undefined || patch.property_type !== undefined || patch.source !== undefined) {
        const existing = await rest(queryPath("salespilot_leads", {
          select: "id,email,phone,project_name,source,budget_min,budget_max,property_type,timeline_days",
          id: "eq." + body.id, tenant_id: "eq." + tenantId, deleted_at: "is.null", limit: "1"
        }), session.accessToken);
        if (!existing || !existing[0]) return send(res, 404, { error: "Lead not found." });
        const mergedLead = { ...existing[0], ...patch };
        if (mergedLead.budget_min != null && mergedLead.budget_max != null && Number(mergedLead.budget_max) < Number(mergedLead.budget_min)) {
          return send(res, 400, { error: "Maximum budget must be greater than or equal to minimum budget." });
        }
        Object.assign(patch, scoreLead(mergedLead));
      }
      const data = await rest(queryPath("salespilot_leads", {
        id: "eq." + body.id, tenant_id: "eq." + tenantId, deleted_at: "is.null",
        select: "id,full_name,email,phone,project_name,source,budget_min,budget_max,currency,property_type,timeline_days,stage,assigned_to,notes,priority_score,score_reasons,updated_at"
      }), session.accessToken, { method: "PATCH", body: patch, prefer: "return=representation" });
      return send(res, 200, { lead: Array.isArray(data) ? data[0] || null : data });
    }

    if (req.method === "POST" && action === "leads.purge") {
      if (!["owner", "admin"].includes(tenantRole.role)) return send(res, 403, { error: "Only company owners or admins can permanently delete a lead." });
      const body = await readBody(req);
      if (!validUuid(body.id)) return send(res, 400, { error: "A valid lead ID is required." });
      const deleted = await rest("rpc/salespilot_purge_lead", session.accessToken, {
        method: "POST",
        body: { p_tenant_id: tenantId, p_lead_id: body.id }
      });
      return send(res, 200, { purged: deleted === true });
    }

    if (req.method === "DELETE" && action === "leads.delete") {
      if (!["owner", "admin"].includes(tenantRole.role)) return send(res, 403, { error: "Only company owners or admins can archive leads." });
      const id = url.searchParams.get("id");
      if (!validUuid(id)) return send(res, 400, { error: "A valid lead ID is required." });
      const data = await rest(queryPath("salespilot_leads", {
        id: "eq." + id, tenant_id: "eq." + tenantId, deleted_at: "is.null",
        select: "id"
      }), session.accessToken, {
        method: "PATCH", body: { deleted_at: new Date().toISOString(), updated_by: session.user.id },
        prefer: "return=representation"
      });
      return send(res, 200, { archived: Array.isArray(data) && data.length === 1 });
    }
  }

  if (action.startsWith("followups.")) {
    const tenantId = url.searchParams.get("tenant_id");
    const membership = await requireTenantRole(session, tenantId, ["owner", "admin", "manager", "agent", "read_only"]);
    if (req.method === "GET" && action === "followups.list") {
      const data = await rest(queryPath("salespilot_followups", {
        select: "id,lead_id,title,due_at,status,assigned_to,created_at",
        tenant_id: "eq." + tenantId,
        order: "due_at.asc",
        limit: "100"
      }), session.accessToken);
      return send(res, 200, { followups: data || [] });
    }
    if (req.method === "PATCH" && action === "followups.update") {
      if (membership.role === "read_only") return send(res, 403, { error: "Read-only members cannot update follow-ups." });
      const body = await readBody(req);
      if (!validUuid(body.id) || !["open", "completed", "cancelled"].includes(body.status)) {
        return send(res, 400, { error: "A valid follow-up and status are required." });
      }
      const patch = {
        status: body.status,
        completed_at: body.status === "completed" ? new Date().toISOString() : null
      };
      const data = await rest(queryPath("salespilot_followups", {
        id: "eq." + body.id, tenant_id: "eq." + tenantId,
        select: "id,lead_id,title,due_at,status,completed_at"
      }), session.accessToken, { method: "PATCH", body: patch, prefer: "return=representation" });
      if (!Array.isArray(data) || !data.length) return send(res, 404, { error: "Follow-up not found." });
      return send(res, 200, { followup: data[0] });
    }

    if (req.method === "POST" && action === "followups.create") {
      if (membership.role === "read_only") return send(res, 403, { error: "Read-only members cannot create follow-ups." });
      const body = await readBody(req);
      const title = cleanText(body.title, 180, true);
      const due = typeof body.due_at === "string" ? Date.parse(body.due_at) : NaN;
      if (!title || !validUuid(body.lead_id) || !Number.isFinite(due)) return send(res, 400, { error: "A title, lead and valid follow-up date are required." });
      const data = await rest("salespilot_followups", session.accessToken, {
        method: "POST",
        body: { tenant_id: tenantId, lead_id: body.lead_id, title, due_at: new Date(due).toISOString(), created_by: session.user.id, assigned_to: session.user.id },
        prefer: "return=representation"
      });
      return send(res, 201, { followup: Array.isArray(data) ? data[0] : data });
    }
  }

  return send(res, 404, { error: "API action not found." });
}

module.exports = async (req, res) => {
  try { await handle(req, res); }
  catch (err) {
    const status = Number.isInteger(err.status) ? err.status : 500;
    if (status >= 500) console.error("SalesPilot API error", err.code || err.message);
    if (!res.headersSent) send(res, status, { error: status >= 500 ? "The service could not complete the request." : err.message });
  }
};
