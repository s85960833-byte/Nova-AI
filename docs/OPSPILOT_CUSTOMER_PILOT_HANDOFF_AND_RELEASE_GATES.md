# OpsPilot Customer Pilot Handoff and Release Gates

**Status:** NOT READY FOR PAID CUSTOMER DELIVERY  
**Verification snapshot:** 27 December 2026  
**Last fully verified application-code commit:** `669e6ead516246b6316edbf25d385e622f0ea971`  
**Pull request:** [#12 — OpsPilot Gemini API integration](https://github.com/s85960833-byte/Nova-AI/pull/12)

This document is the handoff checklist for a future controlled pilot. It must not be treated as evidence that the product is production-ready.

## 1. Verified work

| Area | Evidence | Result |
|---|---|---|
| GitHub Website checks | Run `52091077138` on commit `669e6ea` | PASS |
| PostgreSQL security regression | Run `52091077134` on commit `669e6ea` | PASS |
| Inline JavaScript and source validation | Website workflow | PASS |
| Desktop/mobile browser fixtures | Playwright browser workflow | PASS |
| PR review finding | OAuth smoke-test route finding fixed and thread resolved | RESOLVED |
| Preview deployment | `dpl_J25xyd6EKmGdn6HXXFx9tppA5W8S` | READY |
| Preview health | `/api/health` returns HTTP 200; account, encryption, model, and specialist readiness true | CONFIGURED |
| Supabase project | `ops-pilot-official`, Mumbai, status `ACTIVE_HEALTHY` | HEALTHY |
| Applied Supabase migrations | 32 recorded migrations through `20261227042847` | VERIFIED |
| Supabase security advisor | Check completed with no security findings | CLEAN |
| Supabase health advisor | Check completed with no health findings | CLEAN |

The preview URL verified for the deployment above is:
`https://nova-agent-studio-cai3hammv-shreyansh-a9b6.vercel.app`

The preview health response confirms configuration readiness only. It does not prove that a real user's authenticated model run, Gmail connection, or full customer workflow has passed.

## 2. Database security observations

The dedicated Preview/development Supabase project contains 11 OpsPilot public tables. All 11 have RLS enabled, and the `anon` role has no SELECT privilege on any of them. Ten tables have FORCE RLS enabled. The Gmail connection table has RLS enabled with owner-scoped SELECT/INSERT/UPDATE/DELETE policies based on `auth.uid()`, but FORCE RLS is not enabled on that table. The database security advisor did not report a finding for it.

The current database contains no operational customer rows in those tables. Therefore database structure and rollback-only security tests are verified, but real multi-customer data isolation has not yet been accepted through two separate authenticated application accounts.

The Performance Advisor reports 21 informational unused-index observations on this fresh database. Do not remove indexes without production-like workload and query-plan evidence.

## 3. Live Preview route checks

| Route | Observed result | Meaning |
|---|---|---|
| `/ops-pilot.html` | HTTP 200 | Workspace page is served |
| `/api/health` | HTTP 200, configured | Preview prerequisites report ready |
| `/api/auth` without a session | HTTP 401 | Expected unauthenticated state |
| `/api/tenants` without a session | HTTP 401 | Protected route rejects anonymous access |
| `/api/specialist-runs` without a session | HTTP 401 | Protected route rejects anonymous access |
| `/api/ops-incidents` without a session | HTTP 401 | Protected route rejects anonymous access |
| `/api/google-oauth` | HTTP 503, `google_oauth_not_configured` | Google OAuth credentials are missing |

The HTTP 401 responses are expected protection behavior, not authenticated acceptance tests.

## 4. Release blockers

### Environment and credentials

- Production health currently reports `setup_required`, with database auth, schema, and model readiness false.
- Production does not have the dedicated production Supabase URL/publishable key or a production encryption key configured.
- A dedicated production Supabase project must be provisioned and its migrations/security posture verified. Do not point Production at the development project.
- A separate, server-side production AES-256-GCM key must be generated and backed up securely.
- A valid Gemini API key and supported model must be configured in the intended environment, then verified through a real authenticated model run.
- Google OAuth is not configured. The required server-side variables are `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, and `GOOGLE_OAUTH_REDIRECT_URI`. Google Cloud consent-screen and exact HTTPS callback configuration are also required.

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
- Configure production monitoring, alert ownership, and an external availability check. Vercel project drains are currently empty; Vercel Observability Plus is not enabled; Web Analytics is not enabled.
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
