# OpsPilot Customer Pilot Handoff and Release Gates

**Status:** NOT READY FOR PAID CUSTOMER DELIVERY  
**Verification snapshot:** 27 December 2026  
**Latest verified application/test commit:** `660218096f42e08b834db65fc43d6f2c4fca9e6f` (tenant-scoped controls fix and two-workspace browser regression coverage)
**Latest documentation commit before this handoff refresh:** `04b7f87985ba1bfb4ea91600df7a239a0986eca3`  
**Current PR #12 branch:** `feature/opspilot-gemini-api` (open; unmerged)
**Pull request:** [#12 — OpsPilot Gemini API integration](https://github.com/s85960833-byte/Nova-AI/pull/12)

This document is the handoff checklist for a future controlled pilot. It must not be treated as evidence that the product is production-ready.

## 1. Verified work

| Area | Current evidence | Result |
|---|---|---|
| Main integration | PR #10 merged in commit `19c2bec79b97d41b15d0710b0c6ba121a0c28415`; premium interface PR #11 also merged | MERGED |
| Current integration PR | PR #12 on `feature/opspilot-gemini-api`, ahead of `main` with 0 behind commits | OPEN, NOT MERGED |
| Website CI | App/test commit PR/push runs `52106234245` / `52106228916` passed, including desktop/mobile Playwright and two-workspace controls switching. Follow-on docs commit PR/push runs `52107268709` / `52107264180` also passed | PASS |
| PostgreSQL security regression | App/test commit PR/push runs `52106234271` / `52106228950` passed; documentation runs `52107268772` / `52107264158` also passed | PASS |
| PR review | OAuth callback smoke-test finding is fixed; active-workspace approval/audit scoping finding is fixed in `1e2e3ef` and covered by a two-workspace browser test. A current Codex review was requested, but no completed review for the latest app/test commit is recorded | FIXED IN SOURCE; REVIEW PENDING |
| Latest verified Preview deployment | `dpl_8cE57uJXBGZ3uQX9z4rYxjoUc3sh`, commit `bc5980abf18c1ae9355d193760083feded82e75d`, branch alias https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app | READY; Mumbai `bom1`; includes the tenant-scoping code/test fix |
| Latest Production-target deployment | `dpl_6dpsZqZrCwfyDc2JvqioaBFEdf3a`, commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11` | READY, BUT BEHIND CURRENT MAIN |
| Development Supabase | `ops-pilot-official`, Mumbai, `ACTIVE_HEALTHY`, 33 migrations | VERIFIED |
| Production Supabase | `opspilot-production`, Mumbai, `ACTIVE_HEALTHY`, 34 migrations | VERIFIED |
| Production Vercel environment metadata | Supabase URL/publishable-key, encryption-key, and Gemini-key entries exist | ENTRIES PRESENT; SECRET VALUES NOT INSPECTED |
| Google OAuth environment | Preview `GOOGLE_OAUTH_REDIRECT_URI` is configured to the stable branch callback URL; `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` remain absent | NOT CONFIGURED; CLIENT CREDENTIALS REQUIRED |

Latest Preview branch URL (stable alias; still SSO-protected):
`https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app`

The latest Preview deployment `dpl_8cE57uJXBGZ3uQX9z4rYxjoUc3sh` is READY from commit `bc5980abf18c1ae9355d193760083feded82e75d` in Mumbai region `bom1`. It includes the tenant-scoped approval/audit fix and two-workspace browser coverage; a later `04b7f879` commit updates only the operator manual. The stable branch alias is https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app. `/api/health` returns `configured`; public pages return HTTP 200; anonymous protected APIs return HTTP 401. OAuth callback resolves but reports `google_oauth_not_configured`, and Gmail messages reports `gmail_not_configured`. No authenticated customer journey or real Gemini inference was performed.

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
- Security and Health Advisors returned no findings.
- The development OpsPilot tables contained zero operational rows at the verification snapshot.
- Supabase checks report no warning/critical findings. There are informational unused-index notices (21 in Development and 30 in Production); do not drop these until representative workload data and query plans justify it.

### Production project

- The separate `opspilot-production` project has 34 recorded migrations, including `20261227020000_ops_pilot_production_rls_and_fk_index_hardening` and the Google-connection FORCE RLS hardening. Development recorded the identical idempotent statement as version `20261227105633`; Production recorded it as `20261227105644`. The repository now includes both exact versioned migration files with identical `ALTER TABLE ... FORCE ROW LEVEL SECURITY` SQL. A controlled `supabase db push` on Development and Production should converge both ledgers; it has not yet been run, and no internal migration-history table was edited directly.
- All 11 OpsPilot public tables have both RLS and FORCE RLS enabled.
- The `anon` role has no table grants on the OpsPilot tables.
- Production Security and Health Advisors returned no warning/critical findings.
- On 27 Dec 2026, the read-only `tests/postgres-security-regression.sql` assertions were also executed directly against Production through the privileged SQL runner and completed without assertion failures.
- The rollback-only `tests/postgres-tenant-isolation-transactional.sql` was run against Production using two synthetic users and two synthetic tenants. Cross-tenant incident reads and updates were denied as expected; the transaction rolled back, and follow-up queries confirmed no synthetic auth users, tenants, or incidents persisted. This is database-level isolation evidence, not a real authenticated browser journey with customer accounts.
- The OpsPilot public tables contained zero operational rows at the verification snapshot.
- Supabase checks report no warning/critical findings. There are informational unused-index notices (21 in Development and 30 in Production); these are expected before representative workload data exists.
- The production project also contains `nova_agents` and `nova_agent_runs` tables from the NOVA core migration. Confirm that this co-location is intentional and that the separate NOVA Agent Studio backend is not being enabled against the OpsPilot database.

The database checks establish schema-level controls and a rollback-only synthetic Production isolation test, not real-user application acceptance. Two separate authenticated company accounts still need to exercise the application-level tenant boundary.

### Environment-variable evidence

Separate CSPRNG-generated 32-byte AES-256-GCM `OPS_PILOT_DATA_ENCRYPTION_KEY` values were saved as sensitive server-side Vercel variables for Preview and Production and rotated on 27 Dec 2026 before operational data existed. Vercel does not expose these secret values in deployment metadata, so runtime loading and authenticated encrypt/decrypt acceptance remain to be verified. `GEMINI_API_KEY` entries exist for Preview and Production, but their secret values are hidden by Vercel metadata; a live authenticated Gemini request is not verified. The dedicated Supabase URL and publishable-key entries are present for both environments.

## 3. Current Preview route checks (deployment `dpl_8cE57uJXBGZ3uQX9z4rYxjoUc3sh`, commit `bc5980ab`)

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

- A dedicated Production Supabase project now exists and is `ACTIVE_HEALTHY`; its 34 migrations are recorded, all 11 OpsPilot tables have RLS and FORCE RLS, the `anon` role has no table grants, and Security/Health Advisors returned no findings. This is database-structure evidence only.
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


## Latest verification update — 27 December 2026

- Current feature branch head: `32a4589a0f73b8fdc01e843f6dbe768ef1d09337`. PR #12 remains open and unmerged; Production has not been promoted.
- Website checks passed for PR run `52113808181` and push run `52113802237`. PostgreSQL security regression passed for PR run `52113808092` and push run `52113802275`.
- Preview deployment `dpl_BcQDQemC7p11EfYLur2PKS9MbRQq` is READY on the same commit in Mumbai. Branch alias: https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app
- Preview smoke checks: `/api/health` returns HTTP 200 and `configured`; `/ops-pilot.html` returns HTTP 200 with an email-only field and no password input; anonymous `/api/auth` returns HTTP 401; `/api/gmail-messages` returns HTTP 503 `gmail_not_configured` because Google OAuth is not configured. These do not prove a real email link or authenticated customer session.
- Vercel Analytics loader is now gated to the exact canonical feature-Preview hostname on `index.html`, `builder.html`, and `ops-pilot-demo.html`. The private `ops-pilot.html` workspace has no Analytics loader. Added `tests/analytics-preview-scope-smoke.cjs` to Website checks; current checks pass.
- Latest Supabase issue checks: Development has one Security warning, `auth_leaked_password_protection` (Leaked Password Protection disabled); Production has no warning-or-higher findings. Both projects are ACTIVE_HEALTHY. Read-only SQL confirmed all 11 `ops_pilot_%` tables in each project have RLS and FORCE RLS enabled and no table privileges for role `anon`.
- Remaining no-go items: Development Auth redirect allow-list and customer-capable custom email delivery, real mailbox click-through, authenticated Gemini inference/run-history acceptance, Google OAuth credentials and Gmail retrieval, physical Android acceptance, monitoring/backup/restore drill, independent security/privacy review, and controlled migration-ledger/branch-protection verification.

**Decision remains NO-GO for paid Production delivery.** Do not merge or promote until the relevant acceptance gates are evidenced.
