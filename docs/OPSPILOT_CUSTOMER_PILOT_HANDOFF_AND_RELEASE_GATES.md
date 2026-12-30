> **Latest verified read-only refresh — 29 December 2026:** PR #13 remains open and Draft. The approval-security test correction is in commit `802477c4c7e1f09a8d609e4b918e39d32bf3fb9c`; the subsequent candidate snapshot `958931e2f76dce692ae52f9e5e89ad2e028fbae7` passed both GitHub Actions checks (Website run 1339 and PostgreSQL security run 549). PR #18 is open and ready for review, with its Vercel Hobby 12-function fix verified on Preview and GitHub Website CI; it has not been merged. Production still serves the older `main` deployment and must not be treated as the current candidate.
>
> **Database state:** Development has 38 migration ledger rows and 12 OpsPilot tables, including `ops_pilot_approval_signoffs`. Production has 35 migration rows, 11 OpsPilot tables plus `nova_agents` and `nova_agent_runs`, and no `ops_pilot_approval_signoffs`. The 33 common logical migration names have five Development-only and two Production-only entries. A read-only privilege check shows Development grants no direct UPDATE on approvals to `authenticated`; Production still grants column UPDATE on `status` and `decided_at`. The dual-approval enforcement is therefore not yet present in Production. No migration or permission change was made in this refresh.
>
> **CI/test correction:** Website CI run 1337 passed on the immediately preceding documentation commit. PostgreSQL security regression run 547 failed because its assertion still expected direct `status`/`decided_at` UPDATE privileges. The test has been corrected to require no direct UPDATE at table or column level, and the exact updated read-only test completed successfully against Development. GitHub Actions Website run 1339 and PostgreSQL security run 549 both completed successfully on candidate snapshot `958931e2f76dce692ae52f9e5e89ad2e028fbae7`.
>
> **Environment and customer acceptance blockers:** Vercel `GEMINI_API_KEY` is empty in Preview and Production; `OPS_PILOT_DATA_ENCRYPTION_KEY` is empty in Preview and Production; Preview `NYLAS_API_KEY` is empty. Google OAuth client credentials and customer SMTP are absent or unverified. Live authenticated Gemini, real mailbox OTP, Gmail/Nylas mailbox acceptance, buyer-owned installation, two-company tenant acceptance, physical Android/backup recovery, verified backup/restore, load and monitoring ownership, independent security/privacy review, and legal licence/IP clearance remain open. `main` branch protection is not enabled. **Decision: HOLD — not cleared for sale, paid delivery, Production use, or source/IP transfer.**

> **PR #20 device-vault update — 29 December 2026:** New specialist run history is encrypted in the browser/device vault. The passphrase-derived encryption key is client-managed; vault inactivity lock and encrypted backup/restore are included in the PR #20 test scope. Only new specialist run history is device-local in this phase.
>
> **Data boundary:** User-approved task/context is still sent to the configured external model provider for inference. Authentication and quota metadata, company workspaces, memberships/invitations, approvals/sign-offs, audit events, incidents and external integration metadata remain server-side until later work is merged and accepted. Do not describe PR #20 alone as full local-first, zero-egress, or Production-ready.
>
> **Release:** PR #20 remains a Draft, stacked on PR #17. This merge updates its branch ancestry and release evidence only; it does not promote to `main`, deploy Production, apply a Production migration, or authorize customer use.
>
# OpsPilot — Buyout Readiness and Release Gates

**Decision:** NOT READY FOR SALE OR SOURCE-CODE HANDOVER  
**Snapshot:** 29 December 2026  
**Repository:** `s85960833-byte/Nova-AI`  
**Working branch:** `feature/opspilot-buyout-hardening`  
**PR:** [#13 — OpsPilot buyout hardening](https://github.com/s85960833-byte/Nova-AI/pull/13) — OPEN, DRAFT, UNMERGED  
**Latest PR #13 code/test head:** `958931e2f76dce692ae52f9e5e89ad2e028fbae7` — Website checks run 1339 PASS; PostgreSQL security regression run 549 PASS. Subsequent commits `26fdcbc25d3d30db73cb616c22d6431f9de9ff9f`, `ae6bdc4b4acd093b624fba092863c5c0e8ad7761`, `ddeede155989c120df6e3809b409c9ab1daab698`, and `901595e54ad9f0723bc42d6359a5429ff8c601f7` update release/migration documentation only. Exact-code Preview deployment `dpl_9C9LMhCzrdMztR7Py6kQdohF13eQ` is READY for the tested application snapshot. The read-only corrected security SQL also passed against Development.  
**Main head:** `19c2bec79b97d41b15d0710b0c6ba121a0c28415`

This file is the current release and buyout checklist. A green CI run or READY Preview deployment is not proof of production readiness, successful customer operation, or a transferable complete product.

## 1. Latest verified evidence

| Area | Evidence | Status |
|---|---|---|
| GitHub PR #13 | Consolidated candidate; open, Draft and unmerged; contains PR #12 branch history plus subsequent hardening | HOLD |
| Website CI | Source/API/JS, desktop/mobile browser tests, 34-migration disposable PostgreSQL 17 rehearsal, customer Docker smoke and SPDX SBOM archive | PASS |
| PostgreSQL security regression | Prior run 547 failed on stale direct-UPDATE expectation; corrected script executed read-only against current Development successfully; latest CI run 549 passed | PASS |
| Container SBOM | SPDX 2.3 generated from the built customer image and archived as a workflow artifact; 165 packages | PASS — legal licence review OPEN |
| Preview auth environment | Vercel Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` maps only the active PR #13 callback host; Production callback mapping is staged for `nova-agent-studio-six.vercel.app` | CONFIGURED |
| Supabase Auth redirect allow-list | Development and Production Auth must both allow-list their exact `/ops-pilot.html` callbacks | BLOCKED |
| Customer email delivery | Custom SMTP/Auth Hook and real mailbox click-through not accepted | BLOCKED |
| Preview live routes | Earlier route QA passed; latest exact-head Preview is SSO-protected and unauthenticated inspection returns `login_required`; current authenticated/customer acceptance not claimed | ACCESS-RESTRICTED |
| Preview secrets | `GEMINI_API_KEY` and `OPS_PILOT_DATA_ENCRYPTION_KEY` empty; Nylas API key empty | BLOCKED |
| Production | Older `main` deployment; live health reports `setup_required` | NO-GO |
| Database controls | Latest read-only SQL: Dev 12/12 and Prod 11/11 OpsPilot tables have RLS + FORCE RLS; zero anon CRUD tables in either project. Dev approval UPDATE fully revoked; Prod retains status/decided_at column UPDATE | PARTIAL — PROD MIGRATION HOLD |
| Database parity | Latest live ledger 38 Dev / 35 Prod; 33 common logical records, 5 Dev-only, 2 Prod-only; sign-offs table present only in Dev | DRIFT — RECONCILIATION OPEN |
| Supabase tenant tests | Rollback-only security and tenant-isolation suites passed in both projects; zero fixtures persisted | TEST PASS |
| Clean migration rehearsal | All 33 OpsPilot-only migrations applied in CI to disposable PostgreSQL 17; this is separate from the 38-row Dev and 35-row Prod live ledgers | PASS — LOCAL ONLY |
| Development Supabase | ACTIVE_HEALTHY; Free-plan warning for leaked-password protection, a Pro+ feature not used by current passwordless OTP login | KNOWN LIMITATION |
| Production Supabase | ACTIVE_HEALTHY; no warning-or-higher findings | ADVISOR CHECK PASS |
| Model and tenant acceptance | Authenticated Gemini inference, encrypted run-history and two actual company-account tests not accepted | BLOCKED |
| Operations and legal/IP | Buyer install, physical Android, backup/restore, monitoring owner, independent security/privacy review, final license review and chain of title remain open | BLOCKED |
| Main branch protection | `main.protected=false`; repository rulesets empty; connected GitHub permission does not expose a successful branch-protection write | BLOCKED |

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
- Historical read-only migration-list check on 28 December showed 33 Development rows and 35 Production rows. This snapshot is superseded by the 29 December API refresh at the top of this document: Development now reports 38 rows, Production 35. The 33 common logical operations use environment-specific version identifiers. Production also contains the NOVA core baseline and Production RLS/FK hardening. Do not edit internal migration history or blindly push migrations. Reconcile with the controlled CLI procedure documented in `docs/OPSPILOT_MIGRATION_LEDGER_RECONCILIATION.md`.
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
