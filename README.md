# NOVA Agent Studio

NOVA Agent Studio is an India-first, mobile-first no-code workspace concept with a premium dark-and-champagne visual identity and English/Hindi support.

## Website and builder

- \`index.html\` — responsive bilingual product landing page.
- \`builder.html\` — browser-local workflow specification preview with six templates. This page remains a local draft tool and does not run an AI model.
- \`studio.html\` — bilingual workspace UI for account access, agent creation, model runs, and run history. It remains gated until the backend configuration is completed.
- \`vercel.json\` — baseline response security headers.

## Agent runtime foundation

The serverless API source now includes:

- \`GET /api/health\` — reports whether required backend settings are present without revealing their values.
- \`GET/POST /api/auth\` — Supabase email/password sign-up and sign-in, with a Secure, HttpOnly, SameSite cookie and refresh-token support.
- \`GET/POST/DELETE /api/agents\` — list, create, and delete agents using the signed-in user's JWT and database row-level security.
- \`POST /api/agent-run\` — runs a saved agent through a server-side OpenAI-compatible Chat Completions request; no provider key is sent to the browser.
- \`GET /api/runs\` — returns the signed-in user's recent run history.
- \`api/lib/\` — bounded input handling, same-origin checks, session validation, and fixed system policy for text-only agent runs.
- \`supabase/migrations/20261223130000_nova_agent_studio_core.sql\` — owner-scoped agent and run tables with RLS, constraints, indexes, and an update timestamp trigger.

The initial engine deliberately prepares text and analysis only. It does not send messages, make purchases, access external accounts, or modify third-party systems. Outputs require human review.

## Configuration required before activation

The runtime is not yet a live service. Before enabling it, choose a **dedicated NOVA Agent Studio Supabase project** and apply the migration above. Do not apply it to an existing Nova Business Intelligence or unrelated database.

Set these variables in the Vercel project as encrypted/sensitive values where applicable:

- \`NOVA_SUPABASE_URL\` — URL of the dedicated Supabase project.
- \`NOVA_SUPABASE_ANON_KEY\` — that project's publishable key (or legacy anon key). Never use a service-role key here.
- \`OPENAI_API_KEY\` — provider secret, server-side only.
- \`OPENAI_MODEL\` — a model enabled for the provider account.
- \`OPS_PILOT_DATA_ENCRYPTION_KEY\` — a server-only 32-byte key encoded as unpadded base64url; required for Ops Pilot specialist runs and history. Generate it in a trusted environment, store it only as a sensitive deployment variable, and keep a secure backup. Losing the key makes encrypted run history unreadable.

The account must also have email authentication configured in Supabase. Review email confirmation and password-reset settings before onboarding users. No keys are committed to the repository.

Until all required settings and the migration are in place, \`/api/health\` reports \`setup_required\`, and the Studio UI keeps sign-in and execution disabled.

## Local development and tests

The frontend pages can be served using any static HTTP server, but serverless API routes require a Vercel-compatible runtime and the environment variables above. Do not use a plain static server to infer that backend features work.

Run pure API validation tests with:

\`\`\`bash
node tests/api-smoke.cjs
\`\`\`

The GitHub Actions workflow also checks API JavaScript syntax and runs the API smoke tests, in addition to the desktop/mobile browser suite.

These automated tests do not replace end-to-end testing against the selected Supabase project and configured AI provider, an independent penetration test, a load test, or a privacy/legal review.

## Hosting

Vercel hosts the website and serverless routes. The current Vercel project uses explicit source uploads; automatic GitHub-to-Vercel deployment is not configured in this repository. A deployment must include the \`api/\`, \`studio.html\`, and \`supabase/\` files as well as the static pages.

## Release gates still required

1. Confirm and configure the dedicated Supabase project; apply and verify the migration and RLS policies.
2. Configure the AI provider account, encrypted key, and supported model; verify usage and cost limits.
3. Run live account lifecycle tests: sign-up, email confirmation, sign-in, token refresh, logout, and account isolation.
4. Run end-to-end tests for agent creation, owner-only access, run execution, history, deletion, and failure handling.
5. Complete security, accessibility, privacy, support, abuse-prevention, and operational reviews.
6. Set up monitoring, alerts, backup/recovery, and production ownership.

No production-readiness or paid-launch claim should be made until these gates have passed with recorded evidence.


## Ops Pilot Official (feature branch)

The isolated feature branch `feature/ops-pilot-official-platform` adds the first platform foundation:

- Separate versioned contracts under `agents/opspilot/`, `agents/marketing/`, and `agents/revops/`.
- Shared contract registry and fail-closed approval policy under `api/core/`.
- Dedicated smoke tests in `tests/ops-pilot-official-smoke.cjs`, included in the branch's GitHub Actions workflow.

The three isolated specialist runtimes, authenticated run/history APIs, shared approval/audit APIs, and mobile workspace are implemented on this feature branch. External actions remain disabled. Email sending, campaign publishing, and CRM writes are not connected. The Ops Pilot migrations are applied to a separate development Supabase project (`ops-pilot-official`, Mumbai region). The unrelated NOVA Agent Studio core migration has not been applied to this Ops Pilot database. No production merge or deployment is part of this change.


The shared approval/audit foundation also adds:

- `POST/GET/PATCH /api/approvals` — owner-scoped approval requests and decisions, bound to a SHA-256 hash of the proposed payload; decisions expire after one hour.
- `GET /api/audit-events` — owner-scoped audit history.
- `supabase/migrations/20261224120000_ops_pilot_shared_approvals_audit.sql` — RLS-protected approval records and append-only audit events.
- `supabase/migrations/20261224140000_ops_pilot_approval_column_permissions.sql` — limits authenticated approval updates to `status` and `decided_at`.

These routes record approval state only. They do not execute the requested email, marketing, or CRM action. The approval/audit and specialist-run migrations have been applied to the dedicated Ops Pilot development project; production remains untouched.


## Ops Pilot Official specialist implementation

The feature branch now includes three isolated prompt runtimes:

- `agents/opspilot/runtime.js` — operations triage, supplied-email summarization, follow-up detection, and reply drafts.
- `agents/marketing/runtime.js` — campaign briefs, content variants, audience hypotheses, and measurement plans.
- `agents/revops/runtime.js` — lead prioritization, pipeline risk analysis, forecast explanations, and follow-up drafts.
- `api/specialist-run.js` and `api/specialist-runs.js` — authenticated specialist execution and owner-scoped history.
- `ops-pilot.html` — shared account workspace with three distinct specialist selections, recent runs, approval list, and audit history.
- `ops-pilot-demo.html` — public-facing, mobile-first interactive walkthrough using fictional sample data only; it does not connect to inboxes, CRM systems, or send messages.

The specialist run route only accepts user-supplied context and returns drafts/analysis. It encrypts saved run inputs and outputs with AES-256-GCM using \`OPS_PILOT_DATA_ENCRYPTION_KEY\`; the API decrypts them only for the authenticated owner. The new migration bounds encrypted storage sizes. It does not connect to Gmail, Outlook, advertising platforms, or CRM systems. It cannot send email, publish campaigns, or modify deals.

Shared governance foundations:

- `api/approvals.js` — owner-scoped request and decision records; payloads are represented by SHA-256 hashes and decisions expire after one hour.
- `api/audit-events.js` — owner-scoped audit history.
- `supabase/migrations/20261224120000_ops_pilot_shared_approvals_audit.sql` — RLS-protected approval records and append-only audit events.
- `supabase/migrations/20261224130000_ops_pilot_specialist_runs.sql` — RLS-protected specialist run history.
- `supabase/migrations/20261224140000_ops_pilot_approval_column_permissions.sql` — restricts authenticated approval updates to decision fields only.

Approval proposals are stored with an AES-256-GCM encrypted payload plus a SHA-256 integrity fingerprint. The owner-facing approval API decrypts the exact proposal for review; approval creation and review fail closed when the server-only encryption key is unavailable. Existing legacy approval rows without ciphertext are shown with an unavailable payload marker.

The specialist data-encryption helper and tests are in \`api/core/data-encryption.js\` and \`tests/data-encryption-smoke.cjs\`. Migrations \`20261224160000\` and \`20261224170000\` isolate the audit trigger in a non-exposed schema, permit account deletion to cascade through audit rows, and allow bounded encrypted run envelopes. All seven Ops Pilot migrations are applied to the dedicated development database. RLS, owner isolation, restricted approval columns, private audit-trigger permissions, and security advisors have been checked. The production database remains untouched. The unified workspace is not a live production service until the dedicated Supabase project, model credentials, and encryption key are configured and live integration tests pass.

Run local source tests with:

```bash
node tests/api-smoke.cjs
node tests/ops-pilot-official-smoke.cjs
node tests/specialist-runtime-smoke.cjs
```

The feature branch GitHub Actions workflow also checks the new routes, specialist runtime files, migrations, workspace HTML, and browser suite.


### Dedicated Ops Pilot development database

- Project: `ops-pilot-official` (`smmwxcqxgcpmoaivzafz`), region `ap-south-1` (Mumbai).
- All seven Ops Pilot migrations are applied and recorded in migration history.
- Direct database checks confirm RLS is enabled on all three Ops Pilot tables; `anon` has no table privileges; authenticated approval updates are limited to `status` and `decided_at`; audit events are database-generated and append-only.
- A transactional smoke check confirmed the approval trigger writes an audit event and another authenticated owner sees zero rows. Test records were rolled back.
- Supabase security and health advisors returned no findings. Performance advisor reports unused indexes on this new, empty database (informational; expected before workload exists).
- This is a development database only. It is not connected to production or a customer deployment.


Ops Pilot usage guard: before any specialist model call, the API consumes a database-atomic per-owner quota (10 runs per rolling minute and 100 per rolling 24 hours). If the quota RPC is unavailable, model execution fails closed. The counter table is private-schema data; authenticated clients can execute only the fixed quota function and cannot choose higher limits or read/update counters.

## Legacy Gmail OAuth preview from the previous branch (not used by Enterprise OpsPilot)

This legacy preview code is retained only for compatibility with the parent branch. The Enterprise OpsPilot workspace and runtime do not use it, do not require Gmail/Outlook access, and must not ask customers for mail permissions. Configure these server-side environment variables in the deployment provider; never put secrets in browser code or commit them:

- `GOOGLE_OAUTH_CLIENT_ID`
- `GOOGLE_OAUTH_CLIENT_SECRET`
- `GOOGLE_OAUTH_REDIRECT_URI` — exact HTTPS URL ending in `/api/google-oauth-callback`
- Existing `NOVA_SUPABASE_URL`, `NOVA_SUPABASE_ANON_KEY`, and `OPS_PILOT_DATA_ENCRYPTION_KEY`

In Google Cloud, enable Gmail API, configure the OAuth consent screen as External / Testing where eligible, add only the intended test account, and create a Web application OAuth client. Add the exact callback URL above as an authorized redirect URI. Request only `openid`, `email`, and `https://www.googleapis.com/auth/gmail.readonly`. The Gmail read-only scope is restricted; public production use may require Google's verification and security assessment. Testing mode is for selected test users and is not a public production approval.

Apply migration `20261224200000_ops_pilot_google_gmail_connections.sql` to the OpsPilot development database before testing. The migration is owner-scoped with RLS; OAuth access and refresh tokens are encrypted with the existing AES-256-GCM application key before persistence. Configure OAuth secrets only in server-side deployment settings. The redirect URL must match exactly in Google Cloud and the deployment environment.

After deploying this feature branch to a non-production preview, sign in to the workspace, choose **Connect Gmail**, approve read-only access on Google's own consent screen, then choose **Preview inbox**. This flow has not been connected to a real Google account until an authorized test user completes that consent flow. Do not send passwords, OTPs, recovery codes, client secrets, or tokens in chat.

The OAuth flow is a preview integration until a real Google test account completes consent and a live inbox read succeeds.


## Enterprise OpsPilot — current development scope

The enterprise OpsPilot direction is asset and service operations, not inbox monitoring. The workspace does not require Gmail, Outlook, or mail permissions. The OpsPilot contract now focuses on customer-authorized asset inventory, verified read-only telemetry, incident history, approved runbooks, security-control evidence, and technician escalation.

The first enterprise security-core increment adds:
- Deterministic incident classification that stops automation for P0/P1, unknown context, safety-critical assets, and OT/control assets.
- An explicit action allowlist. This release has no machine-control executor; even approved actions return recommendation-only until a separately reviewed execution adapter exists.
- Evidence-based security posture evaluation across identity/MFA, least privilege, tenant isolation, encryption, transport, audit integrity, vulnerability management, network segmentation, backup/recovery, monitoring, and incident response. Stale or non-connector evidence remains unknown.
- A dedicated smoke test wired into GitHub Actions.

These are source-level foundations, not live customer connectors or a verified security scan of any customer environment. No customer network is accessed and no remediation is executed by this increment.
