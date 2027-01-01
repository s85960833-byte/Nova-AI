# OpsPilot Official — Public Release and Sales Readiness Status

**As of:** 1 January 2027  
**Decision:** The public showcase and source-backed synthetic factory simulator are live. Three specialist engineering prototypes and customer-delivery templates now exist and pass mock-provider/guardrail CI. OpsPilot Official is **not ready for paid customer pitch or delivery** because no model-backed customer agent, live customer integration, physical-device acceptance, independent review or successful customer pilot has been evidenced.

## 1. Current Render deployment

- Public site: https://opspilot-official.onrender.com/
- Showcase: https://opspilot-official.onrender.com/ops-pilot.html
- Synthetic factory demo: https://opspilot-official.onrender.com/ops-pilot-factory-demo.html
- Demo runtime source: ops-pilot-demo-agent.js
- Render service: opspilot-official
- Render branch: feature/opspilot-device-local-workspaces
- Latest verified branch candidate: 472536fc0479ee1c98d1ac632516d3bed3eab293
- Render deployment: dep-dcrsdoe7bikc73f182r0 — status live
- Website checks: #1546 — PASS. PostgreSQL security regression: #635 — PASS on the exact candidate commit.
- Latest functional prototype code baseline: 9ceeb5ae73186be48f53653e1c27227385f6429e (candidate 472536f adds documentation only; no runtime code changed).
- Render user environment-variable inventory: empty (keys: []).

The public Docker image includes the showcase, privacy/terms pages, static assets, the self-host HTTP adapter, read-only health handler and explicit synthetic demo runtime. It does not ship the customer-agent prototype suite, customer workspace, tenant runtime, model adapters, public auth handlers or mailbox integrations.

A fresh external fetch of every live page was not completed in this verification pass because the connected page-fetch service was unavailable. The Render deployment is recorded live, and CI self-host/browser tests verify the route and runtime behavior for the deployed source.

## 2. Public website and synthetic demo boundary

- Public login, registration, OTP, customer workspace and shared public agent execution are disabled.
- The only public API route is the read-only GET /api/health; legacy auth and agent-run APIs fail closed.
- Health response declares publicLogin=false, customerWorkspace=false, sharedAgentExecution=false, modelInference=false, and externalActions=false.
- The project brief builder is local-only: it runs in the visitor's browser and is not submitted, emailed, stored on the server or sent to an AI provider. A public enquiry receiver has not been configured.
- The interactive factory simulator uses fictional browser-side data and the separately tested ops-pilot-demo-agent.js runtime. It covers sample event progression, evidence-based sample Q&A and local manager-escalation drafts.
- The simulator is not powered by a model, connected to a customer system, PLC/SCADA or live telemetry, and performs no physical or external action. It is not an industrial safety or predictive-maintenance system.
- The model-backed, owner/customer-specific Demo Agent remains unimplemented and unaccepted.

## 3. Three specialist engineering prototype suite

Customer-owned prototype path: customer-deliverables/opspilot-agent-suite/

It includes:
- Separate Operations, Marketing and RevOps prompt builders and specialist contracts.
- A provider-injected runner and HTTPS-only OpenAI-compatible provider adapter.
- Bounded task/context/output sizes, redirect rejection, generic provider errors and server-side credential use.
- Draft-only outputs, human-review flags and metadata-only audit events.
- Mandatory server-side authorization callback requiring active membership, exact tenant match and an allowed role before the model call.
- Mandatory durable audit persistence callback; audit-store failure prevents the run from being returned as successful.
- A dual-signoff approval-record helper requiring distinct owner and manager approvals. It has no external-action executor; approvals do not send messages, publish campaigns, write CRM or control equipment.
- Mock-provider tests for all three specialist workflows, provider configuration, authorization, tenant mismatch, audit failure and approval logic.

Functional prototype evidence for commit 9ceeb5ae73186be48f53653e1c27227385f6429e:
- Website checks run #1543 — PASS.
- OpsPilot PostgreSQL security regression run #632 — PASS.

Latest docs/completion-tracker commit f6f5eb2111b6e4c30148908a3496554bd82d5f0e:
- Website checks run #1544 — PASS.
- OpsPilot PostgreSQL security regression run #633 — PASS.

This is a meaningful engineering prototype, not three production-ready customer agents. The package has no customer identity provider, role administration, durable database/RLS tenant isolation, durable approval persistence, real model credentials, live connector, customer monitoring or UAT. Test providers are mocks and do not make real network calls.

## 4. Automated engineering evidence

Website checks #1544 and the self-hosting/browser workflow passed on the latest docs/completion-tracker commit; the last functional prototype code change remains 9ceeb5ae73186be48f53653e1c27227385f6429e:
- Source and public-site validation.
- Clean OpsPilot migrations on disposable PostgreSQL 17.
- Production-ledger gap migration rehearsal on a disposable database.
- PostgreSQL backup/restore rehearsal in disposable test databases.
- Inline JavaScript syntax checks.
- Synthetic demo agent and three-specialist mock-provider/enterprise-core tests.
- Desktop and 375px mobile Playwright tests, including synthetic demo interaction.
- Minimal customer-owned Docker image build and runtime smoke test.
- SPDX SBOM generation and archive.

PostgreSQL security regression #631 also passed. These are CI and disposable-environment results only. They do not prove a live Supabase Production backup/restore, physical Android handset acceptance, external independent security review or successful customer deployment.

## 5. Customer delivery and sales documents now prepared

- Customer requirements intake: docs/OPSPILOT_CUSTOMER_REQUIREMENTS_INTAKE.md
- Integration permission matrix: docs/OPSPILOT_CUSTOMER_INTEGRATION_PERMISSION_MATRIX.md
- Customer UAT plan: docs/OPSPILOT_CUSTOMER_UAT_PLAN.md
- Customer deployment/rollback runbook: docs/OPSPILOT_CUSTOMER_DEPLOYMENT_AND_ROLLBACK_RUNBOOK.md
- Customer agent handover checklist: docs/OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md
- Customer agreement draft (legal review required): docs/OPSPILOT_CUSTOMER_DEVELOPMENT_AGREEMENT_DRAFT.md
- Commercial operating policy draft (owner/legal/accounting approval required): docs/OPSPILOT_COMMERCIAL_OPERATING_POLICY_DRAFT.md
- Proposal and INR pricing worksheet: docs/OPSPILOT_CUSTOMER_PROPOSAL_AND_PRICING_TEMPLATE.md
- Invoice/payment record template (accountant review required): docs/OPSPILOT_INVOICE_AND_PAYMENT_RECORD_TEMPLATE.md
- Promo/demo video script drafts (not recorded videos): docs/OPSPILOT_PROMO_VIDEO_SCRIPTS.md
- Prototype record: docs/OPSPILOT_AGENT_SUITE_PROTOTYPE.md

All pricing, payment milestones, refund/support terms, seller identity, invoice/tax treatment and public contact details remain owner-approved placeholders.

## 6. Open release gates

| Gate | Status | Evidence required |
|---|---|---|
| Model-backed Demo Agent | BLOCKED | Owner-approved workflow, provider/model, operating-cost limit, synthetic test data, authenticated live test and acceptance |
| Three production-quality customer agents | NOT VERIFIED | Customer-specific requirements, real provider, approved connectors, failure/security tests and customer UAT for each specialist |
| Public enquiry delivery | BLOCKED | Owner-approved business email/WhatsApp or intake provider, tested delivery and privacy/cost approval |
| Physical Android acceptance | PENDING | Recorded test on the actual target handset; 375px Playwright is emulation only |
| GitHub main branch protection | PENDING OWNER ACTION | Connected GitHub app returned 403 on branch-protection read; repository rulesets returned an empty list. Owner must configure and verify rules/checks in GitHub settings |
| Independent security review | PENDING | Qualified independent reviewer report and sign-off |
| Legal review | PENDING | Qualified Indian legal review of privacy, terms, customer contract, IP and data-processing terms |
| Commercial pricing and tax | PENDING OWNER APPROVAL | Approved prices, payment method, support/refund policy, legal seller details and accountant-reviewed tax/invoice setup |
| Real customer pilot | NOT STARTED | Customer, signed scope, authorized data/integrations, customer-owned deployment, UAT and signed acceptance |
| Release rollback rehearsal | PENDING CUSTOMER/STAGING | Test the documented rollback procedure in a non-production customer-owned staging environment and keep evidence |
| Final release tag / public directory listing | HOLD | Only after applicable gates pass and owner explicitly approves publication |

## 7. Sales presentation and video status

A 9-slide customer-facing capability overview presentation was created and rendered. The slide overflow check passed. It describes the custom-development model, the three specialist prototype directions, the synthetic-demo limits, customer handover and current engineering evidence. It deliberately omits unapproved prices, contact details, customer stories, savings claims and production-readiness claims. The editable PPTX is attached with this completion update and still requires owner approval before external use.

The promotional video scripts and InVideo project brief exist, but no MP4 was generated: the connected InVideo workspace reported zero generation credits and generation was not included in the current plan. The scripts remain drafts, not recorded videos.

## 8. Pull request and branch decisions

- PR #16 (public listing readiness kit) remains open and draft; do not publish listings or merge to main while gates remain open.
- PR #1 and #2 remain separate SalesPilot work and must not be merged into OpsPilot without a separate product decision.
- Stale PRs #13, #17, #18, #20 and #21 remain closed; PR #28 and #29 remain merged.
- Render remains on feature/opspilot-device-local-workspaces. NOVA remains separate.
- The public Render user environment-variable inventory remains empty.

## 9. Master completion checklist

A detailed category-by-category register is maintained in docs/OPSPILOT_MASTER_COMPLETION_CHECKLIST.md. It distinguishes verified engineering work from external/customer/owner gates and defines evidence required to close them.

## 10. Final decision

**Public showcase + source-backed synthetic demo: live. Three-specialist customer-owned engineering prototype: mock-tested. Capability presentation draft prepared. Website CI #1546 and security regression #635 pass. Paid customer pitch and delivery: not cleared.**

Do not claim that three production-ready agents exist, that the model-backed Demo Agent works, that live customer enquiries are received, or that a customer pilot has succeeded. Paid readiness requires customer-specific live implementation and acceptance plus the owner and independent-review gates above.
