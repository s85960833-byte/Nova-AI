# OpsPilot Official — Public Release Status

**As of:** 1 January 2027  
**Current decision:** Public marketing/demo showcase is live and automated engineering checks pass. OpsPilot Official is **not yet ready for an unrestricted paid customer launch or customer delivery** because owner-supplied demo/contact inputs and independent external acceptance gates remain open.

## What is live

- Public site: https://opspilot-official.onrender.com/
- Showcase page: https://opspilot-official.onrender.com/ops-pilot.html
- Render service: `opspilot-official`
- Render branch: `feature/opspilot-device-local-workspaces`
- Latest documentation commit: `a683690e304637445044479a4ae8071ae8cef32b`
- Latest Render deployment: `dep-dcrj95204igs739o9700` — status `live`
- Environment cleanup deployment: `dep-dcrj89om7kps739hj4lg` — status `live`
- Render user environment-variable inventory: empty (`keys: []`). The public showcase no longer has the unused Gemini, Supabase, Nylas, legacy auth or encryption environment-variable entries.
- Latest GitHub Actions on the documentation commit: Website checks run #1518 — success; OpsPilot PostgreSQL security regression run #607 — success.

## Latest live endpoint verification

A fresh external fetch after the latest Render deployment returned:

| Endpoint | HTTP status | Meaning |
|---|---:|---|
| `/` | 200 | Public showcase responds |
| `/api/health` | 200 | Read-only health endpoint responds |
| `/api/auth` | 410 | Legacy public authentication is gone |
| `/api/agent-run` | 410 | Shared public agent execution is gone |

The health handler reports the service as a custom-agent development showcase, with public login, customer workspace, shared agent execution, model inference, and external actions disabled.

## Automated engineering checks that passed

Latest Website checks run #1518 completed successfully:
- Static source and website validation.
- Existing OpsPilot migration set rehearsed on disposable PostgreSQL 17.
- Production-ledger gap migration rehearsal on disposable PostgreSQL 17.
- PostgreSQL backup/restore rehearsal using disposable test databases.
- Inline JavaScript syntax checks.
- Desktop and 375px mobile browser tests.
- Customer-owned Docker image build and runtime smoke test.
- SPDX SBOM generation and artifact archive.

Latest OpsPilot PostgreSQL security regression run #607 also completed successfully.

These are repository CI and disposable-environment results. They are not evidence of a live Supabase Production migration, a production database backup/restore, physical handset acceptance, or an independent penetration test.

## Public product boundary

- OpsPilot Official is a custom AI-agent development studio, not public self-serve SaaS.
- The public host serves a showcase and read-only health endpoint only.
- No public login, customer workspace, shared agent execution, model inference, mailbox connection, or external action.
- The project brief is prepared locally in the visitor's browser. It is not submitted, emailed, saved to a server, or sent to an AI provider.
- The actual owner-supplied demo-agent source has not been provided; the site explicitly says the owner demo agent is pending.
- The Operations, Marketing, and Revenue Operations areas are service specialisations/examples, not claims that three production-ready agents or all their integrations are already available.
- Each customer agent must be scoped, built, tested, and handed over separately.

## Sales and handover documents

- Customer handover checklist: `docs/OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md`
- Customer proposal and INR pricing worksheet: `docs/OPSPILOT_CUSTOMER_PROPOSAL_AND_PRICING_TEMPLATE.md`
- The proposal worksheet separates one-time development fees from recurring model, hosting, email, CRM, storage, monitoring and support costs. All amounts, payment milestones, support commitments, tax handling and commercial terms remain placeholders until approved by the owner and reviewed as appropriate. The worksheet is not a final quote or legal contract.

## Open release gates

| Gate | Status | What closes it |
|---|---|---|
| Actual owner demo agent | BLOCKED | Owner supplies actual source files and intended workflow; integrate and test with synthetic data first. |
| Public enquiry delivery | BLOCKED | Owner approves a business email/WhatsApp destination or a named intake provider and its privacy/cost settings. Until then, the brief remains local-only. |
| Physical Android acceptance | PENDING | Complete and record a test on the intended physical handset. Automated 375px Playwright/mobile browser checks are not a physical-device test. |
| Independent security review | PENDING | Qualified independent reviewer assesses the public deployment boundary and customer delivery pattern and records findings/sign-off. |
| Legal review | PENDING | Qualified reviewer checks privacy/terms and the customer agreement before commercial commitments. |
| GitHub main branch protection | PENDING OWNER ACTION | Current connected integration receives HTTP 403 when reading the branch-protection endpoint; repository rulesets endpoint returned an empty list. Configure and verify protection from the GitHub owner account. |
| Customer acceptance | NOT STARTED | Requires a real customer scope, customer-authorised data/integrations, acceptance cases, customer-owned deployment and signed acceptance evidence. |
| Final commercial pricing | PENDING OWNER APPROVAL | Complete the proposal worksheet with approved one-time prices, recurring-cost treatment, payment milestones, support scope and applicable tax/accounting review. |

## Pull-request decisions

- PR #16 (public listing readiness kit) remains open and draft. Its body has been refreshed with current public endpoint and release-gate evidence. Do not merge or submit directory listings while the external release gates remain open.
- PR #1 and #2 are separate SalesPilot projects, not OpsPilot deliverables. They remain separate and must not be merged into the OpsPilot showcase branch without a separate product decision.
- NOVA remains a separate code area. Do not switch the public Render service to `main` or merge NOVA application routes into the OpsPilot runtime.

## Do not mark complete yet

Do not claim that the site receives enquiries, that the actual demo agent works, that three production agents are ready, that physical Android acceptance passed, or that independent security/legal approval is complete. Do not publish personal contact details without explicit approval. Do not enable customer integrations or put customer secrets in public code, repository history, documentation, or chat.

## Owner / external inputs still required

1. Actual demo-agent source files and the intended synthetic-data demonstration workflow.
2. Approved public business contact destination or an explicitly approved enquiry-intake service.
3. Physical Android acceptance on the target handset.
4. Independent security review and qualified legal review.
5. Owner-approved pricing, payment milestones, support terms and commercial contact details.
6. For the first customer build: written scope, customer-approved integration/data boundaries, acceptance examples, customer-controlled credentials and customer-owned deployment path.

## Release decision

The public showcase and its current automated CI gates are verified. This is a **showcase-ready / pre-sales preparation state**, not a ready-to-sell production-agent state. Do not declare full paid-launch readiness until the applicable owner, independent-review, and first-customer acceptance gates above have evidence.
