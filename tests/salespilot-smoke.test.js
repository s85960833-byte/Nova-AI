const fs = require("node:fs");
const assert = require("node:assert/strict");

const html = fs.readFileSync("salespilot/index.html", "utf8");
const api = fs.readFileSync("salespilot/api/index.js", "utf8");
const lib = fs.readFileSync("salespilot/api/_lib.js", "utf8");
const migration = fs.readFileSync("salespilot/supabase/migrations/20261222120000_salespilot_core.sql", "utf8");
const inviteMigration = fs.readFileSync("salespilot/supabase/migrations/20261222130000_salespilot_invitations.sql", "utf8");
const memberMigration = fs.readFileSync("salespilot/supabase/migrations/20261222140000_salespilot_membership_hardening.sql", "utf8");
const readme = fs.readFileSync("salespilot/README.md", "utf8");

for (const required of [
  "SalesPilot", "authForm", "Forgot password?", "renderPasswordReset", "Create your company workspace", "Lead pipeline",
  "Add a lead", "Follow-ups", "PRIVATE WORKSPACE", "sign out", "Invite member", "Generate secure invite link",
  "Customer communication requires recorded consent and human approval"
]) {
  assert.ok(html.toLowerCase().includes(required.toLowerCase()), `Missing SalesPilot UI element: ${required}`);
}

for (const action of [
  "auth.signup", "auth.login", "auth.logout", "auth.recover", "auth.recovery_session", "auth.password_update", "session", "tenant.create",
  "leads.list", "leads.create", "leads.update", "leads.delete",
  "followups.list", "followups.create", "followups.update", "consents.list", "consents.record", "audit.list", "leads.export", "tenant.invite", "invitation.accept", "members.list", "members.role", "members.remove"
]) {
  assert.ok(api.includes(action), `Missing API action: ${action}`);
}

assert.match(lib, /HttpOnly; Secure; SameSite=Lax/);
assert.match(lib, /__Host-salespilot_session/);
assert.match(lib, /checkSameOrigin/);
assert.match(migration, /enable row level security/);
assert.match(migration, /salespilot_private\.is_member/);
assert.match(migration, /salespilot_private\.has_role/);
assert.match(migration, /salespilot_create_tenant/);
assert.match(migration, /salespilot_leads_audit/);
assert.match(migration, /salespilot_followups_audit/);
assert.match(migration, /salespilot_consents_audit/);
assert.match(migration, /salespilot_granted_consent_requires_evidence/);
assert.match(migration, /salespilot_log_lead_export/);
assert.equal((migration.match(/\\$\\$/g) || []).length, 22);
assert.equal((migration.match(/\bbegin;/gi) || []).length, 1);
assert.equal((migration.match(/\bcommit;/gi) || []).length, 1);
assert.doesNotMatch(migration, /as \$(?!\$)/);
assert.match(inviteMigration, /salespilot_accept_invitation/);
assert.match(inviteMigration, /lower\(i\.invited_email\)/);
assert.match(inviteMigration, /expires_at > now\(\)/);
assert.match(inviteMigration, /role <> .admin./);
assert.match(inviteMigration, /salespilot_invitations_audit/);
assert.equal((inviteMigration.match(/\$\$/g) || []).length, 4);
assert.doesNotMatch(inviteMigration, /as \$(?!\$)/);
assert.match(memberMigration, /revoke update on public\.salespilot_memberships from authenticated/i);
assert.match(memberMigration, /only an owner can grant owner or admin roles/i);
assert.match(memberMigration, /a workspace must retain at least one owner/i);
assert.match(memberMigration, /v_actor_role is null or v_actor_role not in/i);
assert.match(memberMigration, /for update;/i);
assert.match(memberMigration, /salespilot_memberships_audit/);
assert.equal((memberMigration.match(/\$\$/g) || []).length, 4);
assert.doesNotMatch(memberMigration, /as \$(?!\$)/);
assert.doesNotMatch(html, /Aarav Mehta|Diya Sharma|Kabir Singh/);
assert.match(html, /does not send messages or contact customers automatically/i);
assert.match(readme, /not an approved production release/i);
assert.match(readme, /Do not load real customer data/i);

console.log("SalesPilot workspace smoke checks passed.");
