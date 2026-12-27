# OpsPilot Preview Operator Manual

**Status:** Preview-only instructions; not a production customer manual.  
**Reviewed:** 27 December 2026  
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
- PR #12 (`feature/opspilot-gemini-api`) remains open, non-draft, and unmerged at `fab8c72698ca61b8fe8200e12fc24189b563fd49`.
- PR #13 (`feature/opspilot-buyout-hardening`) remains Draft, open and unmerged at `27c8e85b9b9e74da7e8bfdef289a46ee74b22571`.
- Exact-head CI passed on PR #13: Website checks `52146261638` and PostgreSQL security regression `52146261681`. Website CI completed static/API/JavaScript checks, desktop/mobile Playwright tests, Docker image build and synthetic self-host runtime smoke checks.
- Vercel Preview deployment `dpl_FRDV1by4R7Yf1R8HauGXNn1ZJ82c` is READY in Mumbai (`bom1`) from that exact PR #13 head. Stable branch alias: https://nova-agent-studio-git-feature-opspilot-bu-fac322-shreyansh-a9b6.vercel.app. Project-level SSO protection is enabled; Preview is not a public anonymous endpoint.
- Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` is configured for the exact PR #12 and PR #13 hostnames. The server selects only an exact configured Host and rejects unknown hosts. Supabase Development Auth still needs both callback URLs added to its Redirect URLs allow-list; customer-capable SMTP and real mailbox click-through remain outstanding.
- Both Supabase databases are ACTIVE_HEALTHY. Read-only catalog checks confirm all 11 OpsPilot tables have RLS + FORCE RLS and the `anon` role has no SELECT/INSERT/UPDATE/DELETE table privileges.
- Development Supabase reports `auth_leaked_password_protection` disabled. The organization is on the Free plan and Supabase documents this option as Pro+. OpsPilot currently uses passwordless email OTP and contains no password sign-in UI/path; the warning is a plan limitation and no upgrade was made.
- Production Vercel still serves an older `main` deployment. Its live health endpoint reports `setup_required`; do not use it for customer data or paid delivery.
- Vercel Preview and Production contain sensitive environment entries for their provider/database/encryption configuration, but secret values are intentionally not inspected. Presence of an entry is not proof of a valid live Gemini request.
- Authenticated Gemini inference, real two-company acceptance, physical Android acceptance, backup/restore drill, external uptime alert ownership, independent security/privacy review, final SBOM, and legal IP ownership verification remain outstanding.
- Gmail/Google OAuth is excluded from this work pass and must not be represented as connected.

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

The latest PR #13 Website checks run `52144180102` passed on branch head `304a0a72c41a5fe22acf3183b7743ad50865afc3`; the workflow builds the Docker image and runs synthetic container/runtime smoke checks. This is not a clean installation in a buyer-owned environment and does not prove live Supabase email delivery, authenticated Gemini execution, or real customer acceptance.

The container depends on a customer-owned Supabase project and Gemini API account. It is not offline, and it does not implement the local-first / zero-persistent-storage architecture. Production remains NO-GO. Review `docs/OPSPILOT_CUSTOMER_OWNED_DEPLOYMENT.md` and `docs/OPSPILOT_COMPLETE_BUYOUT_READINESS.md` before any customer setup.
