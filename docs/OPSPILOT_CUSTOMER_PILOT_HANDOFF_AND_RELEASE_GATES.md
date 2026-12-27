# OpsPilot Customer Pilot Handoff and Release Gates

**Status:** NOT READY FOR PAID CUSTOMER DELIVERY  
**Verification snapshot:** 27 December 2026  
**Latest verified application/test commit:** `4ab97744f160948bbfeea32e64e388a63d36ea1b` (contains the reviewed feature code and latest documentation correction; no runtime-code changes after `32a4589a0f73b8fdc01e843f6dbe768ef1d09337`)
**Latest verified PR #12 head:** `4ab97744f160948bbfeea32e64e388a63d36ea1b`  
**Current PR #12 branch:** `feature/opspilot-gemini-api` (open; unmerged)
**Pull request:** [#12 — OpsPilot Gemini API integration](https://github.com/s85960833-byte/Nova-AI/pull/12)

This document is the handoff checklist for a future controlled pilot. It must not be treated as evidence that the product is production-ready.

## 1. Verified work

| Area | Current evidence | Result |
|---|---|---|
| Main integration | PR #10 merged in commit `19c2bec79b97d41b15d0710b0c6ba121a0c28415`; premium interface PR #11 also merged | MERGED |
| Current integration PR | PR #12 on `feature/opspilot-gemini-api`, ahead of `main` with 0 behind commits | OPEN, NOT MERGED |
| Website CI | Latest PR/push runs `52115852860` / `52115845765` passed; includes desktop/mobile Playwright and Preview-only Analytics regression | PASS |
| PostgreSQL security regression | Latest PR/push runs `52115852851` / `52115845868` passed | PASS |
| PR review | All three existing review threads are marked resolved; tenant-scoping and Preview-only Analytics fixes have regression coverage | RESOLVED; independent security review still pending |
| Latest verified Preview deployment | `dpl_DU842wRvW1hkiA7KCuHbYwbtVoQc`, commit `4ab97744f160948bbfeea32e64e388a63d36ea1b`, branch alias https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app | READY; Mumbai `bom1` |
| Latest Production-target deployment | `dpl_6dpsZqZrCwfyDc2JvqioaBFEdf3a`, commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11` | READY, BUT BEHIND CURRENT MAIN |
| Development Supabase | `ops-pilot-official`, Mumbai, `ACTIVE_HEALTHY`, 33 migrations; one Security warning: leaked-password protection disabled | VERIFIED WITH WARNING |
| Production Supabase | `opspilot-production`, Mumbai, `ACTIVE_HEALTHY`, 34 migrations; no warning-or-higher findings | VERIFIED |
| Production Vercel environment metadata | Supabase URL/publishable-key, encryption-key, and Gemini-key entries exist | ENTRIES PRESENT; SECRET VALUES NOT INSPECTED |
| Google OAuth environment | Preview `GOOGLE_OAUTH_REDIRECT_URI` is configured to the stable branch callback URL; `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` remain absent | NOT CONFIGURED; CLIENT CREDENTIALS REQUIRED |

Latest Preview branch URL (stable alias; still SSO-protected):
`https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app`

The latest Preview deployment `dpl_DU842wRvW1hkiA7KCuHbYwbtVoQc` is READY from commit `4ab97744f160948bbfeea32e64e388a63d36ea1b` in Mumbai region `bom1`. The stable branch alias is https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app. `/api/health` returns `configured`; homepage, builder, demo and workspace return HTTP 200; anonymous `/api/auth` returns HTTP 401; `/api/gmail-messages` returns HTTP 503 `gmail_not_configured`. The workspace renders only an email field and no password input. The public Analytics loader is present only on the public Preview landing, builder and demo pages, and absent from the private workspace. No real email delivery, authenticated customer journey or live Gemini inference has been performed.

## Latest branch verification delta — 27 December 2026

- The active workspace controls fix now adds `tenant_id` to approval and audit reads and reloads the active control view when the selected company workspace changes. Code commit: `1e2e3efb546e9b73cc809ce519758a4747af8a41`.
- Browser regression coverage now exercises two separate company workspaces and asserts that both approval and audit calls carry the selected tenant ID. Test commit / current branch head: `660218096f42e08b834db65fc43d6f2c4fca9e6f`.
- Current-head CI is green on both push and PR events: Website checks `52106228916` / `52106234245` and PostgreSQL security regression `52106228950` / `52106234271`. Desktop/mobile Playwright browser checks completed successfully.
- The current Codex review request has not returned a completed review of the `6602180` app/test commit. Earlier comments refer to older commits; do not treat them as a review of the fixed code.
- Production remains on the older `main` deployment (`fb70b081`); its live `/api/health` response still reports `setup_required` with database auth, schema, and model readiness false. No Production deployment or promotion was performed.
- Preview deployment `dpl_8cE57uJXBGZ3uQX9z4rYxjoUc3sh` now contains commit `bc5980a`, which includes the tenant-scope fix and its browser regression coverage. The subsequent `04b7f879` commit updates only the operator manual. Do not claim authenticated customer acceptance from anonymous route checks.

## 2. Database security observations

### Development project

- The dedicated `ops-pilot-official` project has 33 recorded migrations and 11 OpsPilot public tables.
- All 11 tables have both RLS and FORCE RLS enabled. The Google connection table was hardened with the `ops_pilot_google_connections_force_rls` migration and verified afterward. Development records version `20261227105633`.
- The `anon` role has no table grants on the OpsPilot tables.
- An earlier advisor snapshot returned no findings; the latest 27 Dec 2026 issue check reports one Development Security warning (`auth_leaked_password_protection`, Leaked Password Protection disabled). Production has no warning-or-higher finding.
- The development OpsPilot tables contained zero operational rows at the verification snapshot.
- Supabase checks report one current Development Security warning (`auth_leaked_password_protection`); Production has no warning-or-higher finding. Informational unused-index notices remain; do not drop indexes until representative workload data and query plans justify it.

### Production project

- The separate `opspilot-production` project has 34 recorded migrations, including `20261227020000_ops_pilot_production_rls_and_fk_index_hardening` and the Google-connection FORCE RLS hardening. Development recorded the identical idempotent statement as version `20261227105633`; Production recorded it as `20261227105644`. The repository now includes both exact versioned migration files with identical `ALTER TABLE ... FORCE ROW LEVEL SECURITY` SQL. A controlled `supabase db push` on Development and Production should converge both ledgers; it has not yet been run, and no internal migration-history table was edited directly.
- All 11 OpsPilot public tables have both RLS and FORCE RLS enabled.
- The `anon` role has no table grants on the OpsPilot tables.
- Production Security and Health Advisors returned no warning/critical findings.
- On 27 Dec 2026, the read-only `tests/postgres-security-regression.sql` assertions were also executed directly against Production through the privileged SQL runner and completed without assertion failures.
- The rollback-only `tests/postgres-tenant-isolation-transactional.sql` was run against Production using two synthetic users and two synthetic tenants. Cross-tenant incident reads and updates were denied as expected; the transaction rolled back, and follow-up queries confirmed no synthetic auth users, tenants, or incidents persisted. This is database-level isolation evidence, not a real authenticated browser journey with customer accounts.
- The OpsPilot public tables contained zero operational rows at the verification snapshot.
- Supabase checks report one current Development Security warning (`auth_leaked_password_protection`); Production has no warning-or-higher finding. Informational unused-index notices are expected before representative workload data exists.
- The production project also contains `nova_agents` and `nova_agent_runs` tables from the NOVA core migration. Confirm that this co-location is intentional and that the separate NOVA Agent Studio backend is not being enabled against the OpsPilot database.

The database checks establish schema-level controls and a rollback-only synthetic Production isolation test, not real-user application acceptance. Two separate authenticated company accounts still need to exercise the application-level tenant boundary.

### Environment-variable evidence

Separate CSPRNG-generated 32-byte AES-256-GCM `OPS_PILOT_DATA_ENCRYPTION_KEY` values were saved as sensitive server-side Vercel variables for Preview and Production and rotated on 27 Dec 2026 before operational data existed. Vercel does not expose these secret values in deployment metadata, so runtime loading and authenticated encrypt/decrypt acceptance remain to be verified. `GEMINI_API_KEY` entries exist for Preview and Production, but their secret values are hidden by Vercel metadata; a live authenticated Gemini request is not verified. The dedicated Supabase URL and publishable-key entries are present for both environments.

## 3. Historical Preview route checks (older deployment `dpl_8cE57uJXBGZ3uQX9z4rYxjoUc3sh`, commit `bc5980ab`; superseded by the current snapshot above)

| Route | Observed result | Meaning |
|---|---|---|
| `/ops-pilot.html` | HTTP 200 | Workspace page is served |
| `/api/health` | HTTP 200, `configured`; account auth, model config, and encryption checks true | Preview prerequisites report ready; this is configuration evidence, not proof of a successful model inference |
| `/api/auth` without a session | HTTP 401 | Expected unauthenticated state |
| `/api/tenants` without a session | HTTP 401 | Protected route rejects anonymous access |
| `/api/specialist-run` without a session | HTTP 401 `authentication_required` | Protected route rejects anonymous access |
| `/api/ops-incidents` without a session | HTTP 401 | Protected route rejects anonymous access |
| `/api/google-oauth` and `/api/google-oauth-callback` | HTTP 503, `google_oauth_not_configured` | Callback route and rewrite work; Google Client ID/Secret are missing |
| `/api/gmail-messages` | HTTP 503, `gmail_not_configured` | Gmail connector is not enabled |

The HTTP 401 responses are expected protection behavior, not authenticated acceptance tests. Current Preview `/api/auth` returned `{ authenticated: false }`; `/api/ops-incidents`, `/api/tenants`, and `/api/approvals` returned `authentication_required` without a session. `/api/gmail-messages` returned `gmail_not_configured`. The public homepage, demo, builder, Privacy Notice, Terms, and Vercel Analytics script returned HTTP 200. The analytics script was served as JavaScript. No real user signup, session, authenticated model request, or Gmail OAuth flow was performed.

## 4. Release blockers

### Environment and credentials

- A dedicated Production Supabase project now exists and is `ACTIVE_HEALTHY`; its 34 migrations are recorded, all 11 OpsPilot tables have RLS and FORCE RLS, the `anon` role has no table grants, and earlier Security/Health Advisor snapshots returned no findings. The latest 27 Dec issue check flags Development leaked-password protection as disabled; Production has no warning-or-higher issue. This is database-structure evidence only.
- Vercel Production environment metadata contains entries for the Production Supabase URL/publishable key, `OPS_PILOT_DATA_ENCRYPTION_KEY`, and `GEMINI_API_KEY`. The sensitive values were not decrypted or inspected. Verify that each value is valid and loaded by the target deployment; verify secure key backup and recovery before customer data is used.
- Preview environment metadata contains the OpsPilot development Supabase settings, `OPS_PILOT_DATA_ENCRYPTION_KEY`, and `GEMINI_API_KEY`. Latest Preview health confirms configuration flags, but the actual Gemini key value is hidden and no authenticated model run has been performed.
- The latest Production-target Vercel deployment is still commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`, which predates current `main` commit `19c2bec79b97d41b15d0710b0c6ba121a0c28415`. Production has not been updated to the current merged source. Do not promote or deploy until the release gates pass.
- Preview `GOOGLE_OAUTH_REDIRECT_URI` is configured to `https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app/api/google-oauth-callback`. `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` remain missing. Register the exact same URI in the Google Cloud OAuth client; Preview `/api/google-oauth-callback` and `/api/gmail-messages` return `google_oauth_not_configured` and `gmail_not_configured`.
- A Gemini key environment entry exists in Preview and Production, but the secret value and a real authenticated model run have not been independently verified. A successful health/configuration response alone is not model-run acceptance.
- The Production encryption-key environment entry exists and was rotated to a CSPRNG-generated 32-byte key before operational data existed. Runtime loading, secure key backup, and restore procedure have not been verified.

### Live Production route check

- The current Production `/api/health` route returned HTTP 200 with `service: NOVA Agent Studio API`, `status: setup_required`, `readyForAuthenticatedRuns: false`, and checks `databaseAuthConfigured: false`, `schemaReady: false`, `modelConfigured: false`. This is not an OpsPilot authenticated acceptance test. The Production deployment is on an older `main` commit, so the current environment metadata has not been verified at runtime by that deployment. By contrast, the latest feature-branch Preview `/api/health` returns `configured` with all three current code checks true.

### Real-user acceptance

- Complete a real signup, mailbox confirmation, login, logout, and session-expiry test with an authorized test mailbox.
- Create two distinct authenticated test users and separate company workspaces; verify that neither user can read or modify the other's data.
- Exercise workspace selection, invitations, role changes, revocation, and membership audit with separate accounts.
- Run the specialist flow with a verified Preview model credential and confirm encrypted history can be written/read by its owner only.
- Exercise incident create, status transition, evidence requirements, P0/P1 human confirmation, approvals, audit history, and tenant isolation end-to-end.
- After OAuth configuration, verify Google consent, state/PKCE validation, owner binding, encrypted token storage, refresh-token handling, and read-only Gmail retrieval using a mailbox explicitly authorized for testing.

### Operations, assurance, and recovery

- Run the full UI on a real Android device and a desktop browser; the current CI coverage is browser-emulated desktop/mobile, not a physical-device acceptance.
- Complete an independent security assessment / penetration test and privacy review appropriate to the final data flows.
- Latest 27 Dec 2026 Supabase `get_issues`: Development has one Security warning (`auth_leaked_password_protection`, Leaked Password Protection disabled); Production has no warning-or-higher findings. All security/performance/health checks completed. Vercel Analytics is hostname-gated to the canonical feature Preview on public landing/builder/demo pages only; the workspace is untagged. Analytics is not uptime monitoring or an alert channel. No external uptime monitor, alert destination, or alert owner is verified. Vercel Hobby runtime logs retain only the latest hour.
- Verify managed backup availability and retention for the production database, create an encrypted backup, and complete a restore drill into an isolated environment. No completed restore evidence is currently available.
- Define incident response, support ownership, data retention/deletion, rate/cost limits, customer access revocation, and recovery objectives.
- Obtain customer-specific scope, consent, integration specifications, and written acceptance before any real customer data or connector is enabled.

## 5. Pilot delivery contents

The current documentation package includes:

1. [Preview Operator Manual](OPSPILOT_PREVIEW_OPERATOR_MANUAL.md)
2. This customer pilot handoff and release-gates checklist.
3. The source-linked CI, deployment, and database verification evidence identified above.

This is a **preview evaluation pack only**. Do not send it as a finished production product, promise Gmail/Outlook/CRM/OT integrations, accept production telemetry, or begin a paid deployment before every relevant release gate is evidenced and customer scope is approved.

## 6. Final go/no-go rule

**Current decision: NO-GO for paid production delivery.**

A release may move to GO only after:
- the production database, environment secrets, encryption key, and model credential are independently configured and verified;
- all real-user and multi-tenant acceptance tests pass;
- Gmail is either explicitly removed from the contracted scope or configured and accepted end-to-end;
- backup/restore, monitoring, privacy, and independent security gates are complete;
- the production build is based on the reviewed, current main branch and passes all required checks; and
- the customer has approved the pilot scope and acceptance criteria.

Do not merge this PR or promote/deploy the feature to Production merely because Preview is healthy or CI is green.

## Passwordless sign-in correction — 27 December 2026

- Root-cause evidence from Development Supabase Auth logs: the earlier OTP requests were being made from `http://localhost:3000`; Supabase recorded a magic-link send and a successful `/verify` redirect (HTTP 303) back to that local origin. That flow cannot open the hosted OpsPilot Preview. Repeated requests also hit Supabase's email-send rate limit (HTTP 429).
- The application now uses a server-side canonical redirect variable, `OPS_PILOT_AUTH_REDIRECT_URL`, for hosted Preview requests; hosted Vercel deployments fail closed if it is missing rather than falling back to localhost.
- Vercel Preview variable `OPS_PILOT_AUTH_REDIRECT_URL` is set to:
  `https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app/ops-pilot.html`
- The UI now displays a resend cooldown, maps Supabase rate-limit errors to a visible wait message, and distinguishes an unapproved redirect URL from an email-provider configuration issue.
- Browser coverage verifies the passwordless email-only form, absence of a password field, link-request confirmation, closed workspace until verification, and visible resend cooldown. API coverage verifies the canonical hosted redirect, rate-limit mapping, and redirect allow-list error mapping.

- Additional email-delivery blocker: Development Auth logs show the built-in sender `noreply@mail.app.supabase.io`, not a configured custom SMTP sender. Supabase's current documentation says the built-in sender is restricted to organization team-member addresses and 2 messages per hour; public customer email delivery requires custom SMTP or a Send Email Auth Hook. No custom SMTP credentials or verified sender-domain configuration are present in the connected project settings. The API now maps `email_address_not_authorized` to a clear `email_provider_restricted` response instead of pretending the email was sent. Do not disable email confirmation as a workaround.
- **External Auth setting still needs confirmation:** in the Development Supabase project `smmwxcqxgcpmoaivzafz`, Authentication → URL Configuration → Redirect URLs must include the exact Preview URL above. The connected Supabase database tool does not expose Auth URL Configuration writes, and no authenticated Supabase Dashboard browser session is available in this workflow. Until that allow-list entry is verified and an actual mailbox click-through opens the Preview, do not claim end-to-end sign-in acceptance.
- No Production Auth settings, Production deployment, or PR merge were changed.


## Latest current verification snapshot — 27 December 2026

- Current checked PR #12 head: `4ab97744f160948bbfeea32e64e388a63d36ea1b`; PR is OPEN, mergeable and UNMERGED. No production merge, promotion or deployment occurred.
- Website checks passed: PR run `52115852860`, push run `52115845765`. Desktop/mobile Playwright browser tests, static checks and JavaScript syntax all passed.
- PostgreSQL security regression passed: PR run `52115852851`, push run `52115845868`.
- Preview deployment `dpl_DU842wRvW1hkiA7KCuHbYwbtVoQc` is READY in Mumbai (`bom1`) from the same commit. Stable alias: https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app
- Live Preview smoke: `/api/health` HTTP 200 / configured; `/ops-pilot.html` HTTP 200, email-only with no password input; `/api/auth` HTTP 401. Anonymous `/api/tenants`, `/api/approvals`, `/api/audit-events`, `/api/ops-incidents`, and `/api/specialist-runs` each return HTTP 401 `authentication_required`. `/api/gmail-messages` and `/api/google-oauth` return HTTP 503 because Google OAuth is not configured.
- Direct read-only SQL on both Supabase databases confirms 11/11 OpsPilot tables have RLS and FORCE RLS enabled. The `anon` role has no SELECT, INSERT, UPDATE or DELETE privilege on any of these tables.
- Development Supabase is `ACTIVE_HEALTHY` but has one current Security warning: `auth_leaked_password_protection` (Leaked Password Protection disabled). Production Supabase is `ACTIVE_HEALTHY` with no warning-or-higher findings.
- Migration ledger mismatch remains: Development records Google FORCE RLS migration version `20261227105633`; Production records the identical idempotent SQL as `20261227105644`. Both exact migration files exist in source. A controlled CLI reconciliation has not been run.
- All three existing PR review threads are resolved. GitHub reports `main.protected=false`, and no repository rulesets were returned. The connected GitHub integration exposes no branch-protection write operation; detailed branch-protection read returns 403.
- Production Vercel remains on old deployment `dpl_6dpsZQZrCwfyDc2JvqioaBFEdf3a`, commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`. Its live `/api/health` is HTTP 200 but `setup_required`, with database auth, schema and model readiness false.
- Real email link delivery, Auth redirect allow-list, custom SMTP/Send Email Hook, authenticated Gemini inference, two real company-account acceptance, Google OAuth credentials, physical Android acceptance, external uptime monitoring, backup/restore drill, and independent security/privacy review remain unverified or unconfigured.

**Decision: NO-GO for paid Production delivery.** Do not merge or promote until the remaining external and operational gates are accepted.


## Current operational verification — 27 December 2026, 15:07 UTC

- Checked PR #12 head: `c98cbc7868a01a2ee7caf31a80e4dab94e1e0c61`; PR remains OPEN, mergeable, and UNMERGED. `main` is `19c2bec79b97d41b15d0710b0c6ba121a0c28415`, 0 commits behind the feature branch; GitHub reports `main.protected=false`.
- CI on the checked head passed for both push and pull-request events: Website checks push `52126035915` / PR `52126040993`; PostgreSQL security regression push `52126035954` / PR `52126040989`.
- Current Preview deployment `dpl_EJQeBWVNzAzZ3u9a6QJVgffYNofP` is READY in Mumbai from the checked head. Live health returns HTTP 200 / `configured`, with account, encrypted workspace, model, and specialist-run configuration flags true. This is configuration readiness only, not proof of a successful authenticated Gemini inference.
- Live Preview workspace returns HTTP 200, contains an email input and no password input, has a mobile breakpoint and reduced-motion styling, and is marked noindex. Anonymous auth returns HTTP 401; anonymous tenant, approvals, audit, incidents, incident events, and specialist-run endpoints all return HTTP 401 `authentication_required`.
- Preview Google OAuth and Gmail endpoints return HTTP 503 `google_oauth_not_configured` / `gmail_not_configured`. The Preview environment has the callback URL but no Google OAuth client credentials. No authenticated Gmail retrieval was accepted.
- Vercel runtime error aggregation found no runtime errors in the previous 24 hours; a 30-minute warning/error/fatal log query for the current Preview returned no entries.
- Development and Production Supabase projects are both `ACTIVE_HEALTHY`. Direct SQL parity checks show 11 OpsPilot tables, 29 policies, 41 indexes, and 26 foreign keys in each project; all 11 tables have RLS + FORCE RLS and the `anon` role has no table-level SELECT/INSERT/UPDATE/DELETE privileges. Current PostgreSQL security and rollback-only tenant-isolation SQL suites completed without assertion errors in both projects; synthetic fixture records did not persist.
- Development Supabase still has one Security warning: `auth_leaked_password_protection` is disabled. Production has no warning-or-higher issues.
- Migration ledgers are not CLI-reconciled: Development has 33 recorded migrations; Production has 35. The databases' observed OpsPilot table/policy/index/FK counts match, but the version/name histories differ. Do not edit Supabase's internal migration ledger directly.
- Production deployment `dpl_6dpsZqZrCwfyDc2JvqioaBFEdf3a` remains READY on older `main` commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`. Live Production health returns `setup_required`; `/api/auth` returns 503 and OpsPilot workspace/tenant/Gmail routes are 404. No Production deployment or merge was performed.
- A fresh Codex security review was requested against checked head `c98cbc7`; its result is pending at this snapshot.

**Release decision remains NO-GO.** Still outstanding: customer-capable custom Auth email delivery and redirect allow-list, real mailbox click-through, authenticated Gemini inference and run-history acceptance, two real company accounts and tenant acceptance, Google OAuth credentials if Gmail is in pilot scope, physical Android acceptance, backup/restore and monitoring ownership, independent security/privacy review, controlled migration-history reconciliation, and GitHub `main` branch protection. Do not merge or promote Production until each applicable gate has current evidence.


## Current verification and remaining work — 27 December 2026, 15:12 UTC

This snapshot supersedes earlier snapshots above where commit IDs or check-run IDs differ.

### Verified on current PR head

- PR #12 head: `5074882f3cd3bbb4913bf989e186b0fc7ec18815`; PR remains open and unmerged. Main is `19c2bec79b97d41b15d0710b0c6ba121a0c28415` and GitHub reports `protected=false`.
- Four current-head CI runs are green: Website push `52127782568`, Website PR `52127788591`, PostgreSQL security push `52127782627`, PostgreSQL security PR `52127788582`. Browser job logs explicitly report desktop/mobile landing, builder, workspace setup gate, template runs, exports, security smoke checks, and browser runtime PASS.
- The Preview API health endpoint returns HTTP 200 / `configured`; the account, encrypted workspace, model and specialist-run configuration checks are true. This verifies configuration flags only; no authenticated Gemini inference has been performed.
- Preview workspace, public demo, synthetic factory demo, and tenant-admin page return HTTP 200. The workspace is email-only (no password input), responsive, and has reduced-motion styling. Anonymous `/api/auth` returns 401; tenant, specialist-run, incident, approval, audit, and invitation APIs return 401 `authentication_required`. This is expected fail-closed behavior, not proof of authenticated customer acceptance.
- Preview runtime error aggregation and recent warning/error/fatal logs returned no entries in their queried windows.
- Both Supabase projects are `ACTIVE_HEALTHY`. Current OpsPilot database parity checks show 11 tables, 29 policies, 41 indexes and 26 foreign keys in each; all 11 OpsPilot tables have RLS and FORCE RLS, and `anon` has no table-level SELECT/INSERT/UPDATE/DELETE grants.
- Both current-head PostgreSQL push/PR CI runs passed, including rollback-only tenant-isolation tests against the dedicated Development database. Previously executed direct Development and Production SQL suites also completed without assertion errors and left no synthetic test fixtures.
- Supabase Security/Health advisor results: Development has one warning, `auth_leaked_password_protection` disabled; Production has no warning-or-higher findings. Informational unused-index notices (21 Development, 29 Production) are not grounds for dropping indexes before representative workloads exist.
- Vercel environment metadata contains the Preview and Production Supabase URL/publishable-key, Gemini API key, and encryption-key entries. Secret values were not decrypted or exposed. Preview health confirms its configuration; the currently active Production deployment still reports configuration missing.
- Production is still deployed from old commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`; live `/api/health` returns `setup_required`. No Production deployment or merge was performed.

### Auth and migration blockers

- Development Auth logs show the built-in sender `noreply@mail.app.supabase.io` and email-send rate-limit responses. There is no verified customer-capable custom SMTP/Send Email Hook setup or mailbox click-through. The canonical Preview redirect URL exists in Vercel, but its Supabase Auth redirect allow-list entry remains unverified.
- The Development Security warning for leaked-password protection is an Auth dashboard setting. The connected Supabase tool exposes database and migration operations but no Auth configuration write. The available browser context is not signed in to Supabase, so this setting has not been changed.
- Migration histories are intentionally not identical: Development has 33 entries; Production has 35, including the NOVA core schema and Production-only RLS/FK hardening that references `nova_agent_runs`, which is not part of the OpsPilot-only Development schema. The Google-connection FORCE-RLS statement is recorded as `20261227105633` in Development and `20261227105644` in Production. Do not run a blanket migration push or edit Supabase's internal ledger; reconcile only with a reviewed, environment-aware migration plan.
- GitHub reports `main.protected=false`. The connected GitHub integration can read branch status but does not expose a branch-protection write action; the detailed protection endpoint is not accessible to the integration.
- Physical Android-device acceptance, real customer accounts, backup/restore drill, external monitoring ownership/alerts, and independent security/privacy review have not been completed.

### Explicit scope exclusion

The user explicitly excluded Google OAuth from this completion pass. Do not configure Google OAuth client credentials, change its callback, or attempt Gmail integration in this pass. Its absence is not to be represented as a completed integration.

**Decision: NO-GO for paid Production delivery.** Do not merge or deploy Production until the Auth/email, real authenticated acceptance, monitoring/backup, independent review, and branch-protection gates have current evidence. The user must connect/sign in to the Supabase Dashboard before the Auth-only settings can be changed; a real mailbox and physical Android acceptance also require user/customer participation.


## Final verification delta — 27 December 2026, 15:16 UTC

- Documentation head is now `852545566a544fe09dd6d0b0d8722b708e444436`; PR #12 remains OPEN and UNMERGED.
- All four latest CI runs on that head passed: Website push `52128493020`, Website PR `52128499387`, PostgreSQL security push `52128493018`, PostgreSQL security PR `52128499289`.
- A fresh Preview deployment `dpl_7Gjn7HjWdCuqucPRNFXMRHr62Ps2` is READY from the documentation head in Mumbai (`bom1`). Its health is HTTP 200 / `configured`; public demo, synthetic factory demo, workspace entry, and tenant-admin page return HTTP 200; all tested account/tenant/specialist/incident/approval/audit/invitation APIs reject anonymous requests with HTTP 401.
- Vercel returned no runtime error clusters in the last 24 hours and no warning/error/fatal log entries in the queried 30-minute window for this Preview deployment.
- The Codex PR review bot returned “Didn't find any major issues” for commit `5074882f3c`. This is an automated code-review result, not an independent penetration test or privacy audit.
- Production remains unchanged on its older deployment and reports `setup_required`. No merge or Production promotion occurred.

The remaining blockers are external/account-dependent rather than tasks that can safely be completed with repository edits alone: customer-capable SMTP sender credentials and Auth settings, verified redirect allow-list and real mailbox click-through, authenticated user/customer acceptance, a real Android-device check, backup/restore and alert ownership, independent security/privacy review, and GitHub main branch protection. The user has explicitly excluded Google OAuth from this pass. Do not call the project complete or paid-production-ready while these gates remain open.
