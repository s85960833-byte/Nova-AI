# NOVA Agent Studio and OpsPilot

This repository contains NOVA Agent Studio foundations and the isolated OpsPilot Enterprise development branch. The OpsPilot branch is not a production service and must not be represented as ready for sale.

## Branch and release safety

- Production `main` remains at `19c2bec79b97d41b15d0710b0c6ba121a0c28415`. No OpsPilot PR has been merged or promoted to Production.
- PR #12 — [Gemini API integration](https://github.com/s85960833-byte/Nova-AI/pull/12) — remains open, non-draft and unmerged on `feature/opspilot-gemini-api`.
- PR #13 — [buyout hardening](https://github.com/s85960833-byte/Nova-AI/pull/13) — is the consolidated candidate; it contains PR #12's branch history plus later hardening. Review PR #13 as the full candidate; do not merge overlapping PRs independently. PR #13 remains Draft, open and unmerged.
- Latest completed PR #13 CI (run `52148711519` Website checks and `52148711506` PostgreSQL security regression) passed. The Website job now covers static/API/JavaScript checks, desktop/mobile browser tests, customer Docker build/runtime smoke and SPDX SBOM generation plus artifact upload.
- The new SPDX SBOM artifact is generated from the exact customer-owned image: 165 packages, 439 relationships, SPDX 2.3; GitHub Actions artifact `opspilot-image-sbom-88d652f62d342d52fb51261702d4daa8c94e68a9` (artifact ID `17992026367`, SHA-256 `2243bce4e7ed3f55bba9d0da1004f2d5aba2717019aeebe2b72b86b611fa280c`). All 165 packages currently have `licenseConcluded=NOASSERTION` and two packages have no declared licence assertion; this inventory is not a legal licence approval.
- Latest completed Preview deployment `dpl_E9gVYU27m4kuuUnUc6FFPxpgyKbx` is READY in Mumbai (`bom1`) from the preceding CI-verified source. A fresh Preview is required after this documentation refresh. Preview SSO is enabled; it is not a public customer endpoint.
- Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` maps the exact PR #12 and PR #13 hostnames to HTTPS `/ops-pilot.html` callbacks. The server selects only an exact configured Host, rejects unknown hosts and never constructs callbacks from incoming Origin. Development Supabase Auth still needs both exact callbacks allow-listed; custom SMTP/Auth Hook and real mailbox click-through remain outstanding.
- Latest live Preview route checks: homepage, builder, public demo and email-only workspace return HTTP 200; workspace has no password input; anonymous auth returns 401; tenant, approvals, audit, incidents and specialist-run APIs return 401 when unauthenticated. `/api/health` reports database auth, model configuration and encryption configuration present. This does not prove a successful real Gemini request or a customer's authenticated session.
- Development and Production Supabase are ACTIVE_HEALTHY. Both have 11/11 OpsPilot tables with RLS + FORCE RLS and no `anon` table-level SELECT/INSERT/UPDATE/DELETE privileges. Read-only rollback-only security and tenant-isolation tests passed in both; follow-up checks found zero synthetic users, tenants or incidents persisted.
- Database schema comparison: both environments have identical fingerprints for 109 OpsPilot columns, 32 policies, 87 constraints, 5 triggers and 41 indexes. The 14 routine definitions were compared; the only raw hash difference is whitespace/formatting in `public.ops_pilot_consume_run_quota()`, with the same executable quota logic. Migration ledger identifiers still differ; do not edit Supabase's internal history or blindly apply migrations.
- Development has one Auth advisor warning: `auth_leaked_password_protection` disabled. The connected Supabase organization is Free; Supabase documents this as Pro+. OpsPilot uses passwordless email OTP and has no password sign-in path. No plan upgrade was made.
- Vercel Preview runtime aggregation showed no error clusters in the checked 24-hour window, and no warning/error/fatal entries in the checked 30-minute window. The Vercel Security Review endpoint returned 404 on this Hobby project; no Vercel Security Review pass is claimed.
- Sensitive Vercel environment entries exist for database, encryption and Gemini configuration, but secret values were not decrypted or independently tested. `modelConfigured=true` is not proof of a successful authenticated Gemini inference.
- Production Vercel still runs the older `main` deployment from `fb70b0816c17127d0c73abf5f7658aaacbc99f11`; live `/api/health` reports `setup_required`. No Production merge, promotion or deployment was performed.
- The local-first / zero-persistent-storage architecture is **not implemented**: customer records persist in Supabase and server-assisted prompts are sent to the configured model provider.
- Gmail/Google OAuth is excluded from this work pass and is not a verified feature. OpsPilot remains recommendation-only; it does not control machinery/OT, send email, publish campaigns or write to CRM.
- GitHub reports `main.protected=false` with no repository rulesets. The connected GitHub tools expose no branch-protection write operation; this remains an administrative release gate.

## OpsPilot privacy architecture decision

- The approved direction is a no-login public demo using fictional data, plus a protected customer mode with customer content stored locally on the customer's device wherever possible.
- The detailed requirements and release gates are in [docs/LOCAL_FIRST_DATA_ARCHITECTURE.md](docs/LOCAL_FIRST_DATA_ARCHITECTURE.md).
- **This is not implemented yet.** The current specialist, tenant, approval, audit, and incident APIs still persist customer-related records in Supabase, and server-assisted inference transmits prompts to the configured AI provider. Do not claim zero-persistent-storage or that customer data never leaves the device until the architecture is redesigned, network/logging/provider behavior is verified, and all release gates pass.

- `ops-pilot-workspace.html`: protected customer workspace; authentication and tenant authorization remain required until a reviewed alternative is implemented.

## NOVA Agent Studio

- `index.html`: responsive bilingual landing page.
- `builder.html`: browser-local workflow specification preview; it does not run an AI model.
- `studio.html`: account and agent workspace; it remains gated until the NOVA backend is configured.
- `api/`: serverless API entry points.
- `server/api/`: shared authentication, validation, encryption, policy, and runtime modules.

The NOVA Agent Studio core requires its own dedicated Supabase project and its own provider configuration. Do not point it at the OpsPilot development database. Its account lifecycle, provider execution, and production configuration have not been certified by the OpsPilot CI results.

## OpsPilot Enterprise scope

OpsPilot is an asset and service operations workspace, not an inbox-monitoring product. The feature branch includes:

- Specialist runtimes for asset/service operations, marketing analysis, and revenue-operations analysis.
- Tenant registry, invitation and membership administration, active-tenant checks, and tenant-scoped data access.
- Incident intake and lifecycle APIs, incident audit history, and human-confirmation requirements.
- Approval records, append-only audit events, encrypted specialist run history, and per-owner model usage quotas.
- Mobile-first workspace and fictional-data walkthrough.
- Deterministic fail-closed policies for P0/P1, safety-critical, OT/control, and unknown-context incidents.

The runtime is recommendation-only. It does not control machines, PLCs, SCADA, robots, alarms, interlocks, or physical repairs. It does not send email, publish campaigns, or write to CRM systems. Resolution evidence is operator/customer attestation unless a future verified connector provides independent evidence.

## OpsPilot development and production environments

- Development Supabase project: `ops-pilot-official` (`smmwxcqxgcpmoaivzafz`), Mumbai, `ACTIVE_HEALTHY`; 33 migrations recorded. All 11 OpsPilot public tables have both RLS and FORCE RLS enabled. The `anon` role has no table grants. An earlier advisor snapshot returned no findings; the latest 27 Dec 2026 issue check reports one Security warning: `auth_leaked_password_protection` (Leaked Password Protection disabled).
- Production Supabase project: `opspilot-production` (`snnwcnfhajxqtbpwrixa`), Mumbai, `ACTIVE_HEALTHY`; 34 migrations recorded, including production RLS/FK hardening and Google-connection FORCE RLS. All 11 OpsPilot public tables have RLS and FORCE RLS enabled; `anon` has no table grants. Production Security and Health Advisors returned no warning/critical findings. On 27 Dec 2026, the read-only PostgreSQL security regression suite and rollback-only synthetic two-tenant isolation suite also passed directly on Production. The test transaction was rolled back and follow-up checks confirmed no fixture rows persisted. This does not replace real authenticated customer-account acceptance.
- PR #12 Preview branch alias: https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app (SSO-protected). Latest verified deployment at this snapshot: `dpl_DU842wRvW1hkiA7KCuHbYwbtVoQc`, READY from commit `4ab97744f160948bbfeea32e64e388a63d36ea1b` in Mumbai region `bom1`; authenticated app acceptance remains outstanding.
- Vercel Production-target deployment remains on older commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`, before current `main` HEAD `19c2bec`. No production deployment or promotion has been performed.
- Vercel Preview and Production each have a separate CSPRNG-generated 32-byte AES-256-GCM `OPS_PILOT_DATA_ENCRYPTION_KEY`, saved as sensitive server-side variables and rotated on 27 Dec 2026 before operational data existed. Vercel metadata hides the values. `GEMINI_API_KEY` entries exist in Preview and Production, but their values cannot be verified from metadata; a live authenticated Gemini Helium request remains outstanding. Supabase URL and publishable-key entries exist for both dedicated environments.
- No `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, or `GOOGLE_OAUTH_REDIRECT_URI` entries were found; Gmail OAuth remains unconfigured.
- The migration history bridge file `20261227105644_ops_pilot_google_connections_force_rls.sql` is now present alongside canonical version `20261227105633`. Both apply the same idempotent `FORCE ROW LEVEL SECURITY` statement. A controlled `supabase db push` against each environment is still needed to converge the ledger without direct internal-history edits.

These results establish source, smoke-test, browser-test, and database-structure/security status only. They are not authenticated customer acceptance, a penetration test, a backup/restore drill, or production-readiness certification.

## Server-side configuration

OpsPilot specialist execution supports providers implementing the OpenAI-compatible Chat Completions protocol. It does not require an OpenAI account or `OPENAI_API_KEY`.

Configure these values only in the protected Vercel environment when the selected provider and release plan are confirmed:

- `OPS_PILOT_MODEL_BASE_URL`: HTTPS provider API base URL.
- `OPS_PILOT_MODEL_NAME`: exact model identifier.
- `OPS_PILOT_MODEL_API_KEY`: provider-issued secret; server-side only.
- `OPS_PILOT_DATA_ENCRYPTION_KEY`: 32-byte base64url key; server-side only.
- `GEMINI_API_KEY`: Gemini Developer API key, server-side only.
- `GEMINI_MODEL`: optional model override; the current default is `gemini-helium`.
- `OPS_PILOT_AUTH_REDIRECT_URL`: exact canonical HTTPS sign-in callback, for example `https://YOUR_DOMAIN/ops-pilot.html`. It must also be allow-listed in the buyer's Supabase Auth URL Configuration. Do not derive it from an incoming request Origin.
- `OPS_PILOT_AUTH_REDIRECT_URLS`: optional Vercel Preview JSON map of exact hostnames to their exact HTTPS `/ops-pilot.html` callback URLs. It takes precedence over the single callback variable and rejects unknown hosts. Every mapped URL must also appear in Supabase Auth's redirect allow-list. For a single customer-owned host, keep using `OPS_PILOT_AUTH_REDIRECT_URL`.

The Gemini server-side model defaults to `gemini-helium` and can be pinned with `GEMINI_MODEL`; confirm provider access and run a real authenticated inference test before accepting a pilot.
- `NOVA_SUPABASE_URL` and `NOVA_SUPABASE_ANON_KEY`: legacy variable names used by the OpsPilot server-side auth/data layer. Preview must point to the dedicated `ops-pilot-official` project; Production must point to the separate `opspilot-production` project. Use only the project's publishable/anon key, never a service-role key. The separate NOVA Agent Studio backend still requires its own isolated project and configuration.

Never paste credentials into source files, GitHub issues, chat messages, or browser code. The provider key is intentionally a final configuration step. Providers using a different API protocol require a separately reviewed adapter.

## Validation commands

Run the focused source checks in a Node.js environment:

```bash
node tests/api-smoke.cjs
node tests/ops-pilot-official-smoke.cjs
node tests/ops-pilot-api-smoke.cjs
node tests/specialist-runtime-smoke.cjs
node tests/enterprise-ops-security-smoke.cjs
node tests/incident-lifecycle-smoke.cjs
node tests/ops-incidents-api-smoke.cjs
node tests/ops-incidents-api-runtime-smoke.cjs
node tests/tenant-registry-foundation-smoke.cjs
node tests/tenant-api-smoke.cjs
node tests/tenant-invitations-smoke.cjs
node tests/operational-tenant-isolation-smoke.cjs
node tests/tenant-active-access-smoke.cjs
```

GitHub Actions also validates source structure, JavaScript syntax, and desktop/mobile browser behavior. The PostgreSQL workflow runs security assertions and rollback-only tenant-isolation tests against the dedicated development database.

## Release gates — still required

1. Obtain customer-approved API specifications, test tenants, scopes, credentials, and data-processing authorization for each real SaaS/OT/IoT connector.
2. Implement and verify each connector against its vendor/customer sandbox; do not simulate a live connector as if it were connected.
3. Design, sign, deploy, and independently review any customer-controlled edge gateway before collecting customer telemetry.
4. Define telemetry schemas, freshness/quality rules, idempotency, retention, tenant boundaries, and failure handling with the customer.
5. Connect notification delivery and technician/manager assignment only after delivery channels, identity, escalation rules, and customer consent are supplied.
6. Run authenticated end-to-end tests in the protected Preview using authorized test accounts.
7. Complete independent penetration testing and privacy/compliance review.
8. Configure monitoring, alert ownership, backup and restore drills, incident response, and load/capacity tests.
9. Complete customer acceptance against real authorized systems.
10. Complete provider and encryption-key configuration in the final release environment, then run final regression and operational verification.
11. Obtain explicit release approval before merging or deploying production.

Some gates depend on customer-owned systems, credentials, legal approvals, and independent reviewers. They cannot be truthfully marked complete using repository-only changes or synthetic fixtures.

## Security and privacy

- Use least-privilege customer credentials and explicit admin consent.
- Keep provider credentials and encryption keys in encrypted server-side environment variables.
- Revoke connector access promptly when a customer disconnects.
- Treat unknown, stale, user-asserted, or untrusted evidence as unverified.
- Require qualified human review for safety-critical and high-severity incidents.
- Never enable autonomous control of operational technology through this product.


## Historical verification snapshot — 27 December 2026 (superseded by Branch and release safety above)

- Current checked branch head at this snapshot: `4ab97744f160948bbfeea32e64e388a63d36ea1b`. PR #12 remains open and unmerged; Production has not been promoted.
- Website checks passed for PR run `52113808181` and push run `52113802237`. PostgreSQL security regression passed for PR run `52113808092` and push run `52113802275`.
- Preview deployment `dpl_DU842wRvW1hkiA7KCuHbYwbtVoQc` is READY on the same commit in Mumbai. Branch alias: https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app
- Preview smoke checks: `/api/health` returns HTTP 200 and `configured`; `/ops-pilot.html` returns HTTP 200 with an email-only field and no password input; anonymous `/api/auth` returns HTTP 401; `/api/gmail-messages` returns HTTP 503 `gmail_not_configured` because Google OAuth is not configured. These do not prove a real email link or authenticated customer session.
- Vercel Analytics loader is now gated to the exact canonical feature-Preview hostname on `index.html`, `builder.html`, and `ops-pilot-demo.html`. The private `ops-pilot.html` workspace has no Analytics loader. Added `tests/analytics-preview-scope-smoke.cjs` to Website checks; current checks pass.
- Latest Supabase issue checks: Development has one Security warning, `auth_leaked_password_protection` (Leaked Password Protection disabled); Production has no warning-or-higher findings. Both projects are ACTIVE_HEALTHY. Read-only SQL confirmed all 11 `ops_pilot_%` tables in each project have RLS and FORCE RLS enabled and no table privileges for role `anon`.
- Remaining no-go items: Development Auth redirect allow-list and customer-capable custom email delivery, real mailbox click-through, authenticated Gemini inference/run-history acceptance, Google OAuth credentials and Gmail retrieval, physical Android acceptance, monitoring/backup/restore drill, independent security/privacy review, and controlled migration-ledger/branch-protection verification.

**Decision remains NO-GO for paid Production delivery.** Do not merge or promote until the relevant acceptance gates are evidenced.

## Historical OpsPilot verification snapshot — 27 December 2026 (superseded by Branch and release safety above)

- Current checked PR #12 head: `4ab97744f160948bbfeea32e64e388a63d36ea1b`. Website checks passed (PR `52115852860`, push `52115845765`); PostgreSQL security regression passed (PR `52115852851`, push `52115845868`). All three existing PR review threads are resolved.
- Current Preview deployment `dpl_DU842wRvW1hkiA7KCuHbYwbtVoQc` is READY. Homepage, builder, demo and OpsPilot workspace return HTTP 200; workspace sign-in UI is email-only with no password field; anonymous `/api/auth` returns 401; `/api/gmail-messages` returns `gmail_not_configured`. No real magic-link delivery/click-through or authenticated Gemini inference is accepted.
- `main` is reported `protected=false` by GitHub's branch API, with no repository rulesets returned. The connected integration cannot read branch-protection settings (403) or write branch protection. This is an open release gate.
- Development Supabase has one Security warning (`auth_leaked_password_protection` disabled); Production has no warning-or-higher findings. Both projects are healthy, and all 11 OpsPilot tables in each have RLS + FORCE RLS with no `anon` table privileges.
- Development/Production migration ledgers still differ by the duplicate idempotent Google-connection FORCE-RLS migration version (105633 vs 105644); controlled CLI reconciliation remains open.
- Production is still on older commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`, and its `/api/health` reports `setup_required`. PR #12 remains open and unmerged. Paid Production remains NO-GO until Auth/SMTP, authenticated customer acceptance, Google OAuth if Gmail is in scope, physical Android, monitoring/backup/restore, independent review, migration reconciliation, and branch protection gates pass.


## Historical OpsPilot release status — 27 December 2026 (superseded by Branch and release safety above)

- PR #12 head: `db6063becc1153b58c120c28d7bffc36ee6a04d7`; still open and unmerged.
- Latest Website checks and PostgreSQL security regression pass on both push and pull-request events for the preceding checked application/docs head. Browser tests cover desktop/mobile UI, workspace setup gate, templates, exports and security smoke checks.
- Preview health reports `configured`; anonymous account, tenant, specialist-run, incident, approval, audit and invitation APIs fail closed with HTTP 401.
- Development and Production Supabase are healthy. All 11 OpsPilot tables in both have RLS + FORCE RLS and no `anon` table privileges. Development has one Auth Security warning: leaked-password protection is disabled.
- Production still serves an older deployment and its live health endpoint reports `setup_required`. No production deployment or merge has been performed.
- Customer-capable Auth email delivery, redirect allow-list verification, real mailbox click-through, authenticated Gemini run acceptance, real two-company acceptance, physical Android acceptance, backup/restore, external monitoring, independent security/privacy review, and GitHub main branch protection remain incomplete.
- Migration histories differ for intentional environment-specific reasons: Production contains the NOVA core migration and a Production-only hardening migration that references `nova_agent_runs`; do not blindly push or edit migration ledgers.
- Google OAuth/Gmail integration is explicitly excluded from this work pass at the user's request.

**Release decision: NO-GO for paid Production delivery.** Keep PR #12 unmerged and Production unchanged until every applicable release gate has evidence.


## Customer-owned Docker deployment (initial, not production-certified)

An initial Node.js 26 LTS + Docker Compose runtime is available in this feature branch:

- [Customer-owned deployment guide](docs/OPSPILOT_CUSTOMER_OWNED_DEPLOYMENT.md)
- [Dockerfile](Dockerfile) and [Compose service](docker-compose.yml)
- [Environment template](.env.example) (contains no credentials)
- [Self-host HTTP adapter](server/self-host.js)
- [Self-host runtime smoke test](tests/self-host-runtime-smoke.cjs)

The container uses a buyer-owned Supabase project and buyer-owned Gemini API key. It does not bundle Supabase, provide offline inference, or transfer third-party accounts. The Docker image and end-to-end customer installation must pass CI and a clean customer-environment acceptance before this can be sold as a verified deployment option. PR #12 remains open and unmerged; Production remains unchanged.

- [Preliminary component and licence inventory](docs/OPSPILOT_COMPONENT_AND_LICENCE_INVENTORY.md) (not a final legal SBOM).
