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

Authenticated Gemini inference and owner-only encrypted run-history acceptance remain outstanding.

## 4. Incidents, approvals, and audit

Incident records, approvals, and audit events are governance records. They do not dispatch technicians, send notifications, execute external actions, or change equipment state.

P0/P1 and safety-critical decisions require qualified human confirmation. OpsPilot is not an emergency-response service and must not replace established safety procedures or a qualified technician.

## 5. Integrations

Gmail/Google OAuth is explicitly out of scope for the current work pass. Do not claim Gmail is connected. Outlook, CRM, advertising-platform, and operational-technology integrations are not part of the verified Preview acceptance.

## 6. Data handling

The current implementation stores tenant, incident, approval, audit, and specialist-run records in Supabase. Server-assisted inference transmits the submitted task to the configured model provider. The local-first / zero-persistent-customer-storage design in `LOCAL_FIRST_DATA_ARCHITECTURE.md` is not implemented.

Use only synthetic or anonymized data until customer authorization, data-processing terms, retention rules, provider terms, and security review are complete. Never submit passwords, API keys, access tokens, or secrets.

## 7. Current technical status

- Repository: `s85960833-byte/Nova-AI`.
- PR #12 and PR #14 are closed as superseded. PR #13 is the single consolidated buyout-hardening candidate and remains Draft, open and unmerged; review the full candidate in PR #13.
- Latest checked PR #13 head: `edcadf57acbad4660bfaed04a0a04fa6511c4e0d`. Website checks run `52215497150` and PostgreSQL security regression run `52215497178` passed. CI covers static/API/JavaScript validation, auth regression, desktop/mobile Playwright tests, customer-owned Docker build/runtime smoke, and SPDX SBOM generation/archive.
- The image SBOM is SPDX 2.3 with 165 packages and 439 relationships. It records declared licence metadata, but every package's `licenseConcluded` is `NOASSERTION`; legal third-party licence review remains necessary.
- A READY, SSO-protected Preview exists at `https://nova-agent-studio-git-feature-opspilot-bu-fac322-shreyansh-a9b6.vercel.app` from head `edcadf57acbad4660bfaed04a0a04fa6511c4e0d`. Authorized Vercel team access is required.
- Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` maps only the active PR #13 hostname. The Production callback mapping for `nova-agent-studio-six.vercel.app` is staged in Vercel. The server uses only an exact configured Host and rejects unknown hosts. Supabase Development and Production Auth redirect allow-lists, customer-capable SMTP/Auth Hook and real mailbox click-through remain outstanding.
- Live Preview QA: homepage, builder, public demo and email-only workspace return HTTP 200; workspace has no password input; anonymous auth returns 401; protected tenant, approval, audit, incident and specialist-run routes return 401. Health reports database/model/encryption configuration present; that does not prove a successful authenticated Gemini run or customer sign-in.
- Both Supabase databases are ACTIVE_HEALTHY. All 11 OpsPilot tables have RLS + FORCE RLS; `anon` has no SELECT/INSERT/UPDATE/DELETE privileges. Rollback-only security and tenant-isolation suites passed in both databases; no test users, tenants or incidents persisted. Production additionally contains `nova_agents` and `nova_agent_runs`; both are RLS-enabled but not FORCE RLS and have no `anon` table privileges.
- Schema fingerprints match for 109 columns, 32 policies, 87 constraints, 5 triggers and 41 indexes. The only routine hash difference is formatting/whitespace in the quota function; its executable logic is the same. Migration ledger version identifiers still differ; do not edit internal history or blindly apply migrations. Live migration lists show 33 Development and 35 Production rows; all 33 shared logical operations have different recorded IDs. Production has two extra entries and two NOVA tables absent from Development. The flat migration directory mixes NOVA-only and OpsPilot scopes; no unfiltered `supabase db push` is authorized until profiles are split and rehearsed.
- Development Supabase reports `auth_leaked_password_protection` disabled. The organization is Free and Supabase documents this feature as Pro+. OpsPilot currently uses passwordless email OTP and no password sign-in UI/path; no plan upgrade was made.
- Production Vercel still serves an older `main` deployment; its live health endpoint reports `setup_required`. Do not use it for customer data or paid delivery.
- Sensitive model/database/encryption environment values were not decrypted. `modelConfigured=true` is not proof of a live Gemini request.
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
