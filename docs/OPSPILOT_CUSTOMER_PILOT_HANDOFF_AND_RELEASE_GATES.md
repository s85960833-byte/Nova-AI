# OpsPilot Customer Pilot Handoff and Release Gates

**Status:** NOT READY FOR PAID CUSTOMER DELIVERY  
**Verification snapshot:** 27 December 2026  
**Latest runtime/test commit:** `32a4589a0f73b8fdc01e843f6dbe768ef1d09337` (Preview-only Analytics guard and regression test; includes tenant-scoped controls fix)
**Current branch snapshot before this handoff refresh:** `c001ebe2ca0021ad661cec03f365aabbaab6c395`  
**Current PR #12 branch:** `feature/opspilot-gemini-api` (open; unmerged)
**Pull request:** [#12 — OpsPilot Gemini API integration](https://github.com/s85960833-byte/Nova-AI/pull/12)

This document is the handoff checklist for a future controlled pilot. It must not be treated as evidence that the product is production-ready.

## 1. Verified work

| Area | Current evidence | Result |
|---|---|---|
| Main integration | PR #10 merged in commit `19c2bec79b97d41b15d0710b0c6ba121a0c28415`; premium interface PR #11 also merged | MERGED |
| Current integration PR | PR #12 on `feature/opspilot-gemini-api`, ahead of `main` with 0 behind commits | OPEN, NOT MERGED |
| Website CI | Latest documentation head PR/push runs `52115311772` / `52115308756` passed; includes desktop/mobile Playwright and Preview-only Analytics regression | PASS |
| PostgreSQL security regression | Latest documentation head PR/push runs `52115311839` / `52115308800` passed | PASS |
| PR review | All three existing review threads are marked resolved; tenant-scoping and Preview-only Analytics fixes have regression coverage | RESOLVED; independent security review still pending |
| Latest verified Preview deployment | `dpl_GEvDFaFk6K6k761QvhDATXTfrszR`, commit `eca71de91ee8dddb28845eefff8bfe33d1c90dd8`, branch alias https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app | READY; Mumbai `bom1` |
| Latest Production-target deployment | `dpl_6dpsZqZrCwfyDc2JvqioaBFEdf3a`, commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11` | READY, BUT BEHIND CURRENT MAIN |
| Development Supabase | `ops-pilot-official`, Mumbai, `ACTIVE_HEALTHY`, 33 migrations; one Security warning: leaked-password protection disabled | VERIFIED WITH WARNING |
| Production Supabase | `opspilot-production`, Mumbai, `ACTIVE_HEALTHY`, 34 migrations; no warning-or-higher findings | VERIFIED |
| Production Vercel environment metadata | Supabase URL/publishable-key, encryption-key, and Gemini-key entries exist | ENTRIES PRESENT; SECRET VALUES NOT INSPECTED |
| Google OAuth environment | Preview `GOOGLE_OAUTH_REDIRECT_URI` is configured to the stable branch callback URL; `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` remain absent | NOT CONFIGURED; CLIENT CREDENTIALS REQUIRED |

Latest Preview branch URL (stable alias; still SSO-protected):
`https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app`

The latest Preview deployment `dpl_GEvDFaFk6K6k761QvhDATXTfrszR` is READY from commit `eca71de91ee8dddb28845eefff8bfe33d1c90dd8` in Mumbai region `bom1`. The stable branch alias is https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app. `/api/health` returns `configured`; homepage, builder, demo and workspace return HTTP 200; anonymous `/api/auth` returns HTTP 401; `/api/gmail-messages` returns HTTP 503 `gmail_not_configured`. The workspace renders only an email field and no password input. The public Analytics loader is present only on the public Preview landing, builder and demo pages, and absent from the private workspace. No real email delivery, authenticated customer journey or live Gemini inference has been performed.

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

- Current checked PR #12 head at snapshot: `eca71de91ee8dddb28845eefff8bfe33d1c90dd8`; PR is open, mergeable and unmerged. Production has not been changed.
- Website checks passed on this head: PR `52115311772`, push `52115308756`. PostgreSQL security regression passed: PR `52115311839`, push `52115308800`.
- Preview deployment `dpl_GEvDFaFk6K6k761QvhDATXTfrszR` is READY from this head, region Mumbai `bom1`.
- All three existing PR review threads are marked resolved. This is not an independent penetration/security review.
- GitHub's branch API reports `main.protected=false`; the rulesets endpoint returns an empty list, and reading branch-protection details returns 403 for the connected integration. Required branch protection is therefore not enabled/verified and cannot be changed by this read-only integration.
- Latest Supabase issues: Development has one Security warning, `auth_leaked_password_protection` (Leaked Password Protection disabled); Production has no warning-or-higher issues. Both projects are `ACTIVE_HEALTHY`. Both databases have 11 OpsPilot tables with RLS + FORCE RLS and no table privileges for role `anon`.
- Migration ledgers remain different: Development records `20261227105633`; Production records `20261227105644` for the same idempotent FORCE-RLS statement. Both exact SQL files are present in the repository. A controlled Supabase CLI migration-history sync remains outstanding; the internal ledger was not edited.
- Current Vercel Preview environment metadata includes the canonical `OPS_PILOT_AUTH_REDIRECT_URL`, Supabase Development URL/publishable key, `GEMINI_API_KEY` entry and encryption key entry. Production metadata includes Supabase Production URL/publishable key, `GEMINI_API_KEY` entry and encryption key entry. Secret values remain hidden; metadata presence is not proof that credentials work. Google OAuth client ID/secret are absent; Gmail is not configured.
- The passwordless email-only UI and Preview configuration pass route/UI checks, but no real customer email delivery or magic-link click-through has been accepted. Development Supabase still needs the Preview redirect URL allow-listed and a customer-capable custom SMTP sender or Send Email Auth Hook. Do not disable email confirmation to bypass verification.
- Other open acceptance gates: authenticated Gemini inference and encrypted run-history; two real company-account tenant isolation and authenticated incident/approval/invite/role/revocation acceptance; physical Android test; external uptime alerts; managed backup and isolated restore drill; independent security/privacy assessment; and current `main` branch protection.
- Production Vercel deployment remains the older deployment `dpl_6dpsZQZrCwfyDc2JvqioaBFEdf3a` on commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`; Production `/api/health` still reports `setup_required`. The feature PR has not been merged or promoted.

**Decision: NO-GO for paid Production delivery.** Do not merge or promote until the release gates are evidenced.
