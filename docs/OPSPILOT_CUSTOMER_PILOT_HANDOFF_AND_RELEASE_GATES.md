> **Current verified snapshot — 30 December 2026, 00:36 IST — supersedes the older snapshots below.**
>
> **Candidate and deployment:** PR #21 remains OPEN, Draft and unmerged; branch `feature/opspilot-device-local-workspaces`, current documentation head `6bdda8ca85553920b0956ff85c6e4045fd7853b5`. The application source remains the previously tested `eb4b19f735889df379f1426c1771d80e9404d206`; this head is documentation-only. Render service `opspilot-official` is LIVE. After correcting the callback environment variable, deployment `dep-dcq07v2jnfac73dp3cbg` completed LIVE. `OPS_PILOT_AUTH_REDIRECT_URL` is explicitly set to `https://opspilot-official.onrender.com/ops-pilot.html`.
>
> **Live verification:** `/api/health` returns HTTP 200 and reports account/device-vault/model configuration present; this is configuration readiness, not proof of successful Gemini inference. Unauthenticated `/api/auth`, `/api/specialist-run`, and `/api/gmail-messages?provider=nylas` return HTTP 401. Legacy cloud workspace, invitation, approval, and incident endpoints return HTTP 410 with `device_local_storage_required`.
>
> **Passwordless email:** One real sign-in request was accepted by the app. Development Auth logs contain a `mail.send` magic-link event at `2026-12-29T19:04:40Z` for the owner test address. This confirms the request reached Supabase's mail-send stage and the configured callback was accepted; it does **not** prove inbox delivery, a user click, or an authenticated app session. Custom SMTP is still not configured/verified.
>
> **Automated verification:** On documentation head `6bdda8ca85553920b0956ff85c6e4045fd7853b5`, Website checks #1373 (push) and #1374 (pull request), plus PostgreSQL security regression #555, all completed SUCCESS. Website checks include static/source validation, a 38-migration PostgreSQL 17 disposable install, encrypted IndexedDB backup export/delete/import/restore, desktop/mobile Chromium tests, customer Docker build/smoke, and SPDX SBOM generation/archive. Security regression uses Development and rollback-only tenant-isolation tests; it is not a Production migration or customer acceptance test.
>
> **Supabase catalog and migrations:** Development and Production are both ACTIVE_HEALTHY. Read-only ledgers show 38 Development migrations and 35 Production migrations. Development has 12 OpsPilot tables; Production has 11 and is missing `ops_pilot_approval_signoffs`. All 12/12 Development and 11/11 Production OpsPilot tables have RLS and FORCE RLS enabled; catalog checks found zero table-level privileges for role `anon`. Policy counts are 30 and 29. Private SECURITY DEFINER functions inspected have an empty pinned search_path and no anon EXECUTE. No Production migration was applied. A remote CLI dry-run/schema diff and verified backup/restore rehearsal remain required before any reviewed Production rollout.
>
> **Advisor and plan limits:** Development still has the warning `auth_leaked_password_protection` disabled. The linked Supabase organization is Free; Supabase documentation places leaked-password protection on Pro and above. No plan upgrade or charge was initiated. Performance Advisor reports 23 unused-index candidates in Development and 28 in Production; none were dropped. Production returned no warning-or-higher advisor finding.
>
> **Provider and user acceptance:** Render environment-variable names for Gemini and Nylas are present, but secret values are masked and have not been validated. No authenticated live Gemini request or OpsPilot/Marketing/RevOps run is proven. No owner-authenticated Nylas grant/mailbox read is proven. Physical Android recovery, buyer-owned clean install, signed-in customer E2E with tenant-isolation checks, and pilot acceptance are not complete.
>
> **Operations, legal and repository controls:** Recent Render app/request log queries returned no error/request rows; CPU/memory samples exist, but HTTP request-count and latency metrics returned no points. Alert destination/ownership remains unverified. GitHub branch-protection read returned 403 for the connected integration; repository rulesets are empty. PR #21 remains Draft/unmerged and `main` was not changed. The SPDX SBOM exists, but its inventory review is not legal licence clearance: two package records remain `NOASSERTION`, and formal notice-bundle, vulnerability, IP/chain-of-title, and counsel reviews remain open.
>
> **Remaining owner/customer gates:** Click and verify the newest magic link; configure Custom SMTP and verify inbox delivery; run authenticated Gemini and all three specialists; verify Nylas against the authenticated owner mailbox; complete remote migration dry-run/schema diff and verified Production backup/restore before any approved apply; complete physical Android recovery and buyer-owned install/customer acceptance; set and verify main branch protection; configure monitoring alerts/ownership; complete independent security/privacy and licence/legal review; and obtain pilot consent/payment.
>
> **Decision: RELEASE HOLD.** Do not merge to `main`, apply Production migrations, sell, hand over, or use live customer data until these gates are completed and evidenced.

>
> ---
>> **Latest verification — 29 December 2026, 22:08 IST.** PR #21 latest application/test head `b6a33ec24638544d9b1ed9ddd83f2ee6482ce790`; Website checks run #1364 (`52565365105`) completed **SUCCESS**. In addition to the 38-migration PostgreSQL 17 clean-install rehearsal, desktop/mobile tests, Docker smoke and SPDX SBOM archive, Chromium now performs an actual IndexedDB restore: it exports the encrypted vault, deletes the browser database, imports the backup and verifies the workspace and encrypted records return. Backup restore UI now refreshes the workspace list.
>
> **Exact Preview deployment:** `dpl_2Z2p4za1cMga5W7KoeNs9wZtSg63` READY (commit `b6a33ec...`) at https://nova-agent-studio-git-feature-opspilot-de-85a9e3-shreyansh-a9b6.vercel.app. Live health HTTP 200 reports `readyForDeviceLocalWorkspace=true` and `modelConfigured=false`; account auth is configured, but specialist/AI runs are not ready. Unauthenticated auth/specialist routes return 401; cloud approvals/Google OAuth routes return 410 as designed for device-local storage. Nylas route is auth-gated (401); live Nylas mailbox verification still requires API key and owner binding.
>
> **Release remains HOLD.** Production still has old `main` and health `setup_required`; no Production migration/deploy/merge was made. Current Preview Gemini key is absent; SMTP/Auth dashboard acceptance, live AI/three-agent runs, Nylas owner mailbox verification, production backup/migration rollout, main branch protection, physical Android acceptance, monitoring/alert destination, buyer-owned installation and customer E2E, independent legal/security review, and pilot consent/payment are still not complete.
>
> ---
>
> **Latest verified release snapshot — 29 December 2026, 21:56 IST.** Active PR: [#21](https://github.com/s85960833-byte/Nova-AI/pull/21), OPEN, Draft, unmerged; branch `feature/opspilot-device-local-workspaces`, base PR #20. Verified commit `418520e3ace089df96d153997557417a6fd3ca0c`. Website CI run #1355 (`52564111268`) **PASS** including 38-migration disposable PostgreSQL 17 rehearsal, desktop/mobile Playwright browser tests, customer-owned Docker smoke, SPDX SBOM generation and archive. Preview deployment `dpl_24HhMweegX4oFVxWzM3RvePKvjPt` is READY at https://nova-agent-studio-git-feature-opspilot-de-85a9e3-shreyansh-a9b6.vercel.app.
>
> **Latest Preview health:** HTTP 200; account authentication configured; device-local encrypted workspace path ready; specialist/model runs are **not ready** because no Preview Gemini/provider key is configured. The health endpoint was corrected so it no longer incorrectly requires the legacy server-side encryption key for a browser-encrypted device vault. Unauthenticated `/api/auth` returns 401. The old cloud `/api/approvals` route returns 410 by design because records now live in the local vault.
>
> **Email integrations:** The current PR #21 deliberately disables Google OAuth and Gmail cloud-token routes (HTTP 410) to avoid persisting OAuth refresh tokens in Supabase. This means live Gmail OAuth is **not part of this architecture** until a separately reviewed device-local OAuth design is implemented. Nylas Sandbox read-only preview remains supported through `/api/gmail-messages?provider=nylas`, but `NYLAS_API_KEY` and `NYLAS_OWNER_EMAIL` are absent from Vercel; the existing Preview grant ID/API URI alone is insufficient. `NYLAS_SEND_ENABLED=false`. No mailbox connection or email send was accepted.
>
> **Supabase and Production:** Development has 38 ledger entries/12 OpsPilot tables; Production has 35 entries/11 OpsPilot tables and is missing `ops_pilot_approval_signoffs`. The five Dev-only source migrations now exist and map correctly in the 38-entry profile, but have not been applied to Production. Both projects are ACTIVE_HEALTHY; Development Security Advisor still reports leaked-password protection disabled. The Supabase organization is Free; this protection requires Pro or above. Production Vercel health still reports `setup_required`; no Production merge, migration, or deployment was made.
>
> **Operational gates:** No runtime error clusters were found in the last hour, but no Vercel drains/alert destination is configured. GitHub `main` branch protection cannot be changed through the connected GitHub integration (branch-protection API returned 403; repository rulesets list is empty). CI mobile-browser tests pass, but physical Android acceptance is not complete. The encrypted vault includes backup export/import code and tests, but no physical Android recovery or buyer-owned restore drill is accepted. Buyer-owned clean installation, customer-account E2E, independent security/privacy and legal/licence review, monitoring/incident ownership, pilot consent and payment remain open.
>
> **Release decision: HOLD — not ready for Production, live customer data, paid delivery, sale, or source/IP handover.**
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
> **Latest exact-head update — 28 December 2026 — supersedes older status snapshots in this document:** Latest verified application-code commit `ed50ac398c25261909e9922bfe770b9af48e6057`. Website CI `52244002411` and PostgreSQL security CI `52244002341` both PASS. Website CI passed source checks, 34-migration / 12-table disposable PostgreSQL 17 installation, Owner+Manager dual sign-off and audit tests, Viewer denial, desktop/mobile browser tests, customer-owned Docker build/runtime smoke, and SPDX SBOM archive. Exact-head Vercel Preview `dpl_3bNxAXuLsmcYroNa4P6JqCDJNqsG` is READY in Mumbai; Preview SSO remains enabled and authenticated customer acceptance is not claimed. Root `api/*.js` count is 12 with a CI guard. SBOM artifact `18027843997`, SHA-256 `4c2d28be7d051e26d966b684a98fd6f3eaf92849b3cf8b96325fccc39e58b282`, expires 27 January 2027.
>
> **Shared-schema rollback rehearsal:** The new dual-approval migration and workflow were executed inside explicit transactions against both existing Supabase Dev and Production schemas. Owner-only pending state, separate Manager approval, rejection, Viewer denial, four audit events, and denial of authenticated table/column UPDATE bypass all passed. Both transactions were rolled back; the new sign-off table remains absent and no shared migration ledger or data changed.
>
> **Current external blockers:** Vercel environment inventory shows `GEMINI_API_KEY` and `OPS_PILOT_DATA_ENCRYPTION_KEY` are present but empty for Preview and Production; Google OAuth client credentials and SMTP configuration are not present. Both shared Supabase projects still have 11 OpsPilot tables and the legacy approval UPDATE grants because the migration has not been applied. Development/Production ledgers remain 33/35. No authenticated Gemini/run-history, real mailbox OTP, Gmail OAuth, buyer-owned install, two-company acceptance, physical Android, backup/restore drill, independent security/privacy review, or legal/IP clearance has been completed. **Decision remains HOLD — not cleared for sale, paid delivery, Production use, or source/IP transfer.**

# OpsPilot — Buyout Readiness and Release Gates

**Decision:** NOT READY FOR SALE OR SOURCE-CODE HANDOVER  
**Snapshot:** 28 December 2026  
**Repository:** `s85960833-byte/Nova-AI`  
**Working branch:** `feature/opspilot-buyout-hardening`  
**PR:** [#13 — OpsPilot buyout hardening](https://github.com/s85960833-byte/Nova-AI/pull/13) — OPEN, DRAFT, UNMERGED  
**Latest checked branch head:** `41f67abd48ae0cada8c2e3e11b969e2db23d1452` — Website run `52217112055` PASS; PostgreSQL security run `52217112036` PASS. Website CI includes the disposable PostgreSQL 17 clean-install rehearsal with TCP readiness. See [GitHub PR #13](https://github.com/s85960833-byte/Nova-AI/pull/13).  
**Main head:** `19c2bec79b97d41b15d0710b0c6ba121a0c28415`

This file is the current release and buyout checklist. A green CI run or READY Preview deployment is not proof of production readiness, successful customer operation, or a transferable complete product.

## 1. Latest verified evidence

| Area | Evidence | Status |
|---|---|---|
| GitHub PR #13 | Consolidated candidate; open, Draft and unmerged; contains PR #12 branch history plus subsequent hardening | HOLD |
| Website CI | Source/API/JS, desktop/mobile browser tests, 33-migration disposable PostgreSQL 17 rehearsal, customer Docker smoke and SPDX SBOM archive | PASS |
| PostgreSQL security regression | Current required regression suite | PASS |
| Container SBOM | SPDX 2.3 generated from the built customer image and archived as a workflow artifact; 165 packages | PASS — legal licence review OPEN |
| Preview auth environment | Vercel Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` maps only the active PR #13 callback host; Production callback mapping is staged for `nova-agent-studio-six.vercel.app` | CONFIGURED |
| Supabase Auth redirect allow-list | Development and Production Auth must both allow-list their exact `/ops-pilot.html` callbacks | BLOCKED |
| Customer email delivery | Custom SMTP/Auth Hook and real mailbox click-through not accepted | BLOCKED |
| Preview live routes | Earlier route QA passed; latest exact-head Preview is SSO-protected and unauthenticated inspection returns `login_required`; current authenticated/customer acceptance not claimed | ACCESS-RESTRICTED |
| Preview health | Database, model and encryption configuration present; live authenticated Gemini request not completed | CONFIG ONLY |
| Production | Older `main` deployment; live health reports `setup_required` | NO-GO |
| Database controls | Both projects: 11/11 OpsPilot tables have RLS + FORCE RLS; `anon` has no SELECT/INSERT/UPDATE/DELETE privileges | SCHEMA CHECK PASS |
| Database parity | 109 columns, 32 policies, 87 constraints, 5 triggers and 41 indexes have matching fingerprints; quota function differs only in formatting | READ-ONLY CHECK PASS |
| Supabase tenant tests | Rollback-only security and tenant-isolation suites passed in both projects; zero fixtures persisted | TEST PASS |
| Clean migration rehearsal | All 33 OpsPilot-only migrations applied in CI to disposable PostgreSQL 17; 11/11 tables have RLS + FORCE RLS; anon has no table privileges | PASS — local only; not buyer-owned Supabase |
| Development Supabase | ACTIVE_HEALTHY; Free-plan warning for leaked-password protection, a Pro+ feature not used by current passwordless OTP login | KNOWN LIMITATION |
| Production Supabase | ACTIVE_HEALTHY; no warning-or-higher findings | ADVISOR CHECK PASS |
| Model and tenant acceptance | Authenticated Gemini inference, encrypted run-history and two actual company-account tests not accepted | BLOCKED |
| Operations and legal/IP | Buyer install, physical Android, backup/restore, monitoring owner, independent security/privacy review, final license review and chain of title remain open | BLOCKED |
| Main branch protection | `main.protected=false`; repository rulesets empty; integration cannot write branch protection | BLOCKED |

The SBOM is an engineering component inventory, not a legal rights opinion. The live checks prove route readiness, not authenticated customer operation. A green CI run or READY Preview is not proof of sale readiness.

## 2. Product boundaries that must be stated honestly

- OpsPilot is currently a recommendation and record-keeping workspace. Specialist outputs require human review.
- It does not autonomously control machinery, PLC/SCADA systems, robots, alarms, or physical repairs.
- External actions such as sending email, publishing campaigns, and writing to CRM are disabled.
- Gmail/Google OAuth is explicitly excluded from this work pass at the user's instruction. Do not configure it or advertise Gmail connectivity.
- The public demo uses fictional sample data. It is not a live customer integration.
- The local-first / zero-persistent-customer-storage architecture in `docs/LOCAL_FIRST_DATA_ARCHITECTURE.md` is an architecture requirement, **not implemented**. Current customer-related records are persisted in Supabase, and server-assisted inference sends prompts to the configured model provider. Do not claim that customer content stays only on-device or never leaves the device.

## 3. Buyout target architecture

The requested commercial model is a one-time full-source buyout with the buyer operating the software in infrastructure they control. The preferred technical target is therefore a **customer-owned deployment**, not an OpsPilot-operated multi-customer SaaS:

1. Buyer owns and controls their hosting, database, model-provider account, email provider (if later in scope), domain, monitoring, and backups.
2. A clean installation provisions the application and database schema in the buyer's own accounts.
3. No developer-owned production credentials, shared tenant data, or personal cloud account is required at runtime.
4. The buyer can build, deploy, upgrade, back up, restore, and operate the system from the delivered source and documentation.
5. External providers and open-source dependencies remain subject to their own terms and licences; their accounts or licences are not transferred as owned software.

This is a target design. It has not yet been implemented or tested as a clean customer installation.

## 4. Mandatory engineering work before a buyout

### A. Architecture and packaging
- Reconcile the local-first architecture note with the customer-hosted buyout target and record one approved data-flow design.
- Inventory every runtime module, route, migration, static asset, test, workflow, and third-party dependency included in the sale.
- Remove unused/experimental code only after dependency and regression analysis.
- Create a reproducible clean-install path for a fresh customer-owned environment.
- Provide environment-variable templates containing names and descriptions only; never include secret values.
- Provide database migration, upgrade, rollback, backup, restore, and uninstall procedures.
- Prove that the application starts without any developer-owned Supabase, Vercel, or model-provider account.

### B. Security and privacy
- Complete authenticated authorization tests for every read/write route, including cross-tenant denial and role changes.
- Verify encryption-key generation, loading, rotation, backup, recovery, and encrypted-data compatibility.
- Inspect request, application, hosting, provider, analytics, and error logs for accidental prompt, token, or personal-data retention.
- Review CSP, security headers, dependency vulnerabilities, rate limits, payload limits, CSRF/same-origin checks, and secret exposure.
- Complete independent security and privacy review.
- Define retention, deletion, incident response, support ownership, and recovery objectives.

### C. Functional acceptance
- Complete real customer-capable email login using a verified sender and real mailbox; the current default Supabase sender is not accepted for public customer delivery.
- Complete authenticated Gemini inference and owner-only encrypted run-history acceptance.
- Test two separate company accounts through the real browser application, including tenant switching, invitations, roles, revocation, approvals, audit, and incident lifecycle.
- Test all three specialists with representative non-sensitive fixtures and measure failure handling, latency, and provider cost.
- Complete physical Android and desktop acceptance.
- Verify quotas, concurrency, timeouts, provider outages, malformed model responses, and database failure behavior.

### D. Operations
- Configure an external uptime monitor with a named alert owner.
- Complete a managed database backup and an isolated restore drill.
- Add operational runbooks for deploy, rollback, key rotation, incident response, data export/deletion, and disaster recovery.
- Run a load/capacity test against a customer-sized test environment.
- Enable required GitHub branch protection and required checks before any production merge.

## 5. Database and deployment cautions

- Development project: `ops-pilot-official` (`smmwxcqxgcpmoaivzafz`), Mumbai.
- Production project: `opspilot-production` (`snnwcnfhajxqtbpwrixa`), Mumbai.
- Both currently contain OpsPilot schema with RLS + FORCE RLS on all 11 OpsPilot tables; `anon` has no table-level data privileges. Production additionally contains `nova_agents` and `nova_agent_runs`, absent from Development; both have RLS enabled, FORCE RLS disabled, no `anon` table privileges and authenticated owner-scoped policies. Do not call the entire public schemas identical.
- Development has a leaked-password-protection warning. The connected integration does not expose the Auth dashboard setting needed to change it.
- A fresh read-only migration-list check on 28 December shows 33 Development rows and 35 Production rows. Both environments record the 33 shared logical migration operations under different version identifiers from each other and from the source filenames. Production additionally includes the Nova core baseline and Production RLS/FK hardening; the shared FORCE-RLS operation is recorded as `20261227105633` in Development and `20261227105644` in Production. Do not edit internal migration history or blindly push migrations. Reconcile with the controlled CLI procedure documented in `docs/OPSPILOT_MIGRATION_LEDGER_RECONCILIATION.md`.
- The current Production deployment is behind the reviewed source and reports `setup_required`. Do not promote the feature branch or accept customer data there.
- Diagnostic on 28 December: Production deployment `dpl_6dpsZqZrCwfyDc2JvqioaBFEdf3a` is commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`. Its health route expects legacy `OPENAI_API_KEY`/`OPENAI_MODEL` and a `public.nova_agent_studio_health()` RPC. The Production env inventory uses Gemini variable names, and read-only SQL confirms that RPC is absent. Current `main` HEAD `19c2bec79b97d41b15d0710b0c6ba121a0c28415` has a newer health route that uses the configured provider adapter and encryption key. This diagnosis is not permission to deploy; keep Production unchanged until Auth, migrations, authenticated acceptance and operational gates pass.
- PR #12 and PR #14 are closed as superseded; keep PR #13 Draft/unmerged and Production unchanged until all applicable gates pass.

## 6. Buyout handover package

The buyer package is complete only when all of these exist and are verified:

- Full source repository and exact release tag/commit.
- Software bill of materials and third-party licence inventory.
- Reproducible build and customer-owned installation package.
- Database schema, migrations, upgrade/rollback scripts.
- Environment template and secret-generation instructions.
- Admin/operator/user manuals.
- Security architecture, data-flow map, threat model, and privacy disclosures.
- Backup/restore and disaster-recovery runbooks.
- Automated test report plus signed customer acceptance report.
- Known-limitations and support/warranty boundary.
- Asset/IP schedule and written assignment/handover documents reviewed by a qualified adult/legal professional.

## 7. Final go/no-go rule

**Current decision: NO-GO for sale, paid delivery, or source/IP handover.**

A buyout may be presented as ready only after:
- a clean customer-owned installation succeeds from a fresh environment;
- all functional, security, tenant, privacy, operational, and recovery tests pass;
- the buyer can operate the delivered build without developer-owned accounts;
- the exact source, dependencies, licences, and excluded third-party services are documented;
- a qualified independent reviewer signs off on security/privacy findings; and
- an authorized adult/legal representative reviews and handles the commercial and IP assignment documents.

Do not advertise the current Preview as production-ready or claim the buyout package is complete.


## Historical customer-owned deployment snapshot — 27 December 2026 (superseded by the latest verification above)

- Historical PR #12 head: `e9c7393ea0a1f33bd6c51608defa53356c68c9a0`; PR #12 was subsequently closed as superseded.
- Added an initial customer-owned Node.js/Docker runtime: `server/self-host.js`, `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.example`, and `supabase/config.toml`.
- The adapter allow-lists public files, maps the five existing Vercel API rewrites, mirrors the current security headers, bounds HTTP request/header timeouts, and does not expose repository docs, tests, or environment files as static content.
- Added a runtime smoke test for static routes, security headers, configured health, anonymous auth rejection, same-origin rejection, all legacy API rewrites, private-file denial, unknown routes, and method handling.
- Added CI Docker Compose validation, a Node 26 Alpine image pinned to the digest verified by CI; exact-head rerun remains pending, and a running-container health check. On exact PR head `e9c7393`, Website checks passed on push `52140352410` and PR `52140359287`; PostgreSQL security regression passed on push `52140352364` and PR `52140359224`.
- Vercel Preview deployment `dpl_BziiqiFb3RFw3PTmPF92SCe6Rgxj` is READY from the same commit in Mumbai (`bom1`). Preview remains SSO-protected.
- Added a customer-owned deployment guide and preliminary component/licence inventory. The inventory is not a final legal SBOM; the exact release image still needs a generated SBOM and licence audit.

### What the container result does and does not prove

The CI run proves the image builds and the Node adapter starts and passes synthetic smoke tests with placeholder environment values. It does **not** prove a clean installation in a buyer-owned account, successful Supabase migrations in a new project, custom SMTP delivery, real mailbox sign-in, authenticated Gemini inference, real two-company acceptance, physical Android behavior, or operational recovery.

### Current external release gates

- Development Supabase remains `ACTIVE_HEALTHY` with one Security warning: `auth_leaked_password_protection` is disabled. Production Supabase remains `ACTIVE_HEALTHY` with no warning-or-higher issue. Both checks are complete; Development warning must be assessed and resolved or explicitly accepted by the buyer's qualified security reviewer.
- Development and Production migration ledgers differ by environment-specific baseline/hardening history. Do not blindly push migrations or edit internal history. A clean buyer project must receive a reviewed migration plan. The flat migration folder mixes a NOVA-only core baseline and Production-specific hardening that references `public.nova_agent_runs`, a table absent from Development. Do not run an unfiltered `supabase db push` on Development; split/rehearse project-specific migration profiles first.
- Customer-capable SMTP/Auth redirect configuration and real mailbox click-through are not complete.
- Authenticated Gemini inference and encrypted owner-only run-history acceptance are not complete.
- Two separate real authenticated company accounts have not completed end-to-end browser acceptance.
- Physical Android acceptance, external uptime alerts with a named owner, managed backup verification, isolated restore drill, independent security/privacy review, and verified GitHub branch protection remain outstanding.
- The current Vercel Production deployment remains older and reports `setup_required`. No merge, promotion, or Production deployment was performed.
- Google OAuth/Gmail remains excluded from this work pass.

**Decision remains NO-GO for paid production delivery or a full-source/IP buyout.** The buyer-owned container is an initial deployability improvement, not a certified production release.
