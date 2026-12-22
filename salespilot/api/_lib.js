const SESSION_COOKIE = "__Host-salespilot_session";
const STAGES = new Set(["new", "contacted", "qualified", "visit_planned", "negotiation", "won", "lost"]);
const SOURCES = new Set(["manual", "website", "instagram", "referral", "property_portal", "campaign", "other"]);

function config() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  let parsed;
  try { parsed = new URL(url); } catch { parsed = null; }
  let safeKey = typeof key === "string" && key.startsWith("sb_publishable_");
  if (!safeKey && typeof key === "string") {
    try {
      const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8"));
      safeKey = payload.role === "anon";
    } catch { safeKey = false; }
  }
  if (!parsed || parsed.protocol !== "https:" || parsed.username || parsed.password ||
      parsed.pathname !== "/" || parsed.search || parsed.hash || !safeKey) {
    const err = new Error("SalesPilot server configuration is incomplete or unsafe.");
    err.status = 503;
    throw err;
  }
  return { url: parsed.origin, key };
}

function appOrigin() {
  let parsed;
  try { parsed = new URL(process.env.SALES_PILOT_APP_URL); } catch { parsed = null; }
  if (!parsed || parsed.protocol !== "https:" || parsed.username || parsed.password ||
      parsed.pathname !== "/" || parsed.search || parsed.hash) {
    const err = new Error("SalesPilot application origin is not configured safely.");
    err.status = 503;
    throw err;
  }
  return parsed.origin;
}

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(payload));
}

function readBody(req, maxBytes = 20000) {
  return new Promise((resolve, reject) => {
    let data = "";
    let size = 0;
    let tooLarge = false;
    req.on("data", chunk => {
      size += Buffer.byteLength(chunk);
      if (size > maxBytes) {
        tooLarge = true;
        data = "";
        return;
      }
      if (!tooLarge) data += chunk;
    });
    req.on("end", () => {
      if (tooLarge) {
        const err = new Error("Request body is too large.");
        err.status = 413;
        return reject(err);
      }
      if (!data) return resolve({});
      try {
        const parsed = JSON.parse(data);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          const err = new Error("JSON body must be an object.");
          err.status = 400;
          return reject(err);
        }
        resolve(parsed);
      }
      catch {
        const err = new Error("Invalid JSON body.");
        err.status = 400;
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function cookieValue(req) {
  const raw = req.headers.cookie || "";
  const item = raw.split(";").map(v => v.trim()).find(v => v.startsWith(SESSION_COOKIE + "="));
  if (!item) return null;
  try { return JSON.parse(Buffer.from(decodeURIComponent(item.slice(SESSION_COOKIE.length + 1)), "base64url").toString("utf8")); }
  catch { return null; }
}

function setSessionCookie(res, session) {
  const value = Buffer.from(JSON.stringify(session)).toString("base64url");
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`);
}

function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}

async function supabaseAuth(path, body, token) {
  const { url, key } = config();
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(url + path, { method: "POST", headers, body: JSON.stringify(body) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(response.status === 400 || response.status === 401 ? "Invalid credentials or authentication request." : "Authentication service request failed.");
    err.status = response.status >= 500 ? 502 : response.status;
    err.code = payload.error_code || payload.code || "auth_error";
    throw err;
  }
  return payload;
}

async function rest(path, token, options = {}) {
  const { url, key } = config();
  const headers = {
    apikey: key,
    Authorization: "Bearer " + token,
    Accept: "application/json",
    "Content-Type": "application/json"
  };
  if (options.prefer) headers.Prefer = options.prefer;
  if (options.range) {
    headers.Range = String(options.range.from) + "-" + String(options.range.to);
    headers["Range-Unit"] = "items";
  }
  const response = await fetch(url + "/rest/v1/" + path, {
    method: options.method || "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const raw = await response.text();
  const payload = raw ? (() => { try { return JSON.parse(raw); } catch { return raw; } })() : null;
  if (!response.ok) {
    const err = new Error("Database request failed.");
    err.status = response.status === 401 || response.status === 403 ? 403 : (response.status >= 500 ? 502 : 400);
    err.code = payload && (payload.code || payload.error) || "database_error";
    throw err;
  }
  return payload;
}

async function currentSession(req, res) {
  const stored = cookieValue(req);
  if (!stored || typeof stored.refresh_token !== "string" || typeof stored.access_token !== "string") return null;
  let access = stored.access_token;
  let userResponse;
  const { url, key } = config();

  const verify = async token => fetch(url + "/auth/v1/user", {
    headers: { apikey: key, Authorization: "Bearer " + token }
  });

  let response = await verify(access);
  if (response.status === 401 || response.status === 403) {
    try {
      const refreshed = await supabaseAuth("/auth/v1/token?grant_type=refresh_token", { refresh_token: stored.refresh_token });
      access = refreshed.access_token;
      setSessionCookie(res, {
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        expires_at: Date.now() + (Number(refreshed.expires_in || 3600) * 1000)
      });
      response = await verify(access);
    } catch {
      clearSessionCookie(res);
      return null;
    }
  }
  if (!response.ok) {
    clearSessionCookie(res);
    return null;
  }
  userResponse = await response.json();
  if (!userResponse.email_confirmed_at) {
    clearSessionCookie(res);
    return null;
  }
  return { user: userResponse, accessToken: access };
}

function checkSameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && parsed.host === host;
  } catch { return false; }
}

function validUuid(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function cleanText(value, max, required = false) {
  if (typeof value !== "string") return required ? null : "";
  const cleaned = value.trim();
  if ((required && cleaned.length < 2) || cleaned.length > max) return null;
  return cleaned;
}

function scoreLead(lead) {
  let score = 20;
  const reasons = [];
  const days = lead.timeline_days == null || lead.timeline_days === "" ? NaN : Number(lead.timeline_days);
  if (Number.isFinite(days) && days >= 0) {
    const points = days <= 30 ? 25 : days <= 90 ? 18 : days <= 180 ? 10 : 3;
    score += points;
    reasons.push({ signal: "timeline", points, description: "Buying timeline supplied by the sales team." });
  }
  if (lead.budget_min != null || lead.budget_max != null) {
    score += 10;
    reasons.push({ signal: "budget", points: 10, description: "Budget information is available." });
  }
  if (lead.email || lead.phone) {
    score += 10;
    reasons.push({ signal: "contact_details", points: 10, description: "At least one contact method is recorded." });
  }
  if (lead.property_type) {
    score += 10;
    reasons.push({ signal: "property_type", points: 10, description: "Property requirement is specified." });
  }
  if (lead.project_name) {
    score += 10;
    reasons.push({ signal: "project", points: 10, description: "A target project is selected." });
  }
  if (lead.source && lead.source !== "manual") {
    score += 5;
    reasons.push({ signal: "source", points: 5, description: "Lead source is known." });
  }
  return { priority_score: Math.min(100, score), score_reasons: reasons };
}

module.exports = {
  SESSION_COOKIE, STAGES, SOURCES, config, appOrigin, send, readBody, setSessionCookie,
  clearSessionCookie, supabaseAuth, rest, currentSession, checkSameOrigin,
  validUuid, cleanText, scoreLead
};
