#!/usr/bin/env node
/**
 * Build isolated Supabase CLI workdirs for OpsPilot/NOVA migration scopes.
 *
 * This helper intentionally supports only:
 *   - stage: create a disposable local migration workdir
 *   - list: compare its local versions with a named remote project's ledger
 *   - dry-run: ask Supabase CLI what it would apply; never applies anything
 *   - self-test: validate the checked-in manifest and generated workdirs
 *
 * There is deliberately no "push/apply/repair" command.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = path.join(ROOT, "supabase", "migrations");
const PROFILES = Object.freeze({
  "opspilot-fresh": "A clean OpsPilot-only customer project; canonical source timestamps.",
  "nova-fresh": "A clean NOVA Agent Studio-only project; NOVA core baseline only.",
  "development-ledger": "Read-only reconciliation profile matching the 38 recorded Development versions.",
  "production-ledger": "Read-only reconciliation profile matching the 45 recorded Production entries, including repeated January 1 records."
});

/**
 * [source filename, Development ledger version, Production ledger version]
 * Ledger versions are copied from the read-only Supabase API snapshot recorded
 * in docs/OPSPILOT_MIGRATION_LEDGER_RECONCILIATION.md.
 */
const OPSPILOT = [
  ["20261224120000_ops_pilot_shared_approvals_audit.sql", "20261224140110", "20261227101521"],
  ["20261224130000_ops_pilot_specialist_runs.sql", "20261224140113", "20261227101523"],
  ["20261224140000_ops_pilot_approval_column_permissions.sql", "20261224140117", "20261227101526"],
  ["20261224150000_ops_pilot_database_generated_audit.sql", "20261224140120", "20261227101530"],
  ["20261224160000_ops_pilot_audit_privacy_and_function_hardening.sql", "20261224140123", "20261227101532"],
  ["20261224170000_ops_pilot_encrypted_run_size_limits.sql", "20261224140127", "20261227101535"],
  ["20261224180000_ops_pilot_encrypted_approval_payloads.sql", "20261224140130", "20261227101538"],
  ["20261224190000_ops_pilot_run_usage_limits.sql", "20261224163920", "20261227101541"],
  ["20261224200000_ops_pilot_google_gmail_connections.sql", "20261224164948", "20261227101545"],
  ["20261225151000_ops_pilot_quota_counter_saturation.sql", "20261225150021", "20261227101735"],
  ["20261225211500_ops_pilot_quota_rpc_invoker_rls.sql", "20261225154641", "20261227101739"],
  ["20261225220000_ops_pilot_tenant_registry_foundation.sql", "20261225155406", "20261227101744"],
  ["20261225221500_ops_pilot_tenant_fk_indexes.sql", "20261225155435", "20261227101749"],
  ["20261225223000_ops_pilot_create_tenant_rpc.sql", "20261225155543", "20261227101753"],
  ["20261225230000_ops_pilot_operational_tenant_isolation.sql", "20261225155940", "20261227101759"],
  ["20261225231000_ops_pilot_tenant_bootstrap_rls_fix.sql", "20261225160041", "20261227101803"],
  ["20261225232000_ops_pilot_tenant_invitations_and_member_admin.sql", "20261225160722", "20261227101808"],
  ["20261225233000_ops_pilot_tenant_rpc_invoker_rls.sql", "20261225160936", "20261227101812"],
  ["20261225234000_ops_pilot_invitation_verified_email_invoker_fix.sql", "20261225161129", "20261227101825"],
  ["20261226001000_ops_pilot_incident_registry.sql", "20261225163035", "20261227101829"],
  ["20261226002000_ops_pilot_incident_audit.sql", "20261225163040", "20261227101834"],
  ["20261226003000_ops_pilot_incident_fk_indexes.sql", "20261225163054", "20261227101839"],
  ["20261226004000_ops_pilot_human_confirmation_and_audit_retention.sql", "20261225163808", "20261227101843"],
  ["20261226004500_ops_pilot_rls_policy_consolidation_and_fk_indexes.sql", "20261225164552", "20261227101851"],
  ["20261226005000_ops_pilot_manual_incident_scope_provenance.sql", "20261225182945", "20261227101856"],
  ["20261226010000_ops_pilot_active_tenant_rls_guard.sql", "20261225184106", "20261227101901"],
  ["20261226011000_ops_pilot_active_tenant_rls_extended.sql", "20261225184135", "20261227101906"],
  ["20261226012000_ops_pilot_private_schema_usage_restore.sql", "20261225184254", "20261227101910"],
  ["20261226174711_optimize_ops_pilot_invitation_rls_auth_lookups.sql", "20261226174711", "20261227101917"],
  ["20261226175859_ops_pilot_tenant_invitation_read_column_grants.sql", "20261226175859", "20261227101921"],
  ["20261226175919_ops_pilot_tenant_invitation_token_hash_select_revoke.sql", "20261226175919", "20261227101925"],
  ["20261227000100_ops_pilot_derive_incident_resolution_actor.sql", "20261227042847", "20261227101930"],
  ["20261227105633_ops_pilot_google_connections_force_rls.sql", "20261227105633", "20261227105644"]
];

const NOVA_CORE = "20261223130000_nova_agent_studio_core.sql";
const PRODUCTION_HARDENING = "20261227020000_ops_pilot_production_rls_and_fk_index_hardening.sql";
const PRODUCTION_FORCE_RLS = "20261227105644_ops_pilot_google_connections_force_rls.sql";
const DUAL_APPROVAL = "20261228095258_ops_pilot_owner_manager_dual_approval.sql";
const ACTIVE_TENANT_APPROVAL_GUARD = "20261228095913_ops_pilot_active_tenant_approval_insert_guard.sql";
const ACTIVE_TENANT_ADMIN_RPCS = "20261228121500_ops_pilot_active_tenant_admin_rpcs.sql";
const PRIVATE_ADMIN_RPC_BOUNDARY = "20261228130000_ops_pilot_private_admin_rpc_boundary.sql";
const APPROVAL_SIGNOFF_APPROVER_INDEX = "20261228133000_ops_pilot_approval_signoffs_approver_index.sql";
const PRIVATE_ADMIN_RPC_BOUNDARY_RECONCILE = "20270101164123_ops_pilot_private_admin_rpc_boundary_reconcile.sql";

function fail(message) {
  console.error("ERROR: " + message);
  process.exitCode = 1;
}

function ensureSource(file) {
  const fullPath = path.join(SOURCE_DIR, file);
  if (!fs.existsSync(fullPath)) throw new Error("Missing source migration: " + file);
  if (!file.endsWith(".sql") || path.basename(file) !== file) {
    throw new Error("Unsafe migration filename: " + file);
  }
  return fullPath;
}

function operationsFor(profile) {
  if (!Object.hasOwn(PROFILES, profile)) {
    throw new Error("Unknown profile. Choose: " + Object.keys(PROFILES).join(", "));
  }
  if (profile === "opspilot-fresh") {
    return [...OPSPILOT.map(([source]) => ({ source, version: source.slice(0, 14) })), { source: DUAL_APPROVAL, version: DUAL_APPROVAL.slice(0, 14) }, { source: ACTIVE_TENANT_APPROVAL_GUARD, version: ACTIVE_TENANT_APPROVAL_GUARD.slice(0, 14) }, { source: ACTIVE_TENANT_ADMIN_RPCS, version: ACTIVE_TENANT_ADMIN_RPCS.slice(0, 14) }, { source: PRIVATE_ADMIN_RPC_BOUNDARY, version: PRIVATE_ADMIN_RPC_BOUNDARY.slice(0, 14) }, { source: APPROVAL_SIGNOFF_APPROVER_INDEX, version: APPROVAL_SIGNOFF_APPROVER_INDEX.slice(0, 14) }];
  }
  if (profile === "nova-fresh") {
    return [{ source: NOVA_CORE, version: NOVA_CORE.slice(0, 14) }];
  }
  if (profile === "development-ledger") {
    return [...OPSPILOT.map(([source, dev]) => ({ source, version: dev })), { source: DUAL_APPROVAL, version: DUAL_APPROVAL.slice(0, 14) }, { source: ACTIVE_TENANT_APPROVAL_GUARD, version: ACTIVE_TENANT_APPROVAL_GUARD.slice(0, 14) }, { source: ACTIVE_TENANT_ADMIN_RPCS, version: "20261228102920" }, { source: PRIVATE_ADMIN_RPC_BOUNDARY, version: "20261228111133" }, { source: APPROVAL_SIGNOFF_APPROVER_INDEX, version: "20261228111720" }];
  }
  const production = OPSPILOT.map(([source, , prod]) => ({ source, version: prod }));
  // Production recorded the idempotent FORCE-RLS operation at 20261227105644.
  production[production.length - 1].source = PRODUCTION_FORCE_RLS;
  production.push({ source: NOVA_CORE, version: "20261227101518" });
  production.push({ source: PRODUCTION_HARDENING, version: "20261227102037" });

  // Live Production also records two repeated January 1 application passes.
  // Preserve every remote version in this read-only ledger profile so a fresh
  // disposable replay reflects the actual 45-entry history without touching
  // the remote migration table or database.
  production.push(
    { source: DUAL_APPROVAL, version: "20270101160433" },
    { source: ACTIVE_TENANT_APPROVAL_GUARD, version: "20270101160437" },
    { source: ACTIVE_TENANT_ADMIN_RPCS, version: "20270101160440" },
    { source: PRIVATE_ADMIN_RPC_BOUNDARY, version: "20270101160444" },
    { source: APPROVAL_SIGNOFF_APPROVER_INDEX, version: "20270101160447" },
    { source: DUAL_APPROVAL, version: "20270101164101" },
    { source: ACTIVE_TENANT_APPROVAL_GUARD, version: "20270101164105" },
    { source: ACTIVE_TENANT_ADMIN_RPCS, version: "20270101164108" },
    { source: PRIVATE_ADMIN_RPC_BOUNDARY_RECONCILE, version: "20270101164123" },
    { source: APPROVAL_SIGNOFF_APPROVER_INDEX, version: "20270101164130" }
  );
  return production;
}

function createWorkdir(profile) {
  const operations = operationsFor(profile).sort((a, b) => a.version.localeCompare(b.version));
  const versions = operations.map(x => x.version);
  if (new Set(versions).size !== versions.length) throw new Error("Duplicate migration version in " + profile);
  const targetRoot = fs.mkdtempSync(path.join(os.tmpdir(), "opspilot-profile-" + profile + "-"));
  const targetMigrations = path.join(targetRoot, "supabase", "migrations");
  fs.mkdirSync(targetMigrations, { recursive: true });
  const projectId = "opspilot-" + profile.replaceAll("_", "-");
  fs.writeFileSync(
    path.join(targetRoot, "supabase", "config.toml"),
    "# Generated by scripts/opspilot-migration-profile.mjs; do not commit.\nproject_id = \"" + projectId + "\"\n",
    "utf8"
  );
  for (const operation of operations) {
    const source = ensureSource(operation.source);
    const suffix = operation.source.replace(/^\d{14}_/, "").replace(/\.sql$/, "");
    const targetName = operation.version + "_" + suffix + ".sql";
    fs.copyFileSync(source, path.join(targetMigrations, targetName), fs.constants.COPYFILE_EXCL);
  }
  return { targetRoot, operations };
}

function runSupabase(workdir, args) {
  const commandArgs = ["--workdir", workdir, ...args];
  const result = spawnSync("supabase", commandArgs, {
    cwd: ROOT,
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  if (result.error) throw new Error("Could not start Supabase CLI: " + result.error.message);
  if (result.status !== 0) throw new Error("Supabase CLI exited with status " + result.status);
}

function validateManifest() {
  if (OPSPILOT.length !== 33) throw new Error("Expected 33 previously recorded OpsPilot logical migrations; found " + OPSPILOT.length);
  const expectedSources = new Set(OPSPILOT.map(([source]) => source));
  if (expectedSources.size !== OPSPILOT.length) throw new Error("Duplicate OpsPilot source migration");
  for (const [source, dev, prod] of OPSPILOT) {
    ensureSource(source);
    if (!/^\d{14}$/.test(dev) || !/^\d{14}$/.test(prod)) throw new Error("Invalid ledger version for " + source);
  }
  ensureSource(NOVA_CORE);
  ensureSource(PRODUCTION_HARDENING);
  ensureSource(PRODUCTION_FORCE_RLS);
  ensureSource(DUAL_APPROVAL);
  ensureSource(ACTIVE_TENANT_APPROVAL_GUARD);
  ensureSource(ACTIVE_TENANT_ADMIN_RPCS);
  ensureSource(PRIVATE_ADMIN_RPC_BOUNDARY);
  ensureSource(APPROVAL_SIGNOFF_APPROVER_INDEX);
  ensureSource(PRIVATE_ADMIN_RPC_BOUNDARY_RECONCILE);
  if (expectedSources.has(NOVA_CORE) || expectedSources.has(PRODUCTION_HARDENING) || expectedSources.has(PRODUCTION_FORCE_RLS)) {
    throw new Error("NOVA or production-only migration leaked into OpsPilot manifest");
  }
}

function selfTest() {
  validateManifest();
  const expected = {
    "opspilot-fresh": 38,
    "nova-fresh": 1,
    "development-ledger": 38,
    "production-ledger": 45
  };
  const created = [];
  try {
    for (const [profile, count] of Object.entries(expected)) {
      const staged = createWorkdir(profile);
      created.push(staged.targetRoot);
      if (staged.operations.length !== count) throw new Error(profile + " staged " + staged.operations.length + " migrations; expected " + count);
      const files = fs.readdirSync(path.join(staged.targetRoot, "supabase", "migrations"));
      if (files.length !== count) throw new Error(profile + " has an unexpected staged file count");
      const config = fs.readFileSync(path.join(staged.targetRoot, "supabase", "config.toml"), "utf8");
      if (!config.includes('project_id = "opspilot-' + profile + '"')) throw new Error(profile + " config missing isolated project_id");
      if ((profile === "opspilot-fresh" || profile === "development-ledger") &&
          files.some(file => file.includes("nova_agent_studio_core") || file.includes("production_rls_and_fk"))) {
        throw new Error(profile + " contains a project-specific migration that must be excluded");
      }
      if (profile === "production-ledger") {
        const requiredVersions = [
          "20261227101518", "20261227102037", "20261227105644",
          "20270101160433", "20270101160437", "20270101160440",
          "20270101160444", "20270101160447", "20270101164101",
          "20270101164105", "20270101164108", "20270101164123",
          "20270101164130"
        ];
        const missing = requiredVersions.filter(version => !files.some(file => file.startsWith(version + "_")));
        if (missing.length) throw new Error("Production ledger profile is missing versions: " + missing.join(", "));
      }
      console.log("PASS " + profile + ": " + count + " isolated migration files");
    }
    console.log("PASS migration profile manifest and staging self-test");
  } finally {
    for (const folder of created) fs.rmSync(folder, { recursive: true, force: true });
  }
}

function usage() {
  console.log([
    "Usage:",
    "  node scripts/opspilot-migration-profile.mjs self-test",
    "  node scripts/opspilot-migration-profile.mjs stage <profile>",
    "  node scripts/opspilot-migration-profile.mjs list <development-ledger|production-ledger> <project-ref>",
    "  node scripts/opspilot-migration-profile.mjs dry-run <development-ledger|production-ledger> <project-ref>",
    "",
    "Profiles:",
    ...Object.entries(PROFILES).map(([key, description]) => "  " + key + " — " + description),
    "",
    "Safety: this script has no apply, push, repair, or delete command."
  ].join("\n"));
}

function main() {
  const [command, profile, projectRef] = process.argv.slice(2);
  if (!command || command === "help" || command === "--help") return usage();
  if (command === "self-test") return selfTest();
  if (command !== "stage" && command !== "list" && command !== "dry-run") {
    throw new Error("Unsupported command. No write/apply command is provided.");
  }
  if (!profile) throw new Error("A migration profile is required.");
  if ((command === "list" || command === "dry-run") &&
      (!projectRef || !/^[a-z0-9]{20}$/.test(projectRef))) {
    throw new Error("A 20-character Supabase project ref is required.");
  }
  if ((command === "list" || command === "dry-run") &&
      profile !== "development-ledger" && profile !== "production-ledger") {
    throw new Error("Remote ledger checks are limited to the two documented shared environments.");
  }
  const staged = createWorkdir(profile);
  try {
    if (command === "stage") {
      console.log("Created isolated " + profile + " profile with " + staged.operations.length + " migrations:");
      console.log(staged.targetRoot);
      console.log("No remote database was contacted and no migration was applied.");
      return;
    }
    if (command === "list") {
      runSupabase(staged.targetRoot, ["migration", "list", "--remote=" + projectRef]);
      return;
    }
    console.log("READ-ONLY dry run. Review the complete proposed migration list before any separate release approval.");
    runSupabase(staged.targetRoot, ["db", "push", "--dry-run", "--remote=" + projectRef]);
  } finally {
    if (command !== "stage") fs.rmSync(staged.targetRoot, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  fail(error?.message ?? String(error));
}
