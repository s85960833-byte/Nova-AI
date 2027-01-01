> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
> **Latest exact-head status — 28 December 2026:** PR #13 branch head `4b54b76e4e53593a0936710cdc83b1ae37770578`; latest verified application-code commit `ed50ac398c25261909e9922bfe770b9af48e6057`. Subsequent branch commits add tests and documentation only. The branch includes the Owner+Manager approval workflow, role-before-status authorization hardening, and a 12-function Vercel CI guard. Latest verified code commit `ed50ac398c25261909e9922bfe770b9af48e6057`: Website CI `52244002411` and PostgreSQL security CI `52244002341` PASS; Vercel Preview `dpl_3bNxAXuLsmcYroNa4P6JqCDJNqsG` READY. A rollback-only migration/dual-approval rehearsal passed against both existing Supabase environments and left no schema/data changes. Current shared databases do not yet contain the new sign-off table. Gemini/encryption secrets remain empty, so live authenticated AI/run-history acceptance is still blocked. Release remains HOLD.
>
# OpsPilot Preview Operator Manual

**Status:** Preview-only instructions; not a production customer manual.  
**Reviewed:** 28 December 2026  
**Release decision:** NO-GO for paid delivery or buyout handover.

## 1. What the Preview contains

OpsPilot is a three-specialist workspace:

- **OpsPilot:** reviews operator-supplied operational notes and prepares incident or technician-escalation drafts.
- **Marketing Agent:** prepares campaign briefs, content variants, audience hypotheses, and measurement plans.
- **RevOps AI Studio:** reviews supplied sales context and prepares pipeline or follow-up drafts.

The runtime is recommendation-only. Human review is required. It does not control machinery, PLC/SCADA systems, robots, alarms, or physical repairs. It does not send email, publish campaigns, or write to CRM systems.

The public demo uses fictional sample data only. Never enter real customer, personal, confidential, credential, or production-system data in the public demo.

## 2. Access

The feature Preview is protected by Vercel SSO. Only authorized project members should access it. Do not publish a bypass link or share Preview credentials.

Customer-capable passwordless email delivery and a real mailbox click-through have not been accepted. An email-only sign-in form and a healthy Preview health route do not prove that a customer can complete account creation and sign-in.

## 3. Specialist workflow

1. Select OpsPilot, Marketing Agent, or RevOps AI Studio.
2. Enter one clear task.
3. Provide only synthetic or anonymized context during Preview evaluation.
4. Submit the run.
5. Review the returned draft and independently verify facts, dates, amounts, and assumptions.
6. Do not treat a model response as an approved business or safety decision.

Authenticated Gemini inference and encrypted run-history acceptance remain outstanding. The current Vercel Preview and Production `GEMINI_API_KEY` and `OPS_PILOT_DATA_ENCRYPTION_KEY` entries are empty; do not claim live model or encrypted-history acceptance.

## 4. Incidents, approvals, and audit

Incident records, approvals, and audit events are governance records. They do not dispatch technicians, send notifications, execute external actions, or change equipment state.

Sensitive tenant-scoped proposals remain pending until two different people sign off: one tenant Owner and one Manager. A rejection by either role rejects the proposal; Viewers cannot approve. The same user cannot satisfy both roles. These records do not trigger email, campaigns, CRM writes, technician dispatch, or machine actions.

P0/P1 and safety-critical decisions require qualified human confirmation. OpsPilot is not an emergency-response service and must not replace established safety procedures or a qualified technician.

## 5. Integrations

Gmail/Google OAuth is explicitly out of scope for the current work pass. Do not claim Gmail is connected. Outlook, CRM, advertising-platform, and operational-technology integrations are not part of the verified Preview acceptance.

## 6. Data handling

The current implementation stores tenant, incident, approval, audit, and specialist-run records in Supabase. Server-assisted inference transmits the submitted task to the configured model provider. The local-first / zero-persistent-customer-storage design in `LOCAL_FIRST_DATA_ARCHITECTURE.md` is not implemented.

Use only synthetic or anonymized data until customer authorization, data-processing terms, retention rules, provider terms, and security review are complete. Never submit passwords, API keys, access tokens, or secrets.

## 7. Current technical status

- Repository: `s85960833-byte/Nova-AI`.
- PR #12 and PR #14 are closed as superseded. PR #13 is the single consolidated buyout-hardening candidate and remains Draft, open and unmerged; review the full candidate in PR #13.
- Latest verified code commit: `ed50ac398c25261909e9922bfe770b9af48e6057`. Website checks run `52244002411` and PostgreSQL security regression run `52244002341` passed. CI includes auth regression, desktop/mobile Playwright tests, all 34 OpsPilot-only migrations on disposable PostgreSQL 17, dual-approval tests, Docker build/runtime smoke and SPDX SBOM generation/archive.
- The image SBOM is SPDX 2.3 with 165 packages and 439 relationships. It records declared licence metadata, but every package's `licenseConcluded` is `NOASSERTION`; legal third-party licence review remains necessary.
- A READY, SSO-protected Preview deployment `dpl_3bNxAXuLsmcYroNa4P6JqCDJNqsG` exists from code head `ed50ac398c25261909e9922bfe770b9af48e6057` in Mumbai (`bom1`). Authorized Vercel team access is required.
- Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` maps only the active PR #13 hostname. The Production callback mapping for `nova-agent-studio-six.vercel.app` is staged in Vercel. The server uses only an exact configured Host and rejects unknown hosts. Supabase Development and Production Auth redirect allow-lists, customer-capable SMTP/Auth Hook and real mailbox click-through remain outstanding.
- Earlier Preview route QA recorded HTTP 200 for the homepage, builder, demo and email-only workspace. The current Preview is SSO-protected and unauthenticated inspection returns `login_required`; authenticated customer sign-in and Gemini acceptance remain outstanding.
- Both Supabase databases are ACTIVE_HEALTHY. All 11 OpsPilot tables have RLS + FORCE RLS; `anon` has no SELECT/INSERT/UPDATE/DELETE privileges. Rollback-only security and tenant-isolation suites passed in both databases; no test users, tenants or incidents persisted. Production additionally contains `nova_agents` and `nova_agent_runs`; both are RLS-enabled but not FORCE RLS and have no `anon` table privileges.
- Schema fingerprints match for 109 columns, 32 policies, 87 constraints, 5 triggers and 41 indexes. The only routine hash difference is formatting/whitespace in the quota function; its executable logic is the same. Migration ledger version identifiers still differ; do not edit internal history or blindly apply migrations. Live migration lists show 33 Development and 35 Production rows; all 33 shared logical operations have different recorded IDs. Production has two extra entries and two NOVA tables absent from Development. The flat migration directory mixes NOVA-only and OpsPilot scopes; no unfiltered `supabase db push` is authorized until profiles are split and rehearsed.
- Development Supabase reports `auth_leaked_password_protection` disabled. The organization is Free and Supabase documents this feature as Pro+. OpsPilot currently uses passwordless email OTP and no password sign-in UI/path; no plan upgrade was made.
- Production Vercel still serves an older `main` deployment; its live health endpoint reports `setup_required`. Do not use it for customer data or paid delivery.
- Vercel environment inventory was read without decrypting secrets. `GEMINI_API_KEY` and `OPS_PILOT_DATA_ENCRYPTION_KEY` entries are present but empty in Preview and Production. Google OAuth client ID/secret and SMTP configuration are absent. A configured variable name alone is not proof of live inference.
- Gmail/Google OAuth is excluded from this work pass. Authenticated Gemini inference, real two-company acceptance, buyer-host install, physical Android, backup/restore, monitoring owner, independent security/privacy review, main branch protection, licence compatibility review and legal chain-of-title remain outstanding.

## 8. Operator safety checklist

- Use only authorized accounts and workspaces.
- Use synthetic/anonymized test content.
- Verify the selected company workspace before reviewing records.
- Treat stale, incomplete, user-asserted, or untrusted evidence as unverified.
- Keep human approval for all safety-critical and high-severity decisions.
- Do not enable real connectors or external actions without a separately reviewed scope and explicit authorization.

## 9. Release and buyout

OpsPilot is not currently ready for paid production delivery or a full-source buyout. A buyer-ready package must include a reproducible customer-owned installation, source/dependency inventory, migrations, environment templates, security/privacy documentation, operating and recovery manuals, and successful clean-install/customer acceptance tests.

See [OpsPilot Buyout Readiness and Release Gates](OPSPILOT_CUSTOMER_PILOT_HANDOFF_AND_RELEASE_GATES.md) for the current mandatory work and go/no-go criteria.


## 10. Customer-owned deployment package — initial verification

The repository includes an initial Docker deployment path:

- `Dockerfile` and `docker-compose.yml`
- `server/self-host.js` Node.js HTTP adapter
- `.env.example` with variable names only
- `docs/OPSPILOT_CUSTOMER_OWNED_DEPLOYMENT.md` deployment guide

A historical PR #13 Website checks run on an earlier branch snapshot passed and included Docker build/runtime smoke checks. The current run and current SPDX artifact are linked from PR #13. CI does not prove a clean installation in a buyer-owned environment, live Supabase email delivery, authenticated Gemini execution, or real customer acceptance.

The container depends on a customer-owned Supabase project and Gemini API account. It is not offline, and it does not implement the local-first / zero-persistent-storage architecture. Production remains NO-GO. Review `docs/OPSPILOT_CUSTOMER_OWNED_DEPLOYMENT.md` and `docs/OPSPILOT_COMPLETE_BUYOUT_READINESS.md` before any customer setup.
