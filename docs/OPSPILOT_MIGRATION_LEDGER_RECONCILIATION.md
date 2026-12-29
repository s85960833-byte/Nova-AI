> **Latest read-only refresh — 29 December 2026 — supersedes older ledger/table snapshots below:** Supabase read-only APIs now report 38 migration rows in Development (`ops-pilot-official`) and 35 in Production (`opspilot-production`). Comparing the migration names after removing only a leading 14-digit source timestamp yields 33 common logical names, five Development-only records, and two Production-only records. The five Development-only records are `20261228095258 ops_pilot_owner_manager_dual_approval`, `20261228095913 ops_pilot_active_tenant_approval_insert_guard`, `20261228102920 ops_pilot_active_tenant_admin_rpcs`, `20261228111133 opspilot_private_admin_rpc_boundary`, and `20261228111720 ops_pilot_approval_signoffs_approver_index`. The two Production-only records are `20261223130000_nova_agent_studio_core` and `20261227020000_ops_pilot_production_rls_and_fk_index_hardening`.
>
> **Current table inventory:** Development has 12 public tables, all OpsPilot, including `ops_pilot_approval_signoffs`. Production has 13 public tables: 11 OpsPilot tables plus `nova_agents` and `nova_agent_runs`; `ops_pilot_approval_signoffs` is absent in Production. This is a read-only inventory, not a schema diff or proof of replay safety. No remote migration, repair, or schema write was executed during this refresh.
>
> **Stop condition:** Do not use the existing 33-row `development-ledger` staging profile against the now-38-row Development ledger until the five additional records are mapped to reviewed source migrations and a separate schema diff confirms their effects. Do not push or repair either shared database as a shortcut.
>
> **Current external blockers:** Vercel `GEMINI_API_KEY` and `OPS_PILOT_DATA_ENCRYPTION_KEY` are empty for Preview and Production; Preview `NYLAS_API_KEY` is empty; Google OAuth client credentials and SMTP configuration are absent. No authenticated Gemini/run-history test, real mailbox OTP, Gmail OAuth, buyer-owned install, two-company acceptance, physical Android acceptance, backup/restore drill, independent security/privacy review, or legal/IP clearance is complete. **Release decision remains HOLD — not cleared for sale, paid delivery, Production use, or source/IP transfer.**

# OpsPilot Supabase migration-ledger reconciliation

**Current release pointer (28 December 2026):** PR #13 is the active open Draft candidate at `41f67abd48ae0cada8c2e3e11b969e2db23d1452`; PR #12 and PR #14 are closed as superseded. Website run `52217112055` and PostgreSQL security run `52217112036` passed. Website CI includes a clean 33-migration PostgreSQL 17 rehearsal with TCP readiness. Historical PR #12 status references describe older snapshots only. Production has not been promoted.

**New source-only addition after the recorded 28 December snapshot:** PR #13 now includes `20261228100000_ops_pilot_owner_manager_dual_approval.sql` for fresh OpsPilot customer installs. It is not added to Development/Production historical ledger profiles because those remote ledgers have not been changed. The fresh-install rehearsal now expects 34 migrations; read-only shared-environment profiles remain 33 Development / 35 Production until a separately reviewed and approved migration plan is carried out.

**Decision: HOLD.** Do not run `supabase db push`, `supabase migration repair`, or direct SQL changes to the internal migration ledger against either shared environment until the local/remote comparison and schema diff are reviewed.

## Current read-only evidence — API refresh, 29 December 2026

| Environment | Applied ledger rows | Public table count | OpsPilot tables | Approval sign-offs table |
|---|---:|---:|---:|---|
| Development `ops-pilot-official` | 38 | 12 | 12 | Present |
| Production `opspilot-production` | 35 | 13 | 11 (plus 2 NOVA tables) | Absent |

The read-only migration API shows 33 matching logical migration names, five Development-only records listed in the refresh note above, and two Production-only records. The 33 common logical records still use environment-specific recorded version IDs that differ from source-file timestamps. For example, `ops_pilot_shared_approvals_audit` is recorded as version `20261224140110` in Development and `20261227101521` in Production, although its source file is `20261224120000_ops_pilot_shared_approvals_audit.sql`.

Development table names include `ops_pilot_approval_signoffs`; Production does not. Production also contains `nova_agents` and `nova_agent_runs`. The two NOVA tables are outside the OpsPilot table count and must not be treated as evidence that NOVA migrations belong in the OpsPilot Development project.

The migration list and table list are independent read-only inventories. They do not replace `supabase db diff`, a reviewed dry-run, verified backups, or a disposable Supabase forward/rollback rehearsal. The current ledger has drifted from the older 33/35 profile snapshot. No migration writes were performed in this refresh.

## Historical source-to-ledger mapping — shared 33-entry subset

The table below preserves the historical mapping of the 33 shared logical migrations. It is not a complete representation of the current Development ledger: the five Development-only rows now visible in the API are listed in the 29 December refresh note above and are not represented in this older 33-entry mapping. Remote IDs are not the original source-file timestamps.

| Source migration filename (without .sql omitted) | Development recorded version | Production recorded version |
|---|---|---|
| `20261224120000_ops_pilot_shared_approvals_audit` | `20261224140110` | `20261227101521` |
| `20261224130000_ops_pilot_specialist_runs` | `20261224140113` | `20261227101523` |
| `20261224140000_ops_pilot_approval_column_permissions` | `20261224140117` | `20261227101526` |
| `20261224150000_ops_pilot_database_generated_audit` | `20261224140120` | `20261227101530` |
| `20261224160000_ops_pilot_audit_privacy_and_function_hardening` | `20261224140123` | `20261227101532` |
| `20261224170000_ops_pilot_encrypted_run_size_limits` | `20261224140127` | `20261227101535` |
| `20261224180000_ops_pilot_encrypted_approval_payloads` | `20261224140130` | `20261227101538` |
| `20261224190000_ops_pilot_run_usage_limits` | `20261224163920` | `20261227101541` |
| `20261224200000_ops_pilot_google_gmail_connections` | `20261224164948` | `20261227101545` |
| `20261225151000_ops_pilot_quota_counter_saturation` | `20261225150021` | `20261227101735` |
| `20261225211500_ops_pilot_quota_rpc_invoker_rls` | `20261225154641` | `20261227101739` |
| `20261225220000_ops_pilot_tenant_registry_foundation` | `20261225155406` | `20261227101744` |
| `20261225221500_ops_pilot_tenant_fk_indexes` | `20261225155435` | `20261227101749` |
| `20261225223000_ops_pilot_create_tenant_rpc` | `20261225155543` | `20261227101753` |
| `20261225230000_ops_pilot_operational_tenant_isolation` | `20261225155940` | `20261227101759` |
| `20261225231000_ops_pilot_tenant_bootstrap_rls_fix` | `20261225160041` | `20261227101803` |
| `20261225232000_ops_pilot_tenant_invitations_and_member_admin` | `20261225160722` | `20261227101808` |
| `20261225233000_ops_pilot_tenant_rpc_invoker_rls` | `20261225160936` | `20261227101812` |
| `20261225234000_ops_pilot_invitation_verified_email_invoker_fix` | `20261225161129` | `20261227101825` |
| `20261226001000_ops_pilot_incident_registry` | `20261225163035` | `20261227101829` |
| `20261226002000_ops_pilot_incident_audit` | `20261225163040` | `20261227101834` |
| `20261226003000_ops_pilot_incident_fk_indexes` | `20261225163054` | `20261227101839` |
| `20261226004000_ops_pilot_human_confirmation_and_audit_retention` | `20261225163808` | `20261227101843` |
| `20261226004500_ops_pilot_rls_policy_consolidation_and_fk_indexes` | `20261225164552` | `20261227101851` |
| `20261226005000_ops_pilot_manual_incident_scope_provenance` | `20261225182945` | `20261227101856` |
| `20261226010000_ops_pilot_active_tenant_rls_guard` | `20261225184106` | `20261227101901` |
| `20261226011000_ops_pilot_active_tenant_rls_extended` | `20261225184135` | `20261227101906` |
| `20261226012000_ops_pilot_private_schema_usage_restore` | `20261225184254` | `20261227101910` |
| `20261226174711_optimize_ops_pilot_invitation_rls_auth_lookups` | `20261226174711` | `20261227101917` |
| `20261226175859_ops_pilot_tenant_invitation_read_column_grants` | `20261226175859` | `20261227101921` |
| `20261226175919_ops_pilot_tenant_invitation_token_hash_select_revoke` | `20261226175919` | `20261227101925` |
| `20261227000100_ops_pilot_derive_incident_resolution_actor` | `20261227042847` | `20261227101930` |
| `20261227105633_ops_pilot_google_connections_force_rls` | `20261227105633` | `20261227105644` |

Additional source/ledger differences:
- Production-only recorded logical names: `20261223130000_nova_agent_studio_core` and `20261227020000_ops_pilot_production_rls_and_fk_index_hardening`.
- Development-only recorded logical names: `ops_pilot_owner_manager_dual_approval`, `ops_pilot_active_tenant_approval_insert_guard`, `ops_pilot_active_tenant_admin_rpcs`, `opspilot_private_admin_rpc_boundary`, and `ops_pilot_approval_signoffs_approver_index`. The current repository/profile mapping for these five entries has not been fully reconciled; do not infer their SQL effects from their names.
- The two local FORCE-RLS files `20261227105633_ops_pilot_google_connections_force_rls.sql` and `20261227105644_ops_pilot_google_connections_force_rls.sql` contain the same idempotent ALTER statement but exist as two separate source timestamps. Development records the operation as `20261227105633`; Production records it as `20261227105644`. Each environment therefore has the other source timestamp unrecorded. Do not interpret this as two distinct schema changes.
- Production additionally records a Nova Agent Studio core baseline and a Production-specific RLS/FK-index hardening migration. Development has no corresponding ledger entries.
- This comparison matches migration-name strings from the live read-only API responses to local SQL filenames. It is a ledger/name reconciliation aid, not a schema diff or proof that replay is safe.

## What has already been verified

- Both projects are `ACTIVE_HEALTHY`.
- The 29 December public-object inventory found 12 OpsPilot tables in Development (including `ops_pilot_approval_signoffs`) and 13 total tables in Production (11 OpsPilot tables plus `nova_agents` and `nova_agent_runs`). Those two `nova_*` tables are Production-only under the current project layout; they have RLS enabled, FORCE RLS disabled, no `anon` SELECT/INSERT/UPDATE/DELETE privileges, and authenticated owner-scoped policies. They are outside the 11-table OpsPilot fingerprint, so the matching OpsPilot fingerprint must not be described as full public-schema parity.
- All 11 OpsPilot public tables have RLS and FORCE RLS enabled in both projects.
- Role `anon` has no SELECT, INSERT, UPDATE or DELETE table privileges on those OpsPilot tables.
- Schema fingerprints match for 109 OpsPilot columns, 32 policies, 87 constraints, 5 triggers and 41 indexes.
- Fourteen OpsPilot routines were compared. The quota routine's raw hash difference is whitespace/formatting only; the executable statements are the same.
- Rollback-only PostgreSQL security and tenant-isolation suites passed in both environments, with no fixture rows left behind.

Matching schema fingerprints and passing regression tests do not prove that migration histories are interchangeable or that every repository migration can safely be replayed.

## Mixed-product migration scope — stop condition

The flat `supabase/migrations` directory mixes schema changes for different project scopes:

- `20261223130000_nova_agent_studio_core.sql` starts with the explicit instruction: apply only to a dedicated NOVA Agent Studio Supabase project. It creates `public.nova_agents` and `public.nova_agent_runs`.
- `20261227020000_ops_pilot_production_rls_and_fk_index_hardening.sql` is labelled Production-specific and creates an index on `public.nova_agent_runs`, in addition to forcing RLS on the OpsPilot Google-connections table.
- The Development `ops-pilot-official` database currently has the 11 OpsPilot tables and no `nova_agents` / `nova_agent_runs` tables. Production has those two additional NOVA tables.

**Do not run an unfiltered `supabase db push` from this mixed directory against Development.** Depending on the local/remote ledger state, the CLI could propose creating NOVA core tables in the OpsPilot Development project, or a Production-specific migration could fail because `public.nova_agent_runs` is absent. Production's Nova core tables must not be treated as proof that the same scope belongs in Development.

The repository includes `scripts/opspilot-migration-profile.mjs`, which stages isolated workdirs for four explicit profiles: `opspilot-fresh` (33 OpsPilot-only migrations using canonical source timestamps), `nova-fresh` (NOVA core only), `development-ledger` (the historical 33 Development-recorded version IDs), and `production-ledger` (the 33 shared Development/Production logical migrations remapped to Production IDs plus the two Production-only entries). The Development profile does not yet include the five additional Development-only ledger records observed on 29 December; do not use it against the live Development project until reconciled. The helper has no apply, push, migration-repair, or deletion command. It supports staging, read-only `supabase migration list`, and `supabase db push --dry-run` only for the two known shared environment ledgers. Its manifest self-test is wired into Website CI. A separate CI step now applies all 33 OpsPilot-only migrations to disposable PostgreSQL 17 using minimal local Auth stand-ins; it verifies 11 tables have RLS + FORCE RLS and `anon` has no table privileges. This does not change either remote Supabase project, reproduce the managed Auth service, or count as buyer-owned installation acceptance.

Keep profile selection separate from schema/ledger verification. The local PostgreSQL 17 clean-install rehearsal now passes in Website CI. Next, review the complete output from each remote `migration list` and `db push --dry-run`; any unexpected migration is a stop condition. A disposable Supabase-project rehearsal, rollback test, backup verification and buyer-owned acceptance are still required before a buyer is given an apply procedure.

## Implemented migration profile helper

Run the profile manifest self-test from the repository root:

```bash
node scripts/opspilot-migration-profile.mjs self-test
```

Stage a fresh project profile:

```bash
node scripts/opspilot-migration-profile.mjs stage opspilot-fresh
node scripts/opspilot-migration-profile.mjs stage nova-fresh
```

For the shared existing environments, first compare the local profile to the recorded remote ledger, then preview—not apply—what the CLI proposes:

```bash
node scripts/opspilot-migration-profile.mjs list development-ledger smmwxcqxgcpmoaivzafz
node scripts/opspilot-migration-profile.mjs dry-run development-ledger smmwxcqxgcpmoaivzafz
node scripts/opspilot-migration-profile.mjs list production-ledger snnwcnfhajxqtbpwrixa
node scripts/opspilot-migration-profile.mjs dry-run production-ledger snnwcnfhajxqtbpwrixa
```

The profile helper writes only a disposable workdir under the operating system temp directory. The `list` and `dry-run` commands remove their generated workdir after completion. The staging command prints its generated path. No credential is written to a file by this helper. The helper does not perform backups, schema diffs, migration repairs, migrations, or production changes. Pin and record the Supabase CLI release used for the actual rehearsal; the current CLI v3 documentation confirms `--workdir`, explicit `--remote`, migration listing and dry-run behavior.

## Safe reconciliation procedure

1. Take and verify managed backups for both environments; perform the first rehearsal against disposable Supabase projects, never against Production.
2. Check out the exact PR #13 release commit and install a pinned, documented Supabase CLI version.
3. Run `supabase migration list --remote=<project-ref>` separately for Development and Production. Save the complete local/remote comparison output.
4. Run `supabase db diff --linked` (or the equivalent explicit remote target) separately against each environment and review the full generated SQL. Confirm any missing migration's effects are already present before deciding to repair its history.
5. Rehearse `supabase db push --dry-run --remote=<project-ref>` against each environment. A dry run that lists an unexpected baseline, duplicate, or destructive migration is a stop condition.
6. Where schema changes are already present and verified identical, use the supported `supabase migration repair <version> --status applied --remote=<project-ref>` command to reconcile the migration history only. This command changes migration metadata; it does not apply or revert the SQL.
7. Where a migration's actual schema change is missing, review and apply that migration through the supported CLI process in a staged environment first. Do not mark it applied as a substitute for executing it.
8. Repeat the migration list, schema diff, advisors, RLS privilege checks, and application regression suites after each approved reconciliation step. Keep separate evidence for Development and Production.

## Prohibited shortcuts

- Do not write directly to `supabase_migrations.schema_migrations` using SQL.
- Do not blindly apply all pending migrations to the shared Development or Production database.
- Do not assume that adding the `20261227105644` duplicate SQL file alone converges the different Production version timestamps.
- Do not repair a migration timestamp until its corresponding live schema effect is verified.
- Do not merge PR #13 or deploy Production based solely on matching table/policy/index counts.

## Official CLI references

- [Supabase migration list](https://supabase.com/docs/reference/cli/supabase-migration-list)
- [Supabase migration repair](https://supabase.com/docs/reference/cli/supabase-migration-repair)
- [Deploy database migrations](https://supabase.com/docs/guides/deployment/database-migrations)

**Current outcome — 29 December 2026:** read-only inventories confirm 38 Development migration rows / 12 OpsPilot tables and 35 Production migration rows / 11 OpsPilot tables plus two NOVA tables. The isolated 33-migration PostgreSQL 17 clean-install rehearsal and prior rollback-only security tests PASS, but remote schema/ledger reconciliation remains OPEN. Before any apply or repair: map the five Dev-only records to reviewed source files, run pinned-CLI remote schema diffs and dry-runs, verify managed backups, complete disposable Supabase forward/rollback rehearsal, and obtain separate release approval.
