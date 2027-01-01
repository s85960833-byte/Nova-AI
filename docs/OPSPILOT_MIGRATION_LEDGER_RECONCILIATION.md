> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
> **Verified snapshot — 30 December 2026 (IST), exact current head `98354f496db2573efdc24b785f17c864e569b904`.**
>
> **Deployment and CI:** Render service `opspilot-official` is LIVE on deployment `dep-dcq79huc6qcc73f49iqg` from this exact head. Public homepage and `/api/health` return HTTP 200; canonical and Open Graph URLs both equal `https://opspilot-official.onrender.com/`. Website checks #1387 (run `52667953134`) and PostgreSQL security regression #562 (run `52667953136`) both completed SUCCESS on this exact head. Website CI passed source/static checks, the 38-migration disposable PostgreSQL 17 rehearsal, JavaScript checks, desktop/mobile Playwright, customer Docker smoke, and exact-image SPDX SBOM generation/archive.
>
> **Direct database security verification:** Read-only catalog SQL against the current Development and Production projects confirmed every OpsPilot public table has both RLS and FORCE RLS enabled and the `anon` role has no SELECT, INSERT, UPDATE or DELETE privilege. Development: 12/12 OpsPilot tables. Production: 11/11 OpsPilot tables. No Production schema, migration ledger, or data was changed.
>
> **Current PR stack — verified after reconciliation:** PR #13, #17, #20 and #21 are OPEN, Draft and unmerged. GitHub reports all four as mergeable; each stacked branch is ahead of its parent with zero commits behind. Merge commits are recorded for PR #17 (`84624a057cb8f68f1e6600173d7d597e059dccdb`), PR #20 (`57c2ffe45d4a9e06b3fdbf471f7bbc66e90ebc7f`) and PR #21 (`f1a78e20f5296f0ee15a6db7faa60300b5c27d6a`). The latest PR #21 head adds a test comment only. No PR has been merged and `main` remains unchanged.
>
> **Supabase/Auth:** Development and Production projects are ACTIVE_HEALTHY; Development still has the leaked-password-protection warning and Production has no warning-level findings. The available Supabase connector exposes project/database operations but not hosted Auth SMTP or Redirect URL settings. Current Supabase docs say the built-in SMTP is limited to pre-authorised team addresses and is rate-limited; custom SMTP requires provider host, port, username, password and sender address, then configuration in Auth settings. Do not send further OTP requests while the recent email rate limit is active. The exact hosted Auth redirect allow-list and real Render inbox/link callback remain unverified.
>
> **Gemini/Nylas:** Render environment inventory confirms the required variable names exist, but secret values are masked and not inspectable. Health `modelConfigured=true` proves configuration presence only, not an authenticated Gemini request. Unauthenticated specialist and Nylas endpoints return HTTP 401, proving only the authentication gate. No signed-in inference, three-agent acceptance, or owner-authenticated Nylas mailbox read has been accepted. External actions remain disabled.
>
> **Monitoring:** Render service is on the Free plan. The current metrics query returned no HTTP request-count or latency samples; CPU and memory samples were present. This does not establish alert delivery or alert ownership. No connected Render action is available here to configure alert recipients.
>
> **Still owner/customer-gated:** Custom SMTP credentials and configuration; hosted Supabase redirect allow-list confirmation; real OTP delivery and click-through; signed-in Gemini and all three specialist runs; Nylas owner mailbox/grant validation; remote migration dry-run/schema diff and verified Production backup/restore before any approved migration; physical Android test; buyer-owned installation and customer-account E2E; GitHub main branch protection through repository-admin access; alert recipient/ownership; independent security/privacy and licence/IP/legal review; pilot consent/payment.
>
> **Release decision: HOLD.** Do not merge, migrate Production, sell, hand over, or use live customer data until all applicable gates are completed and evidenced.
>
> ---
>
> **Current verified snapshot — 30 December 2026 (IST) — supersedes older snapshots below.**
>
> **Candidate/deployment:** PR #21 remains OPEN, Draft and unmerged at `c82710ca529844a73efa5be3c1ca53c6398d87ad` on `feature/opspilot-device-local-workspaces`. Render `opspilot-official` is LIVE on deployment `dep-dcq78egm7kps7391flmg`. The homepage canonical and Open Graph URLs now resolve to `https://opspilot-official.onrender.com/`. Website checks #1385 and PostgreSQL security regression #561 both PASS on this exact commit.
>
> **Read-only Supabase reconciliation:** Development `ops-pilot-official` and Production `opspilot-production` are ACTIVE_HEALTHY. Development lists 38 migration entries; Production lists 35. This remains 33 shared logical OpsPilot migrations, five Development-only approval/admin hardening migrations, and two Production-only entries (NOVA baseline and Production hardening). Table inventory lists 12 OpsPilot tables in Development and 11 in Production; every observed public table has RLS enabled. Production additionally contains two NOVA tables. No Production migration, migration repair, schema mutation, or ledger write was made.
>
> **Security and rollout boundary:** Development has one Auth warning for disabled leaked-password protection; Production's warning-level security scan returned no findings. CI's 38-migration PostgreSQL 17 fresh-install rehearsal and Development rollback-only security regression passed; neither is a remote Production migration rehearsal. Do not apply migrations to Production until the project-specific remote dry-run/schema diff and a verified backup/restore are complete.
>
> **Live integration evidence:** Render `/api/health` returns HTTP 200 and reports model configuration present, but no authenticated Gemini request or three-agent run has been proven. Unauthenticated specialist/Nylas endpoints return HTTP 401, proving only the authentication gate. Supabase Auth logs show successful magic-link send events and one local-development verify/login event, followed by OTP rate-limit responses; there is no confirmed Render-hosted OTP inbox/callback acceptance. Custom SMTP and Supabase Auth Redirect URL allow-list remain unverified. Nylas owner grant/mailbox validation remains unaccepted.
>
> **Release decision: HOLD.** No Production schema, branch, or customer-data changes were made. Keep PR #21 Draft/unmerged until the remaining external acceptance and release gates are closed.
>
> ---
>
> **Current verified snapshot — 29 December 2026, 23:00 IST — supersedes the older snapshots below.**
>
> **Candidate and deployment:** PR #21 remains OPEN, Draft and unmerged; candidate head `eb4b19f735889df379f1426c1771d80e9404d206` on `feature/opspilot-device-local-workspaces`, stacked on `feature/opspilot-device-vault`. The Render service `opspilot-official` is LIVE from this same commit; its latest build and deployment succeeded. The live `/api/health` endpoint returns HTTP 200 and reports Auth/model configuration present, encrypted device-local workspace readiness and specialist-run readiness. Workspace content is not persisted server-side; external actions are disabled and human review is required.
>
> **Automated verification:** Website checks run #1372 and PostgreSQL security regression run #554 both completed SUCCESS on the exact candidate head. Website CI covers static/JavaScript checks, a 38-migration PostgreSQL 17 disposable fresh install, Chromium encrypted IndexedDB backup export/delete/import/restore, desktop/mobile browser checks, customer Docker smoke and SPDX SBOM generation/archive. The security job uses Development with rollback-only tenant-isolation checks; it is not a Production migration or customer acceptance test.
>
> **Supabase:** Both Development and Production are ACTIVE_HEALTHY. The read-only ledgers show 38 Development entries and 35 Production entries: 33 shared logical OpsPilot migrations, five Development-only approval/admin hardening migrations, and two Production-only entries (the NOVA core baseline and Production hardening). No Production migration was applied in this verification. Development has one warning for disabled leaked-password protection; the linked Supabase organization is on the Free plan. Production's warning scan returned no findings.
>
> **Live integration limits:** Unauthenticated requests to `/api/gmail-messages?provider=nylas` and `/api/specialist-run` return `authentication_required`; this verifies the login gate only. It does not prove a real Nylas owner-mailbox read, Gemini inference, or signed-in OpsPilot/Marketing/RevOps runs. Render contains the required variable names, but secret values were masked and not validated. No email was sent.
>
> **Operations:** Render returned no HTTP request, latency or CPU metric points for the last 24 hours, so alerting/monitoring coverage remains unverified. GitHub's connected integration returned 403 for main branch-protection details; the repository ruleset list was empty. Browser CI is not a physical Android device test.
>
> **Remaining release gates:** Confirm Supabase Auth redirect allow-list; configure Custom SMTP and test a real OTP; run authenticated Gemini and all three specialist workflows; verify the Nylas grant against the authenticated owner mailbox; run remote migration dry-run/schema diff and verify Production backup/restore before any approved migration; complete physical Android acceptance, buyer-owned clean install and customer-account E2E; verify main branch protection; finish independent security/privacy and licence/legal review; configure alert destination/ownership; and obtain pilot consent/payment.
>
> **Decision: RELEASE HOLD.** Do not merge to `main`, change Production schema, sell, hand over, or use live customer data until the applicable gates above are completed and evidenced.
>
> ---
>
> **Latest verified snapshot — 29 December 2026 — PR #21 device-local branch.** Current branch: `feature/opspilot-device-local-workspaces`; exact verified code head before this documentation refresh: `418520e3ace089df96d153997557417a6fd3ca0c`. Website checks run `52564111268` (#1355) completed **SUCCESS**: source validation, 38-migration disposable PostgreSQL 17 clean install, inline JavaScript checks, desktop/mobile browser tests, customer-owned Docker smoke, SPDX SBOM generation and artifact archive. Vercel Preview deployment `dpl_24HhMweegX4oFVxWzM3RvePKvjPt` is READY at https://nova-agent-studio-git-feature-opspilot-de-85a9e3-shreyansh-a9b6.vercel.app.
>
> **Read-only ledger reconciliation:** Development lists 38 rows; Production lists 35. There are 33 shared logical names, five Development-only names, and two Production-only names. All five Development-only migration source files are present in this branch and mapped by `scripts/opspilot-migration-profile.mjs`: (1) dual approval `20261228095258`, (2) active-tenant approval insert guard `20261228095913`, (3) active-tenant admin RPCs (source `20261228121500`, Development ledger version `20261228102920`), (4) private admin RPC boundary (source `20261228130000`, Development ledger version `20261228111133`), and (5) approval-signoff approver index (source `20261228133000`, Development ledger version `20261228111720`). The profile self-test expects 38 Development and 35 Production entries; CI's fresh OpsPilot profile applies 38 migrations to disposable PostgreSQL 17 and verifies 12 OpsPilot tables, RLS + FORCE RLS, and no anon table privileges. The API's migration `name` labels are not a canonical filename join key: Production labels often retain the original source timestamp prefix, while the Development private-admin-RPC label is `opspilot_private_admin_rpc_boundary` and its source filename uses `ops_pilot_private_admin_rpc_boundary`. The profiles therefore map by recorded version IDs. A remote Supabase CLI `migration list` / `db push --dry-run` and schema diff are still required to verify the exact remote proposal before any apply.
>
> **Stop conditions still apply:** This proves the source-to-ledger mapping and clean disposable install only. No migration was applied or repaired in either shared Supabase project. Production still lacks `ops_pilot_approval_signoffs`; the five Development-only migrations remain unapplied there. An authenticated remote `supabase db push --dry-run`, independent remote schema diff, production backup verification and explicit release approval remain required before any Production migration.
>
> **Current application/release state:** PR #21 remains OPEN, Draft and unmerged, stacked on PR #20. Production remains on older `main` and its health response is `setup_required`. The current Preview health response reports account/device-local workspace readiness, but AI model configuration is still missing. Current product architecture stores workspace, incident, approval, run-history and audit-note records in an encrypted browser/device vault; prompts/context are sent to the configured AI provider only after user consent. This is not zero-egress, and local audit/sign-offs are not server-attested. Release remains **HOLD**.
>
> ---
>
> **CURRENT RELEASE SNAPSHOT — 29 DECEMBER 2026 — supersedes all older status snapshots below.** PR #20 `feature/opspilot-device-vault` is OPEN, Draft and unmerged at `172e0831a5937c54fe016ebc0436bb23b38e4534`. Its GitHub Actions Website checks run `52333076978` completed SUCCESS. The exact-commit Vercel Preview deployment `dpl_3pDafRKyBiDYEP5SJq6m8CjXcYm9` is READY at https://nova-agent-studio-kpr0vn0mp-shreyansh-a9b6.vercel.app. PR #18 (Vercel Hobby function-count fix) is also unmerged; its Preview is READY. PR #13 and #17 remain Draft and unmerged. No Production merge, deployment, or database migration was performed in this work pass.
>
> **Current Supabase read-only snapshot:** Development `ops-pilot-official` is ACTIVE_HEALTHY with 38 migration ledger entries and 12 OpsPilot tables, including `ops_pilot_approval_signoffs`; Production `opspilot-production` is ACTIVE_HEALTHY with 35 ledger entries and 11 OpsPilot tables, without that sign-off table. All observed OpsPilot tables have RLS enabled. Development Security Advisor reports one warning: leaked-password protection disabled; Production Security Advisor and Production Health Advisor returned no findings. The migration-profile helper and 38-migration disposable PostgreSQL 17 rehearsal are covered by the passing PR #20 CI. The 5 newer approval/admin hardening migrations are not applied to Production.
>
> **Current Vercel configuration inventory:** `GEMINI_API_KEY`, `GEMINI_MODEL`, and `OPS_PILOT_DATA_ENCRYPTION_KEY` environment entries exist for Preview and Production. Secret values remain masked and were not retrieved or validated; configuration presence is not proof of a successful Gemini request. Nylas credentials are Preview-only and `NYLAS_SEND_ENABLED=false`. Supabase-hosted Auth redirect allow-list, custom SMTP delivery, real email OTP, authenticated Gemini inference, and owner-authenticated Nylas mailbox acceptance remain unverified.
>
> **Privacy and release boundary:** PR #20 encrypts new specialist run history in the browser vault only. Prompts/context still leave the device for server-assisted AI inference; tenant/quota metadata, workspace records, memberships, approvals, audit records, incidents and integrations remain remote. This is not full local-first, zero-egress, or Production-ready. Production's latest Vercel deployment record still points to old `main` commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`; last recorded health was `setup_required`.
>
> **Still owner/customer-gated:** Supabase Auth URL/SMTP setup and real mailbox test; authenticated model request; Production backup and reviewed migration rollout; buyer-owned clean install and customer account acceptance; physical Android validation; backup/restore on the target environment; monitoring ownership; external security/privacy and legal/licence/IP review; pilot consent/payment. GitHub branch-protection read returned 403 for the connected integration and the repository ruleset list was empty; no branch-protection change was made. **Decision: HOLD — do not sell, hand over, or use with live customer data yet.**
>
> ---
>
> **Current verified state — 28 December 2026:** The Development Supabase project `ops-pilot-official` now records 38 migrations. PR #17 contains five additive security/performance migrations after the 33-migration OpsPilot baseline: dual approval (`20261228095258_ops_pilot_owner_manager_dual_approval.sql`), active-tenant approval insert guard (`20261228095913_ops_pilot_active_tenant_approval_insert_guard.sql`), active-tenant admin RPC hardening (`20261228121500_ops_pilot_active_tenant_admin_rpcs.sql`, recorded as `20261228102920`), the private privileged-RPC boundary (`20261228130000_ops_pilot_private_admin_rpc_boundary.sql`, recorded as `20261228111133`), and the approver foreign-key index (`20261228133000_ops_pilot_approval_signoffs_approver_index.sql`, recorded as `20261228111720`).
>
> **Development verification:** The 24-point PostgreSQL security regression passed in CI and directly against Development, including authenticated RPC-wrapper and rollback-only tenant-isolation checks. The five privileged implementations live in the non-exposed `private` schema; their original `public` RPC names remain authenticated `SECURITY INVOKER` wrappers. Live catalog verification confirms fixed empty `search_path`, authenticated-only execution, no `anon` or `PUBLIC` execution, and preserved `auth.uid()`/tenant-role guards. Supabase Security Advisor no longer reports the five authenticated SECURITY DEFINER warnings. The FK index finding is cleared. The 23 unused-index INFO notices remain; indexes were not dropped without workload evidence.
>
> **Production state:** Production remains at its pre-existing 35-row ledger ending with `20261227105644 ops_pilot_google_connections_force_rls`. None of the five PR #17 migrations has been applied to Production. Production source deployment, PR merge, live customer mailbox actions, and email sending remain disabled pending acceptance/release approval.
>
> **Fresh-install profiles:** A clean OpsPilot-only installation stages 38 migrations (33 baseline OpsPilot migrations plus five reviewed security/performance migrations). The Development reconciliation profile stages its 38 exact recorded versions. Production remains a separate 35-version historical mapping.
>
> **Outstanding release blockers:** Supabase Auth's hosted Redirect URLs list for the exact PR #17 Preview callback still needs owner confirmation; Vercel Preview SSO prevents this session from exercising the signed-in workspace; the Nylas Sandbox grant/inbox acceptance has not been performed through an owner-authenticated session. Leaked-password protection remains disabled because the linked Supabase organization is on the Free plan; Supabase documents the feature as Pro-and-above. `NYLAS_SEND_ENABLED=false`; no test email has been sent. **Decision remains HOLD — not Production-ready or cleared for customer use.**
>
> The sections below are retained as the historical pre-PR #17 reconciliation snapshot; their earlier row counts and release pointers are not the current state.

# OpsPilot Supabase migration-ledger reconciliation

**Current release pointer (28 December 2026):** PR #13 is the active open Draft candidate at `41f67abd48ae0cada8c2e3e11b969e2db23d1452`; PR #12 and PR #14 are closed as superseded. Website run `52217112055` and PostgreSQL security run `52217112036` passed. Website CI includes a clean 33-migration PostgreSQL 17 rehearsal with TCP readiness. Historical PR #12 status references describe older snapshots only. Production has not been promoted.

**Historical pre-PR #17 note (superseded):** This paragraph describes the earlier source-only dual-approval proposal before it was applied to Development. The current applied versions and ledger counts are recorded in the update at the top of this document.

**Decision: HOLD.** Do not run `supabase db push`, `supabase migration repair`, or direct SQL changes to the internal migration ledger against either shared environment until the local/remote comparison and schema diff are reviewed.

## Current read-only evidence

The Supabase migration-list API returned:

| Environment | Applied ledger rows | First observed entries | Last observed entries |
|---|---:|---|---|
| Development `ops-pilot-official` | 33 | `20261224140110 ops_pilot_shared_approvals_audit` | `20261227105633 ops_pilot_google_connections_force_rls` |
| Production `opspilot-production` | 35 | `20261227101518 20261223130000_nova_agent_studio_core` | `20261227105644 ops_pilot_google_connections_force_rls` |

This is not simply a one-row difference. Both Development and Production record shared logical migrations under environment-specific version IDs that differ from the original SQL filenames and from each other. For example, the shared approvals/audit migration is recorded as `20261224140110` in Development and `20261227101521` in Production, although its source file is `20261224120000_ops_pilot_shared_approvals_audit.sql`. Production also includes a Nova Agent Studio core baseline and a Production-specific RLS/FK-index hardening migration.

The repository contains both:
- `20261227105633_ops_pilot_google_connections_force_rls.sql` — recorded by Development as version `20261227105633`.
- `20261227105644_ops_pilot_google_connections_force_rls.sql` — recorded by Production as version `20261227105644`.

Both statements perform the same idempotent `ALTER TABLE public.ops_pilot_google_connections FORCE ROW LEVEL SECURITY`. The second source file documents that it was added to represent Production's existing versioned operation. Keeping the duplicate SQL in source does **not** by itself normalize the full remote history: migration-list compares timestamps, and the other Production version IDs remain different.

## Exact source-to-ledger mapping — read-only API snapshot, 28 December 2026

The migration directory contains 36 SQL files representing 35 distinct logical migration names. 33 logical migrations are recorded in both environments, and all 33 shared logical migration records use different recorded version IDs. Those remote IDs are not the original source-file timestamps.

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
- Production-only source migrations: `20261223130000_nova_agent_studio_core`, `20261227020000_ops_pilot_production_rls_and_fk_index_hardening`; Development has no ledger rows for these.
- Development-only source migrations: none by logical migration name.
- The two local FORCE-RLS files `20261227105633_ops_pilot_google_connections_force_rls.sql` and `20261227105644_ops_pilot_google_connections_force_rls.sql` contain the same idempotent ALTER statement but exist as two separate source timestamps. Development records the operation as `20261227105633`; Production records it as `20261227105644`. Each environment therefore has the other source timestamp unrecorded. Do not interpret this as two distinct schema changes.
- Production additionally records a Nova Agent Studio core baseline and a Production-specific RLS/FK-index hardening migration. Development has no corresponding ledger entries.
- This comparison matches migration-name strings from the live read-only API responses to local SQL filenames. It is a ledger/name reconciliation aid, not a schema diff or proof that replay is safe.

## What has already been verified

- Both projects are `ACTIVE_HEALTHY`.
- A separate public-object inventory on 28 December found 11 OpsPilot tables in Development and 13 matching-scope tables in Production: the same 11 OpsPilot tables plus `nova_agents` and `nova_agent_runs` in Production. Those two `nova_*` tables are Production-only under the current project layout; they have RLS enabled, FORCE RLS disabled, no `anon` SELECT/INSERT/UPDATE/DELETE privileges, and authenticated owner-scoped policies. They are outside the 11-table OpsPilot fingerprint, so the matching OpsPilot fingerprint must not be described as full public-schema parity.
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

The repository now includes `scripts/opspilot-migration-profile.mjs`, which stages isolated workdirs for four explicit profiles: `opspilot-fresh` (33 OpsPilot-only migrations using canonical source timestamps), `nova-fresh` (NOVA core only), `development-ledger` (the 33 Development-recorded version IDs), and `production-ledger` (the 33 shared Development/Production logical migrations remapped to Production IDs plus the two Production-only entries). The helper has no apply, push, migration-repair, or deletion command. It supports staging, read-only `supabase migration list`, and `supabase db push --dry-run` only for the two known shared environment ledgers. Its manifest self-test is wired into Website CI. A separate CI step now applies all 33 OpsPilot-only migrations to disposable PostgreSQL 17 using minimal local Auth stand-ins; it verifies 11 tables have RLS + FORCE RLS and `anon` has no table privileges. This does not change either remote Supabase project, reproduce the managed Auth service, or count as buyer-owned installation acceptance.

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

**Current outcome:** schema-level security checks PASS, and the isolated 33-migration PostgreSQL 17 clean-install rehearsal PASS. Complete remote ledger reconciliation remains OPEN and requires a pinned Supabase CLI, verified backups, remote schema diffs, remote dry-run review, disposable Supabase rollback rehearsal and separately approved staging.
