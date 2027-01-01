# OpsPilot Official — Public Release Status

**As of:** 1 January 2027  
**Current decision:** Public showcase and synthetic factory simulation are deployed and automated engineering checks pass. OpsPilot Official is **not ready for paid customer pitch or delivery**; model-backed customer agents, enquiry delivery, physical-device acceptance, independent reviews, and first-customer evidence remain outstanding.

## What is live

- Public site: https://opspilot-official.onrender.com/
- Showcase: https://opspilot-official.onrender.com/ops-pilot.html
- Interactive synthetic factory simulation: https://opspilot-official.onrender.com/ops-pilot-factory-demo.html
- Render service: `opspilot-official`
- Render service branch: `feature/opspilot-device-local-workspaces`
- Latest deployed feature-branch commit: `105fb18e2a6a3f72965aaefcd1d6470fab07f9f1`
- Latest Render deployment: `dep-dcrjfg8jo6nc73bciu3g` — `live`
- Render user environment-variable inventory: empty (`keys: []`); no model, auth, or mailbox credentials are set on the public showcase.
- Latest Website checks: run #1523 — **success**.
- Latest OpsPilot PostgreSQL security regression: run #612 — **in progress at last check**. Run #611 on the immediately preceding feature commit completed successfully.

## Live endpoint verification

Fresh external fetches after deployment returned:

| Endpoint | HTTP status | Meaning |
|---|---:|---|
| `/` | 200 | Public showcase |
| `/ops-pilot-factory-demo.html` | 200 | Public synthetic simulation |
| `/api/health` | 200 | Read-only health endpoint |
| `/api/auth` | 410 | Public authentication disabled |
| `/api/agent-run` | 410 | Shared public agent execution disabled |

The health response declares `publicLogin=false`, `customerWorkspace=false`, `sharedAgentExecution=false`, `modelInference=false`, and `externalActions=false`.

## Verified automated engineering checks

Website checks run #1523 completed successfully:
- Static website/source and JavaScript syntax checks.
- Clean OpsPilot migrations rehearsed on disposable PostgreSQL 17.
- Production-ledger gap migrations rehearsed on a disposable database.
- PostgreSQL backup/restore rehearsal on disposable test databases.
- Desktop and mobile Playwright tests, including critical-scenario demo interaction and 375px no-overflow check.
- Customer-owned Docker image build and runtime smoke test.
- SPDX SBOM generated and archived.

The latest completed PostgreSQL security regression run #611 also passed. Run #612, for the current code release, was still executing at the last check and is not reported as passed.

These are CI/disposable-environment results. They do not prove a live Supabase Production migration or backup/restore, physical Android handset acceptance, a customer-owned production deployment, or independent security/legal approval.

## Public product boundary

- OpsPilot Official is a custom AI-agent development service, not public self-serve SaaS.
- The public deployment exposes only the marketing showcase, the explicit synthetic simulation page, and read-only health.
- No public login, customer workspace, shared agent execution, model inference, mailbox integration, or external action is enabled.
- The factory simulation is deterministic browser-side logic over fictional data. Its Q&A reads current page state; it is not powered by an AI model. The manager escalation is a local draft and is not sent.
- The simulation is not connected to a customer system, PLC/SCADA, live telemetry, machine, technician, or notification service and must not be used for operational or safety decisions.
- The project brief is prepared locally in the visitor's browser; it is not submitted, emailed, or saved to a server. A public enquiry receiver has not been configured.
- OpsPilot/Operations, Marketing, and RevOps are service specialisations. Existing runtime prompt/contract files and CI tests do not prove three production-ready, customer-deliverable agents.
- Each customer agent must be scoped, built, tested, deployed in a customer-controlled environment, and handed over separately.

## Sales and handover materials

- Customer handover checklist: `docs/OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md`
- Proposal and INR pricing worksheet: `docs/OPSPILOT_CUSTOMER_PROPOSAL_AND_PRICING_TEMPLATE.md`
- The worksheet distinguishes one-time development from recurring model, hosting, email, CRM, storage, monitoring and support costs. Amounts, payment milestones, tax treatment, support scope and commercial terms remain owner-approval placeholders; it is not a final quote or contract.

## Remaining release gates

| Gate | Status | Evidence needed to close |
|---|---|---|
| Model-backed demo agent | BLOCKED | Owner supplies actual source/intended workflow; approve provider, customer-safe synthetic input and cost boundary; pass model-backed acceptance tests. |
| Three working specialist agents | NOT VERIFIED | Build and test Operations, Marketing and RevOps versions as distinct working deliverables; pass scoped workflow, permissions, failure, and customer-acceptance tests. |
| Public enquiry delivery | BLOCKED | Owner approves a business email/WhatsApp destination or intake provider and its privacy/cost settings. Until then the brief is local-only. |
| Physical Android acceptance | PENDING | Run and record a test on the actual target handset. The 375px Playwright test is only browser emulation. |
| Independent security review | PENDING | Qualified independent reviewer records findings and sign-off for public boundaries and customer delivery pattern. |
| Legal review | PENDING | Qualified reviewer checks privacy/terms and customer agreement before paid service. |
| GitHub main branch protection | PENDING OWNER ACTION | Current connected integration receives 403 from branch-protection read; repository rulesets read returned an empty list. The owner must configure and verify protection in GitHub settings. |
| Final commercial terms | PENDING OWNER APPROVAL | Approve development fees, recurring-cost treatment, milestones, support limits, commercial contact and applicable tax/accounting review. |
| First customer pilot | NOT STARTED | Requires a real customer, written scope, authorized integration/data boundary, acceptance cases, customer-owned credentials/deployment, UAT and customer sign-off. |

## Pull-request and branch decisions

- PR #16 (public listing readiness kit) remains open and draft. Its body now reflects the public synthetic demo, current endpoint checks, and release gates. Do not publish directory listings while external release gates remain open.
- PR #1 and #2 are separate SalesPilot work; they are not merged into OpsPilot.
- OpsPilot Render remains on `feature/opspilot-device-local-workspaces`. Do not switch the service to `main`; NOVA stays separate.
- The public service environment-variable inventory is empty. Do not add model or customer secrets to the public service.

## Release decision

**Showcase + synthetic demo: live. Paid customer pitch and delivery: not ready.** The engineering checks verify the current public showcase and deterministic simulator, not three production agents or a customer pilot. Do not claim sales readiness, live customer enquiries, model-backed demo capability, physical Android acceptance, independent security/legal approval, or customer delivery until the relevant evidence exists.
