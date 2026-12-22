const fs = require("node:fs");
const assert = require("node:assert/strict");

const html = fs.readFileSync("salespilot/index.html", "utf8");
const demo = fs.readFileSync("salespilot/demo.html", "utf8");
const quickstart = fs.readFileSync("salespilot/quickstart.html", "utf8");
const demoApp = fs.readFileSync("salespilot/demo.js", "utf8");
const workspace = fs.readFileSync("salespilot/workspace.html", "utf8");
const app = fs.readFileSync("salespilot/app.js", "utf8");
const recommendations = fs.readFileSync("salespilot/recommendations.js", "utf8");
const firewallGuide = fs.readFileSync("salespilot/FIREWALL_SETUP.md", "utf8");
const ui = html + workspace + app + recommendations + demo + demoApp + quickstart;
const css = fs.readFileSync("salespilot/styles.css", "utf8");
const api = fs.readFileSync("salespilot/api/index.js", "utf8");
const lib = fs.readFileSync("salespilot/api/_lib.js", "utf8");
const migration = fs.readFileSync("salespilot/supabase/migrations/20261222120000_salespilot_core.sql", "utf8");
const inviteMigration = fs.readFileSync("salespilot/supabase/migrations/20261222130000_salespilot_invitations.sql", "utf8");
const memberMigration = fs.readFileSync("salespilot/supabase/migrations/20261222140000_salespilot_membership_hardening.sql", "utf8");
const directoryMigration = fs.readFileSync("salespilot/supabase/migrations/20261222150000_salespilot_member_directory.sql", "utf8");
const deletionMigration = fs.readFileSync("salespilot/supabase/migrations/20261222160000_data_retention_controls.sql", "utf8");
const assignmentMigration = fs.readFileSync("salespilot/supabase/migrations/20261222170000_salespilot_lead_assignment.sql", "utf8");
const readme = fs.readFileSync("salespilot/README.md", "utf8");
const customerGuide = fs.readFileSync("salespilot/CUSTOMER_QUICKSTART.md", "utf8");

for (const required of [
  "SalesPilot", "authForm", "Forgot password?", "renderPasswordReset", "Create your company workspace", "Lead pipeline",
  "Add a lead", "Follow-ups", "PRIVATE WORKSPACE", "sign out", "Invite member", "Generate secure invite link", "Permanently delete", "Delete workspace and all data",
  "Customer communication requires recorded consent and human approval"
]) {
  assert.ok(ui.toLowerCase().includes(required.toLowerCase()), `Missing SalesPilot UI element: ${required}`);
}

for (const action of [
  "auth.signup", "auth.login", "auth.logout", "auth.recover", "auth.session.create", "auth.password.update", "session", "tenant.create", "tenant.delete",
  "leads.list", "leads.create", "leads.update", "leads.delete", "leads.purge",
  "followups.list", "followups.create", "followups.update", "consents.list", "consents.record", "audit.list", "leads.export", "tenant.invite", "invitation.accept", "members.list", "members.assignable", "members.role", "members.remove"
]) {
  assert.ok(api.includes(action), `Missing API action: ${action}`);
}

assert.match(lib, /HttpOnly; Secure; SameSite=Lax/);
assert.match(lib, /__Host-salespilot_session/);
assert.match(lib, /checkSameOrigin/);
assert.match(lib, /function appOrigin\(\)/);
assert.match(migration, /enable row level security/);
assert.match(migration, /salespilot_private\.is_member/);
assert.match(migration, /salespilot_private\.has_role/);
assert.match(migration, /salespilot_create_tenant/);
assert.match(migration, /salespilot_leads_audit/);
assert.match(migration, /salespilot_followups_audit/);
assert.match(migration, /salespilot_consents_audit/);
assert.match(migration, /salespilot_granted_consent_requires_evidence/);
assert.match(migration, /salespilot_log_lead_export/);
assert.equal(migration.split(String.fromCharCode(36, 36)).length - 1, 24);
assert.equal(migration.split("begin;").length - 1, 1);
assert.equal(migration.split("commit;").length - 1, 1);
assert.equal(migration.includes("as $" + "\n"), false);
assert.match(inviteMigration, /salespilot_accept_invitation/);
assert.match(inviteMigration, /lower\(i\.invited_email\)/);
assert.match(inviteMigration, /expires_at > now\(\)/);
assert.match(inviteMigration, /role <> .admin./);
assert.match(inviteMigration, /salespilot_invitations_audit/);
assert.equal(inviteMigration.split("$$").length - 1, 4);
assert.equal(inviteMigration.includes("as $" + "\n"), false);
assert.match(memberMigration, /revoke update on public\.salespilot_memberships from authenticated/i);
assert.match(memberMigration, /admins cannot change owner\/admin roles or their own role/i);
assert.match(memberMigration, /v_actor_role = .admin. and/i);
assert.match(memberMigration, /v_current_role in \('owner','admin'\)/i);
assert.match(memberMigration, /p_user_id = v_actor_id/i);
assert.match(memberMigration, /role <> .admin./i);
assert.match(memberMigration, /a workspace must retain at least one owner/i);
assert.match(memberMigration, /v_actor_role is null or v_actor_role not in/i);
assert.match(memberMigration, /for update;/i);
assert.match(memberMigration, /salespilot_memberships_audit/);
assert.equal(memberMigration.split("$$").length - 1, 4);
assert.equal(memberMigration.includes("as $" + "\n"), false);
assert.match(directoryMigration, /salespilot_list_members/);
assert.match(directoryMigration, /raw_user_meta_data/);
assert.match(directoryMigration, /salespilot_private\.has_role/);
assert.match(directoryMigration, /array\[.owner.,.admin.\]/);
assert.equal(directoryMigration.split(String.fromCharCode(36, 36)).length - 1, 2);
assert.equal(directoryMigration.split("begin;").length - 1, 1);
assert.equal(directoryMigration.split("commit;").length - 1, 1);
assert.match(deletionMigration, /salespilot_purge_lead/);
assert.match(deletionMigration, /salespilot_delete_tenant/);
assert.match(deletionMigration, /salespilot_health_check/);
assert.match(deletionMigration, /relrowsecurity/);
assert.match(deletionMigration, /grant execute on function public\.salespilot_health_check\(\) to anon, authenticated/);
assert.equal(deletionMigration.split(String.fromCharCode(36, 36)).length - 1, 6);
assert.equal(deletionMigration.includes("as $" + String.fromCharCode(10)), false);
assert.equal(deletionMigration.split("begin;").length - 1, 1);
assert.equal(deletionMigration.split("commit;").length - 1, 1);
assert.match(assignmentMigration, /salespilot_list_assignable_members/);
assert.match(assignmentMigration, /salespilot_leads_assignee_membership_guard/);
assert.match(assignmentMigration, /schema_version[\s\S]*7/);
assert.equal(assignmentMigration.split("begin;").length - 1, 1);
assert.equal(assignmentMigration.split("commit;").length - 1, 1);
for (const sql of [migration, inviteMigration, memberMigration, directoryMigration, deletionMigration, assignmentMigration]) {
  assert.equal(sql.split(String.fromCharCode(36, 36)).length % 2, 1, "SQL dollar-quoted bodies must be balanced");
  assert.equal(sql.includes("as $" + String.fromCharCode(10)), false, "SQL functions must use paired dollar quotes");
}

assert.match(workspace, /<script src="\/app\.js" defer><\/script>/);
assert.match(app, /href="\/demo.html"/);
assert.match(html, /href="\/demo.html"/);
assert.match(html, /href="\/workspace.html\?signup=1"/);
assert.match(html, /href="\/quickstart.html"/);
assert.match(quickstart, /हिन्दी/);
assert.match(quickstart, /Do not enter live customer records/i);
assert.match(quickstart, /Gmail \/ Outlook/);
assert.match(demo, /href="\/workspace.html"/);
assert.match(demoApp, /Demo Buyer A/);
assert.match(demoApp, /No action has been sent/i);
assert.match(workspace, /<link rel="stylesheet" href="\/styles\.css">/);
assert.match(html, /href="\/demo\.html"/);
assert.match(html, /href="\/workspace\.html"/);
assert.match(workspace, /id="root"/);
assert.doesNotMatch(html, /<script>|<style>|\son[a-z]+=/i);
assert.doesNotMatch(html, /style="/i);
assert.match(app, /Assigned to/);
assert.match(app, /members\.assignable/);
assert.match(css, /\.zero-margin/);
assert.match(css, /\.compact-top/);
assert.doesNotMatch(app, /Aarav Mehta|Diya Sharma|Kabir Singh/);
assert.doesNotMatch(app, /style="/i);
assert.doesNotMatch(app, /\son[a-z]+=/i);
assert.match(app, /does not send messages or contact customers automatically/i);
assert.match(readme, /not an approved production release/i);
assert.match(readme, /Do not load real customer data/i);
assert.match(customerGuide, /SalesPilot does not send email/i);
assert.match(customerGuide, /हिन्दी/);
assert.match(customerGuide, /Do not use it with live customer records/i);

console.log("SalesPilot workspace smoke checks passed.");

assert.match(workspace, /recommendations\.js/);
assert.match(app, /SalesPilotRecommendations\.recommendLeadAction/);
assert.match(app, /Suggested next step/);
assert.match(readme, /rule-based priority signals and next-step prompts/i);
assert.match(firewallGuide, /auth\.signup/);
assert.match(firewallGuide, /auth\.login/);
assert.match(firewallGuide, /auth\.recover/);
assert.match(firewallGuide, /HTTP 429/);
