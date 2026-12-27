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
- PR #12 (`feature/opspilot-gemini-api`) remains open and unmerged; checked head `fab8c72698ca61b8fe8200e12fc24189b563fd49`.
- PR #13 (`feature/opspilot-buyout-hardening`) is the newer hardening branch. The last code-bearing head `8d3f20be9a84ea5f315f0a1602ab72a47d9dbaff` passed Website checks (`52142637620`) and PostgreSQL security regression (`52142637612`); subsequent commits refresh documentation only. The PR remains Draft, open and unmerged.
- GitHub Actions is rerunning after the documentation refresh. Website CI includes static/API/browser smoke suites plus Docker build and synthetic self-host runtime checks.
- Vercel Preview deployment `dpl_FYT1dopJRJbVfAqNKLXiAYBuC6jS` built from PR #13 branch `feature/opspilot-buyout-hardening` at `690429c614a6e7b6e31598034ca59b517e5478c8` reached `READY` in `bom1`. Preview alias: https://nova-agent-studio-git-feature-opspilot-bu-fac322-shreyansh-a9b6.vercel.app. Project-level SSO protection is enabled for Preview, so build readiness does not establish an anonymous route check or authenticated customer acceptance.
- Development and Production Supabase projects are ACTIVE_HEALTHY. Current checks show 11 OpsPilot tables in each with RLS + FORCE RLS and no `anon` table privileges. Development still has one Auth Security warning: leaked-password protection disabled; Production has no warning-or-higher findings.
- Production Vercel deployment remains on an older `main` commit. Do not use it for customer data or paid delivery.
- Authenticated Gemini inference, customer-capable SMTP/magic-link delivery and click-through, two real company-account acceptance, physical Android acceptance, backup/restore drill, external uptime alert ownership, independent security/privacy review, and legal IP ownership verification remain outstanding.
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

An initial Docker deployment path is now in the repository:

- `Dockerfile` and `docker-compose.yml`
- `server/self-host.js` Node.js HTTP adapter
- `.env.example` with variable names only
- [Customer-owned deployment guide](OPSPILOT_CUSTOMER_OWNED_DEPLOYMENT.md)

The exact checked PR head `e9c7393ea0a1f33bd6c51608defa53356c68c9a0` passed Website checks and PostgreSQL security regression on both push and PR events. CI also builds the Docker image and runs synthetic container/runtime smoke checks. This is not a clean installation in a buyer-owned environment and does not prove live Supabase email delivery, authenticated Gemini execution, or real customer acceptance.

The container still depends on a customer-owned Supabase project and Gemini API account. It is not offline, and it does not implement the local-first / zero-persistent-storage architecture. The current Vercel Production deployment remains NO-GO. See the [customer-owned deployment guide](OPSPILOT_CUSTOMER_OWNED_DEPLOYMENT.md) and [release gates](OPSPILOT_CUSTOMER_PILOT_HANDOFF_AND_RELEASE_GATES.md).
