> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
> **Latest live Render + Supabase verification — 30 December 2026, 20:55 IST.**
>
> **Render:** Confirmed workspace `Shreyansh singh's workspace` (`tea-db5a35g473hc73adme80`). Service `opspilot-official` is `srv-dcpr76kipgvc73bnsg7g`, Free plan, auto-deploy enabled, tracking `feature/opspilot-device-local-workspaces`. Exact candidate `9c8a2249ad825805716c948db9c62bfbc74dac75` deployed LIVE as `dep-dcqi2gou01pc73ed7350`. Public homepage, `/api/health`, `/ops-pilot.html`, `/ops-pilot-workspace.html`, and `/ops-pilot-demo.html` returned HTTP 200. Unauthenticated `/api/auth` returned 401 `authenticated:false`; `/api/specialist-run` and `/api/gmail-messages?provider=nylas` returned 401 `authentication_required`. This verifies the unauthenticated gate only, not signed-in inference or mailbox access. Render request/app error log query returned no matching error/warn records in its returned window.
>
> **Supabase:** Both projects are `ACTIVE_HEALTHY`, Postgres 17.12, ap-south-1. Current read-only ledgers: Development 38 entries; Production 35 entries. Development has 12 OpsPilot tables including `ops_pilot_approval_signoffs`; Production has 11 OpsPilot tables and does not yet have that sign-off table (plus two NOVA tables). All listed tables have RLS enabled. The five Development-only security/approval migrations remain unapproved for Production. No Production schema or ledger was changed. Development security scan still reports one warning: leaked-password protection disabled. Production security scan reports no findings at warning severity or higher.
>
> **Configuration boundary:** Render environment-variable inventory lists `GEMINI_API_KEY`, `GEMINI_MODEL`, `NOVA_SUPABASE_ANON_KEY`, `NOVA_SUPABASE_URL`, `NYLAS_API_KEY`, `NYLAS_GRANT_ID`, `NYLAS_OWNER_EMAIL`, `OPS_PILOT_AUTH_REDIRECT_URL`, `OPS_PILOT_AUTH_REDIRECT_URLS`, and `OPS_PILOT_DATA_ENCRYPTION_KEY`. On 30 December, the app-side `OPS_PILOT_AUTH_REDIRECT_URLS` was set to the exact production host map `{"opspilot-official.onrender.com":"https://opspilot-official.onrender.com/ops-pilot.html"}` and its Render redeploy returned HTTP 200 on `/api/health`. The Supabase hosted Auth Redirect URLs allow-list has not been verified or updated. Remaining environment variable values are not exposed by Render inventory and were not read or validated. The connected Supabase tool exposes no Auth SMTP/redirect settings write operation. Do not claim OTP, SMTP, Gemini, or Nylas live integration acceptance from key-name presence or health status.
>
> **GitHub/main:** `main` remains `47aef5bf7773750173147fba52d7913074cc866a`, unprotected (`protected=false`). PR #13/#17/#20/#21 remain open, Draft, unmerged and mergeable; the latest #21 head is `9c8a2249ad825805716c948db9c62bfbc74dac75`. Do not merge or migrate Production without owner approval and remaining acceptance gates.
>
> **Decision: HOLD.** Real OTP, signed-in Gemini requests for all three agents, Nylas owner mailbox verification, Production backup/restore and migration dry-run, Android device acceptance, buyer-owned installation, monitoring ownership, independent security/privacy/legal review, branch protection, and pilot consent/payment remain open.
>
> ---
>
> **Follow-up access/security audit — 30 December 2026 (IST).**
>
> - GitHub collaborator permission lookup for the repository owner returns `admin`. The available GitHub connector exposes branch-protection and ruleset GET operations only, not the required write operation. Thus this is an integration action limitation, not proof that the owner lacks repository admin rights. `main` branch protection remains disabled.
> - Render environment-variable name inventory includes `GEMINI_API_KEY`, `GEMINI_MODEL`, `NOVA_SUPABASE_URL`, `NOVA_SUPABASE_ANON_KEY`, `NYLAS_API_KEY`, `NYLAS_GRANT_ID`, `NYLAS_OWNER_EMAIL`, `OPS_PILOT_AUTH_REDIRECT_URL`, `OPS_PILOT_AUTH_REDIRECT_URLS`, and `OPS_PILOT_DATA_ENCRYPTION_KEY`. This inventory returns names only; it does not establish that any value is nonempty, valid, or accepted by its provider. Do not claim authenticated Gemini or Nylas acceptance from key presence.
> - Supabase issue scan: Development still has the warning `auth_leaked_password_protection` (leaked-password protection disabled); Production has no security findings at warning severity or higher. The remaining unused-index notices are informational and were not changed.
> - No Supabase Auth settings, SMTP provider, OTP delivery, provider secrets, Nylas grant ownership, Production schema, or GitHub ruleset was changed during this audit.
>
> ---
>
> **Latest runtime verification — 30 December 2026 (IST), after Render PORT healthcheck correction.**
>
> **Runtime fix:** The Docker image healthcheck previously probed `127.0.0.1:3000` unconditionally, while Render starts the service with its injected `PORT=10000`. The Dockerfile now probes `process.env.PORT || 3000`. Application source and data schemas were not changed by this fix. Commit: `2faaf60eb97a5378889c6dae763edb6675b2dc0e`.
>
> **Deployment and public checks:** Render deployment `dep-dcqa4d7f3r2c73c4267g` for the fix is LIVE. A fresh public fetch returned HTTP 200 for the homepage and `/api/health`. Health reports Auth/model configuration present, device-local workspace readiness, and specialist-run configuration readiness; this does not replace an authenticated Gemini inference or signed-in agent acceptance test.
>
> **CI on exact runtime-fix commit:** GitHub push Website checks run `52693541467` — SUCCESS; push OpsPilot PostgreSQL security regression run `52693541468` — SUCCESS; PR Website checks run `52693547396` — SUCCESS. Website checks covered source validation, 38-migration disposable PostgreSQL 17 rehearsal, inline JavaScript syntax, desktop/mobile Playwright checks, customer-owned Docker build/runtime smoke, and exact-image SPDX SBOM generation/archive.
>
> **Database permission recheck:** A fresh read-only catalog query confirms Development has 12/12 OpsPilot tables and Production 11/11; every listed table has RLS and FORCE RLS enabled, and `anon` has no SELECT, INSERT, UPDATE or DELETE privilege on those tables. The Production-only missing `ops_pilot_approval_signoffs` table remains an intentional unreconciled release difference until a reviewed remote dry-run/schema diff and verified Production backup/restore are completed. No Production schema, migration ledger, or data was changed.
>
> **Release/merge state:** PR #21 remains OPEN, Draft and unmerged. PR chain remains #13 → #17 → #20 → #21; PR #17 still reports a merge conflict, preventing clean sequential promotion. GitHub `main` remains at `47aef5bf7773750173147fba52d7913074cc866a` and branch protection is disabled; the connected GitHub integration can read repository collaborator permission as admin, but its exposed GitHub actions do not include branch-protection/ruleset write operations; protection therefore remains disabled and needs a supported repository-settings action. Render is currently serving the feature branch, not `main`.
>
> **Still not accepted:** Hosted Supabase Auth redirect allow-list and Custom SMTP; real OTP delivery and Render-hosted callback; authenticated Gemini request and signed-in OpsPilot/Marketing/RevOps runs; owner-authenticated Nylas grant/mailbox check; reviewed Production migration dry-run and verified backup/restore; physical Android acceptance; buyer-owned clean install and customer signed-in E2E; branch protection; monitored alert destination/ownership; independent security/privacy/licence/IP/legal review; pilot/customer consent and payment.
>
> **Release decision: HOLD.** The public Render site and candidate CI are healthy, but this is not approval to merge, migrate Production, sell, hand over, or process live customer data.
>
> ---
>
> **Verified snapshot — 30 December 2026 (IST), exact current head `98354f496db2573efdc24b785f17c864e569b904`.**
>
> **Deployment and CI:** Render service `opspilot-official` is LIVE on deployment `dep-dcq79huc6qcc73f49iqg` from this exact head. Public homepage and `/api/health` return HTTP 200; canonical and Open Graph URLs both equal `https://opspilot-official.onrender.com/`. Website checks #1387 (run `52667953134`) and PostgreSQL security regression #562 (run `52667953136`) both completed SUCCESS on this exact head. Website CI passed source/static checks, the 38-migration disposable PostgreSQL 17 rehearsal, JavaScript checks, desktop/mobile Playwright, customer Docker smoke, and exact-image SPDX SBOM generation/archive.
>
> **Direct database security verification:** Read-only catalog SQL against the current Development and Production projects confirmed every OpsPilot public table has both RLS and FORCE RLS enabled and the `anon` role has no SELECT, INSERT, UPDATE or DELETE privilege. Development: 12/12 OpsPilot tables. Production: 11/11 OpsPilot tables. No Production schema, migration ledger, or data was changed.
>
> **Current PR stack — verified after reconciliation:** PR #13, #17, #20 and #21 are all OPEN, Draft and unmerged. GitHub reports all four as mergeable; branch comparisons show the stacked branches are ahead of their parents with zero commits behind. PR #17 conflict-resolution merge commit: `84624a057cb8f68f1e6600173d7d597e059dccdb`; PR #20 stack merge: `57c2ffe45d4a9e06b3fdbf471f7bbc66e90ebc7f`; PR #21 stack merge: `f1a78e20f5296f0ee15a6db7faa60300b5c27d6a`. The latest PR #21 head `4d2cf689544ad49edda2954547680460b85ca625` adds only a verification comment to the PostgreSQL test file. No PR was merged and `main` remains unchanged.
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
> **Candidate and deployment — current stack status:** PR #21 is OPEN, Draft and unmerged on `feature/opspilot-device-local-workspaces`; latest branch head is `4d2cf689544ad49edda2954547680460b85ca625`. The stacked chain #13 → #17 → #20 → #21 is now conflict-free and all four PRs report mergeable. The Render service remains configured to deploy this feature branch. Public homepage, `/api/health`, workspace page and demo page returned HTTP 200 after the preceding merge commit; the subsequent head change touched only a SQL test comment, not application code. `main` was not changed and no Production migration was applied.
>
> **Automated verification:** Website checks #1385 (run `52667631205`) and OpsPilot PostgreSQL security regression #561 (run `52667631151`) both completed SUCCESS on this exact commit. Website CI passed static/source validation, a 38-migration disposable PostgreSQL 17 installation rehearsal, JavaScript syntax checks, desktop/mobile Playwright browser tests, customer-owned Docker build/runtime smoke, and SPDX SBOM generation/archive. The security job used the dedicated Development database and rollback-only tenant-isolation tests; it was not a Production migration or customer acceptance test.
>
> **Live health and access controls:** Render `/api/health` returns HTTP 200 and reports account/device-local workspace and model/specialist configuration readiness. This reports configuration presence only; it is not proof of a valid Gemini inference. Unauthenticated `/api/specialist-run` and `/api/gmail-messages?provider=nylas` both return HTTP 401 `authentication_required`, confirming the login gate only. External actions remain disabled and human review is required.
>
> **Supabase schema and security:** Development and Production are ACTIVE_HEALTHY. Read-only migration inventories show 38 Development entries and 35 Production entries: 33 shared logical OpsPilot migrations, five Development-only approval/admin hardening migrations, and two Production-only entries (NOVA baseline and Production hardening). Current table inventory shows 12 OpsPilot tables in Development and 11 in Production; all observed public tables have RLS enabled. Production also has two NOVA tables. No Production migration or ledger repair was made. Development's Security Advisor still reports the leaked-password-protection warning; Production's warning-level security scan returned no findings.
>
> **Email/Auth evidence:** The Render service has the auth redirect environment-variable key, but its secret/configuration value was not read. Supabase Auth logs contain five `mail.send` events for magic-link emails in the last-day window and one successful `/verify`/login event; those records show a `localhost:3000` referer, so they do not establish a successful Render-hosted callback or customer OTP acceptance. Three later OTP requests returned HTTP 429 `over_email_send_rate_limit`. A Gmail connector search found no matching Supabase messages, so inbox receipt is not confirmed. Custom SMTP is not configured, the exact Supabase Auth Redirect URLs allow-list is not independently verified, and repeated OTP sends should remain stopped until the mail configuration is corrected.
>
> **Provider acceptance:** Render contains the required Gemini and Nylas environment-variable names, but values remain masked. Health reports a model configuration, but no authenticated Gemini request or signed-in OpsPilot, Marketing Agent, or RevOps run has been accepted. No owner-authenticated Nylas grant validation or mailbox read has been accepted. No customer email was sent in this work pass.
>
> **Remaining owner/customer gates:** Supabase Auth callback allow-list confirmation; custom SMTP setup and Render-hosted inbox/link click-through; authenticated Gemini and all three specialist acceptance runs; owner-authenticated Nylas mailbox test; reviewed remote migration dry-run/schema diff and verified Production backup/restore before any separately approved migration; physical Android acceptance; buyer-owned clean install and signed-in customer E2E; main branch protection through an authorised repository-admin path; monitored alert destination/ownership; independent security/privacy, image vulnerability, licence/notice, IP/legal review; pilot consent and payment.
>
> **Decision: RELEASE HOLD.** Do not merge PR #21 to `main`, apply Production migrations, sell, hand over, or use with live customer data until the remaining gates are completed and evidenced.
>
> ---
>
> **Current verified snapshot — 30 December 2026 (IST).**
>
> **Historical release-candidate snapshot (superseded):** Earlier status records below captured the stack before PR #17/#20/#21 branch reconciliation. The current authoritative branch state is recorded in the latest PR-stack note above: all four PRs are open/Draft/unmerged and mergeable. Historical CI runs remain evidence for their own exact commits only; they are not a substitute for testing the latest merged head. `main` remains unchanged.
>
> **Sign-in and callback:** Render has `OPS_PILOT_AUTH_REDIRECT_URL=https://opspilot-official.onrender.com/ops-pilot.html`. The Supabase Auth Redirect URLs allow-list still needs dashboard confirmation. A real sign-in attempt returned `Email provider is rate-limiting requests`; a retry returned the same rate-limit response, and no fresh `mail.send` event was observed for that retry. Inbox delivery, link click-through and an authenticated session are NOT verified. Custom SMTP remains unconfigured; stop repeated resend attempts until SMTP is configured and tested.
>
> **Application and data boundary:** The current branch uses the encrypted browser/device vault for workspaces, incidents, approvals, sign-offs and local audit notes. Legacy cloud workspace, invitation, approval and incident APIs are deliberately fail-closed with HTTP 410 (`device_local_storage_required`); Google OAuth/Gmail cloud-token routes are also blocked. Specialist inference still sends the user-approved prompt/context to the configured external model provider; quota and sign-in metadata remain server-side. External actions remain disabled and human review is required. Local audit/sign-off records are encrypted device records, not server-attested or legally tamper-proof.
>
> **Supabase schema:** Development and Production are ACTIVE_HEALTHY. Read-only inventory: Development has 12 OpsPilot tables; Production has 11. The one missing Production table is `ops_pilot_approval_signoffs`; it exists in Development with RLS and FORCE RLS, a tenant-member SELECT policy and no authenticated write grant. Because the current deployed architecture disables the legacy cloud approval API and stores sign-offs locally, this mismatch is recorded as **legacy-schema drift, not a current device-local runtime dependency**. Do not add it to Production solely to force table parity. Any future reactivation of cloud persistence requires a separately reviewed migration profile, complete remote schema diff, verified backup/restore and disposable rehearsal. No Production migration was applied.
>
> **Provider acceptance:** Render environment-variable names for Gemini and Nylas are present, but values remain masked and unvalidated. Health/configuration flags do not prove a real model request. No authenticated Gemini request or live OpsPilot, Marketing Agent or RevOps AI Studio inference run is accepted. No owner-authenticated Nylas mailbox read is accepted. The unauthenticated specialist and mailbox endpoints only prove the authentication gate.
>
> **Security, operations and customer acceptance:** Exact-head CI passed its automated source, browser, disposable PostgreSQL, backup/restore, Docker and SBOM checks; these are not physical Android or buyer-owned acceptance. Render's recent log queries returned no matching application/request errors, but HTTP request/latency metrics and alert delivery/ownership are not verified. GitHub branch-protection read returned 403 to the connected integration and the repository rulesets list is empty; no branch protection was changed. Physical Android recovery, buyer-owned fresh install, signed-in customer E2E/tenant isolation, independent security/privacy review, exact-image vulnerability review, licence/notice and IP/legal clearance, and pilot consent/payment remain open.
>
> **Remaining release gates:** Configure Custom SMTP and verify inbox delivery + link click-through; confirm the exact Supabase callback allow-list; perform authenticated live Gemini and each specialist acceptance run; verify the Nylas owner mailbox; complete customer Android and buyer-owned installation/E2E acceptance; arrange monitored alert destination and owner; complete independent security/privacy and legal/licence/IP review; enable and verify main branch protection through an authorised repository-admin path; obtain pilot consent/payment.
>
> **Decision: RELEASE HOLD.** Do not merge PR #21 to `main`, perform Production migrations, sell, hand over, or use live customer data until all applicable gates are completed and evidenced.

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


## Live Auth magic-link smoke test — 30 December 2026, 22:09 IST

- One live POST to the Render-hosted `/api/auth` endpoint using the configured host-specific callback map returned HTTP 202 with `sent: true`.
- The Development Supabase project (`smmwxcqxgcpmoaivzafz`) recorded an Auth `mail.send` event with `mail_type=magic_link` at `2026-12-30T16:39:44Z`; the associated `POST /otp` request completed with HTTP 200 at `2026-12-30T16:39:45Z`. The event carried no logged error or error code. This identifies the Supabase project currently used by the Render candidate and proves Auth accepted the dispatch request.
- The recorded sender was `noreply@mail.app.supabase.io`, so this run used Supabase's default sender; a custom SMTP configuration is not verified or in use for this test. Previous Development Auth logs include an email rate-limit response (HTTP 429) on 29 December.
- **Not proven:** inbox delivery, successful link click-through, application session creation in the user's browser, or custom SMTP acceptance. The Gmail connector did not return mailbox data in this run; do not claim end-to-end login acceptance until the owner confirms receipt and completes the callback flow.
- No authentication secret, token, or recipient address is recorded in this note. No Production Auth settings, database schemas, or customer data were changed.

**Gate status:** Auth dispatch = PASS; inbox delivery and click-through = OPEN; custom SMTP = OPEN.


## Auth verification follow-up — 30 December 2026, 22:10 IST

- A second read-only log check found a Supabase Auth event for the same test account: `GET /verify`, action `login`, HTTP 303 at `2026-12-30T16:40:17Z`, following the accepted magic-link request at `16:39:45Z`.
- This records a Supabase verification/login redirect, which is stronger evidence than mail dispatch alone. It does **not** independently prove that the browser completed the Render callback, that `verify_magic_link_session` set the HttpOnly application cookie, or that the authenticated workspace loaded. The available Render request logs did not expose a verifiable authenticated session event.
- Treat the Auth provider verification redirect as observed; keep application-session acceptance and signed-in specialist runs OPEN until verified in the owner browser or with an authenticated E2E session. Do not infer success from the 303 alone.


## Current blocker re-audit — 30 December 2026

### Supabase database and Auth

- Organization plan: Free. Development migration ledger = 38 entries; Production = 35 entries. Development has 12 OpsPilot tables, Production has 11. Fresh read-only catalog checks confirm RLS and FORCE RLS on every listed OpsPilot table in both projects; the `anon` role has no SELECT, INSERT, UPDATE, or DELETE privilege on any of them.
- The Development-only approval/admin migration group remains unapplied in Production. In particular, Production does not yet have `ops_pilot_approval_signoffs`. No production DDL, migration history, or customer data was changed during this audit.
- **Backup gate:** the connected Supabase organization is on the Free plan. Free projects do not receive downloadable automated daily backups; Supabase recommends regularly exporting with `supabase db dump` and retaining off-site backups. The connected project tool does not expose database passwords or a CLI export/restore action, so no authenticated logical dump or restore drill was performed. Do not describe the disposable PostgreSQL CI rehearsal as a remote backup/restore test. Daily dashboard backups require Pro/Team/Enterprise; Pro retains seven days. No plan upgrade or billing action was made.
- **SMTP gate:** Custom SMTP is supported on the Free plan, but must be configured in the Auth dashboard using a separately provisioned mail provider's SMTP host, port, username, password, and sender identity. This project's observed `mail.send` sender remains `noreply@mail.app.supabase.io`; the built-in sender is currently limited to 2 messages/hour across all plans and is not a production mail service. Prior rate-limit HTTP 429 entries are present. No SMTP credentials were available to this connector and none were written or exposed.
- **Leaked-password warning:** Development has one Security Advisor warning (`auth_leaked_password_protection`). Supabase documentation says this control is available on Pro and above. The organization is Free; the warning cannot be cleared on this plan without an upgrade. No upgrade was made. Production Security Advisor has no warning-or-higher security findings. Health advisors are empty for both projects; unused-index notices are INFO only and were not acted on.

### Auth callback evidence

- The Render-hosted magic-link request was accepted and the Development project recorded a `mail.send` event. A later Auth audit event recorded `GET /verify`, action `login`, HTTP 303, with a mobile Android Chrome user agent. The Auth log's reported referer was `http://localhost:3000`; the event does not reveal the effective email redirect target.
- This proves that Supabase Auth processed a verification/login redirect, **not** that the Render callback completed, the app's HttpOnly session cookie was set, or the authenticated workspace loaded. Keep full app-session acceptance OPEN until `GET /api/auth` returns authenticated in the same browser after the callback. Do not infer success from the Auth 303.

### GitHub, Render, provider and acceptance gates

- GitHub owner permission check returns `admin`. However `main` is still at `47aef5bf7773750173147fba52d7913074cc866a`, `protected=false`, and repository rulesets are empty. The connected GitHub integration exposes branch-protection/ruleset reads but no write action. No branch protection was enabled.
- Render service `opspilot-official` remains LIVE on the feature branch. Its configured HTTP health-check path is `/api/health`; deploy-failure notifications remain at Render's default setting. Firecrawl monitor inventory is empty. There is no separately configured external uptime monitor with a confirmed alert recipient/webhook owner.
- Render environment inventory returns variable names only. Presence of `GEMINI_API_KEY`, `NYLAS_API_KEY`, and `NYLAS_GRANT_ID` names is not proof that values are non-empty, valid, or accepted by their providers. The public specialist and Nylas routes still correctly return 401 without a session. No authenticated Gemini run for all three agents or owner-matched Nylas mailbox read was performed in this audit.
- CI's desktop/mobile browser coverage is green, but it is not a physical Android-device acceptance test. No clean install into a buyer-owned Supabase/Render account or two-company tenant E2E acceptance was performed.
- Independent security/privacy review, license/notice legal clearance, contributor IP/brand/domain clearance, named incident/alert ownership, pilot customer consent, and payment acceptance remain external gates. Commercial/payment and legal actions require the appropriately authorized adult/company representative; no customer was contacted or charged.

**Release decision remains HOLD / NO-GO.** No PR was merged, no Production migration was applied, no plan was upgraded, no customer email was sent, and no payment or legal transfer was performed.


## OpsPilot health monitor — 30 December 2026

- Created active monitor `01a2c7e4-6ffb-7305-ad5b-2bd062a79f09` for `https://opspilot-official.onrender.com/api/health`.
- Schedule: every 6 hours, `Asia/Kolkata`; estimated usage 240 Firecrawl credits/month. The first manual baseline check `01a2c7e4-d853-770b-81ef-8a538f99bcc2` completed successfully: HTTP 200, JSON content type, no page error; one baseline page recorded. Actual first-check usage was 1 credit.
- Email notifications are configured for the project test mailbox with error alerts and diffs, but the recipient subscription is **pending email confirmation**. The first check produced an in-app notification; no alert email was sent because confirmation is pending. No webhook is configured.
- This is a supplemental page/change monitor, not a contractual uptime SLA or an independently validated incident-response service. Render's own service health check remains configured at `/api/health`; a named human incident-response owner and confirmed email opt-in remain OPEN.


## Owner-session and provider-route follow-up — 30 December 2026

### Supabase magic-link callback

- Source inspection confirms `api/auth.js` reads `OPS_PILOT_AUTH_REDIRECT_URLS` and selects a callback only by exact `Host` match. It requires HTTPS, same hostname, no port/query/fragment, and the exact `/ops-pilot.html` path. The selected callback is passed explicitly to Supabase as `otp?redirect_to=<callback>`. This is an intentional security boundary; do not derive redirects from the request Origin.
- Supabase Auth logs for the latest owner test recorded a `GET /verify` login event from an Android Chrome user agent with `referer=http://localhost:3000`. The log's referer is not necessarily the final redirect target; it does not prove or disprove that the allowed `redirect_to` reached Render. The actual hosted URL Configuration allow-list has not yet been inspected because the Supabase dashboard requires interactive owner login.
- A browser takeover session was opened at the Development project's Auth URL Configuration page and is paused at Supabase login. No credentials were entered and no settings were changed. After owner authentication, verify Site URL and the exact callback `https://opspilot-official.onrender.com/ops-pilot.html` in Additional Redirect URLs before sending another magic link.

### GitHub branch protection access

- GitHub collaborator permission for repository owner `s85960833-byte` is `admin`, but the repository's `main` branch remains unprotected and rulesets list is empty. The connected GitHub API tool supports GET-only settings reads and has no write endpoint for branch protection.
- A browser takeover session was opened at `https://github.com/s85960833-byte/Nova-AI/settings/branches` and is paused at GitHub login. No repository settings were changed. Once the administrator authenticates in that browser, configure a protection rule for `main` with PR-only changes, required successful Website checks and PostgreSQL security regression checks, and block force pushes/deletion. Review the practical review-count requirement before enabling it so the solo-maintainer workflow is not accidentally locked out.

### Provider-route audit

- Render's variable-name inventory contains `GEMINI_API_KEY`, `GEMINI_MODEL`, `NYLAS_API_KEY`, `NYLAS_GRANT_ID`, and `NYLAS_OWNER_EMAIL`. Values are intentionally not exposed by the integration; key-name presence is not proof of value validity.
- Source inspection confirms Gemini calls use the Gemini Developer API OpenAI-compatible endpoint; specialist runs require a valid authenticated app session, a configured model provider, and quota acceptance. The live route correctly rejects unauthenticated requests with HTTP 401. No real Gemini response was obtained in this pass because no authenticated app session or safe API-key visibility exists through the available tools.
- Source inspection confirms Nylas reads first fetch the grant, require `grant_status=valid`, compare the grant owner email to `NYLAS_OWNER_EMAIL`, and then allow a read-only recent-message list. Sending is separately gated by `NYLAS_SEND_ENABLED=true` and explicit confirmation. The live Nylas route correctly rejects unauthenticated requests with HTTP 401. No authenticated owner-matched mailbox read was obtained in this pass.
- No provider secret values, access tokens, message contents, or recipient data were copied into this release note.

### Remaining external actions

- Development and Production Supabase projects are on a Free organization plan. The manual backup/export and restore rehearsal must be completed from an authenticated owner-controlled CLI environment, then stored off-site. Do not call the disposable PostgreSQL CI migration rehearsal a Supabase backup/restore test. Production schema remains unchanged.
- Custom SMTP requires an adult/company administrator to provision a transactional mail account, verify a sender domain, and enter the SMTP host, port, username, password, and sender address directly into the Supabase Dashboard. No SMTP credential or sending domain is available in this integration.
- The six-hour Firecrawl health monitor is active with a successful baseline, but its email recipient confirmation remains pending; estimated monitoring usage is 240 credits/month. It is a supplemental monitor, not an incident-response SLA.
- Physical Android acceptance, clean buyer-owned installation, independent security/privacy and legal/IP review, alert ownership, pilot customer consent, and payment approval remain open. Any commercial or legal commitment requires the appropriately authorized adult/company representative.

**Decision remains HOLD / NO-GO.** No Production migration, PR merge, plan upgrade, SMTP credential, provider secret, customer message, or payment action was made.


## Functional scope audit — 30 December 2026

- All three specialist contracts and runtime prompt builders are present: OpsPilot, Marketing Agent, and RevOps AI Studio. The `specialist-run` API sends the supplied task/context to the configured model provider; it does not itself fetch asset telemetry, maintenance systems, advertising platforms, or CRM records.
- OpsPilot runtime says it may interpret customer-authorized inventories, telemetry, logs, runbooks and history only when supplied through verified connectors or explicitly supplied by the user. No live industrial telemetry connector, machine-control adapter, or automatic incident watcher is present in this release. Action evaluator returns `recommend_only`; machine-control and all write actions remain unimplemented.
- Marketing Agent accepts supplied brand/objective/performance context and generates campaign briefs, content calendars, creative drafts and measurement plans. It has no live ad-platform connection or publish/send/budget-change capability in this release.
- RevOps AI Studio accepts supplied CRM/sales context and generates lead, pipeline, forecast and follow-up analysis. It has no live CRM connector or write/update/send capabilities in this release.
- All three contracts declare `externalActionsEnabled: false`. The specialist API returns `externalActionsPerformed: false` and `humanReviewRequired: true`. The model-provider, Nylas and specialist-route CI tests use synthetic credentials and mocked fetch responses; they validate adapters/guardrails, not a real Gemini or owner mailbox session.
- A dedicated CI guard test verifies that in deployed runtimes company workspace, invitations, approvals, incidents and Google OAuth/Gmail cloud records return HTTP 410 `device_local_storage_required`. This is intentional; cloud record writes are blocked. Business content and run history remain on the user's encrypted browser/device vault rather than a shared company server workspace.

**Product classification:** current release is a device-local, AI-assisted analysis/drafting preview. It is not yet a shared multi-user B2B enterprise platform with connected factory telemetry, CRM/marketing connectors, automatic monitoring, or external task execution. Do not describe those integrations/actions as implemented or paid-delivery-ready. Replacing device-local storage with shared company cloud workspaces is a material privacy/data-residency architecture change and must be approved by the authorized product owner before enabling.


## Supabase migration drift audit — 30 December 2026

- Live account inventory reconfirmed both Supabase projects as `ACTIVE_HEALTHY` on the Free organization plan. Read-only migration-ledger comparison, normalizing the 14-digit version prefix embedded in Production migration names, returned Development 38 and Production 35.
- The 33 logical migration names common to both projects matched. Development-only migrations are: `ops_pilot_owner_manager_dual_approval`, `ops_pilot_active_tenant_approval_insert_guard`, `ops_pilot_active_tenant_admin_rpcs`, `opspilot_private_admin_rpc_boundary`, and `ops_pilot_approval_signoffs_approver_index`.
- Production-only logical migrations are: `nova_agent_studio_core` and `ops_pilot_production_rls_and_fk_index_hardening`. These are not to be treated as equivalent to any of the five Development-only migrations. Schema reconciliation is required before any deployment decision.
- Read-only PostgreSQL catalog inspection confirms all 12 Development OpsPilot tables have both RLS and FORCE RLS enabled. All 11 Production OpsPilot tables also have both RLS and FORCE RLS enabled. Production does not contain `ops_pilot_approval_signoffs`; Development does. This is the concrete table/schema gap corresponding to the Development-side dual-approval feature.
- This is not an approval to replay the five missing migrations. No Production DDL, DML, migration, backup restore, or data mutation was run. Before any Production migration: produce a migration-by-migration SQL diff, validate dependencies/permissions and data preconditions, obtain a verified off-site backup, rehearse restore plus migrations on a disposable database representing the Production baseline, and obtain explicit release-owner approval.
- The repository's disposable PostgreSQL 17 CI migration rehearsal starts from the repository migration files; it does not reproduce the live Production migration ledger or its data. It is not evidence that the current Production drift is safe to repair automatically.

**Decision:** Production migration remains BLOCKED. Production data/schema state was left unchanged.


## Production-ledger rehearsal and latest SBOM — 30 December 2026

### Disposable Production-ledger upgrade rehearsal

- A separate CI test, `tests/opspilot-production-ledger-upgrade-smoke.sh`, was added and is now part of the Website workflow. It creates an isolated PostgreSQL 17 container, stages the 35-migration Production ledger profile, applies the five Development-only migration files in sequence, then checks the resulting 12-table OpsPilot schema, RLS + FORCE RLS, anon privilege isolation, the private SECURITY DEFINER / public SECURITY INVOKER RPC boundary, direct approval-update denial, and the approval-signoff index.
- Latest candidate commit: `8cb96c40992805eac5f1f0546dfee3cea504bfe8`. Website checks run `52804088814` = SUCCESS; PostgreSQL security regression run `52804088751` = SUCCESS. The Website run completed both the existing 38-migration clean OpsPilot rehearsal and the new 35 + 5 Production-ledger gap rehearsal, as well as desktop/mobile browser tests, Docker build/runtime smoke, and SPDX generation/archive.
- Render deployment `dep-dcqk2c6uhi3s73ar64k0` = LIVE on the same commit, finished `2026-12-30T17:37:19.413947Z`.
- This is a schema-level test against an empty synthetic PostgreSQL database. It is NOT a backup/restore test, does not prove safety against current Production data, and does not authorize applying migrations to Production. Production remains unchanged.

### Exact SBOM artifact for this candidate

- GitHub artifact ID: `18263237596`; name: `opspilot-image-sbom-8cb96c40992805eac5f1f0546dfee3cea504bfe8`; ZIP size 13,455 bytes; expiry `2027-01-29T17:38:16Z`.
- Archive SHA-256: `fe8b1bef2863177f8ad89c1a03ac158136c70fc57873eee183cca9cb280469d6`.
- SPDX file `opspilot-image-sbom.spdx.json`: SPDX-2.3, 101,749 bytes; SHA-256 `a6676e7754f47e4dc9c8b53956b8b81ab06e0f3a08cba5cff38fed7d2e8a4dd8`.
- Inventory: 21 package records, 83 file records, 151 relationships. Declared license expressions include GPL-2.0-only (8), GPL-2.0-or-later AND LGPL-2.1-or-later (3), MPL-2.0 AND MIT (1), and one MIT/BSD-2-Clause/GPL-2.0-or-later compound expression. All 21 package records still have `licenseConcluded=NOASSERTION`. The artifact is a technical inventory only; independent vulnerability, legal, notice/source-obligation and IP ownership review remains open.

**Current decision remains RELEASE HOLD.** No Production migration, PR merge, paid-plan upgrade, provider secret change, customer communication or payment was made.
