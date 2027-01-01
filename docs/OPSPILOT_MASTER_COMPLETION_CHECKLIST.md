# OpsPilot Official — Master Completion Checklist

**Last reconciled:** 2 January 2027  
**Product model:** Custom AI-agent development business. Public website = marketing and demo showcase only. Each customer receives a separately scoped build and source-code handover.  
**Overall decision:** **NOT READY FOR PAID CUSTOMER PITCH OR DELIVERY.** Verified engineering work is complete for the current showcase and prototype branch; external, customer, owner and independent-review gates remain open.

## Status legend

- **PASS — engineering:** implementation exists and automated or live technical evidence passed.
- **PARTIAL — prototype/template:** usable starting point exists, but production/customer evidence is absent.
- **BLOCKED — owner/customer dependency:** cannot be completed responsibly without authorized input, credentials, customer requirements or approval.
- **PENDING — external verification:** requires a physical device, independent reviewer, accountant or legal professional.
- **NOT STARTED:** no real customer project or signed acceptance exists.

## 1. Demo Agent

| Requirement | Status | Verified position / closure evidence |
|---|---|---|
| Actual model-backed Demo Agent source | BLOCKED | No owner-supplied source or approved model-backed demonstration workflow is registered. |
| Public synthetic demo source | PASS — engineering | ops-pilot-demo-agent.js is a separate, source-controlled runtime used by /ops-pilot-factory-demo.html. |
| Demo purpose and workflow | PARTIAL | Four fictional factory scenarios (mixed, sensor anomaly, critical alert, machine offline), local sample Q&A and local escalation draft are defined. Owner must approve whether this is the intended public demo workflow. |
| Sample company/data | PASS — synthetic only | Fictional factory/assets/events; no real customer or industrial data. |
| Core demo feature tests | PASS — engineering | Unit and browser tests cover event progression, P0/P1 human review, sample Q&A, escalation draft and no-send behavior. |
| Error/failure cases | PASS — synthetic scope | Invalid state/scenario, long/empty question and no-open-incident cases are covered. Real model/provider failure cases are separate and not connected to this browser simulation. |
| Desktop/mobile demo testing | PASS — browser CI | Desktop plus 375px mobile Playwright tests pass. |
| Physical Android demo acceptance | PENDING | Requires recording a test on the intended physical handset. Browser emulation is not device acceptance. |
| Model-backed customer Demo Agent | BLOCKED | Requires owner-approved workflow, provider/model, data boundary, cost limit, credentials via secret manager, authenticated request and acceptance examples. |
| Capability/disclosure display | PASS | Page explicitly identifies synthetic data and states there is no AI model, live telemetry, machine control or external action. |

## 2. Three specialist agents

| Specialist | Status | Implemented prototype | Missing before customer-ready |
|---|---|---|---|
| OpsPilot — Operations Agent | PARTIAL — mock-tested | Task-specific prompt/contract, source/freshness separation, incident analysis, read-only recommendation and human escalation draft. | Customer-authorized telemetry/CMMS/document connectors, real workflow acceptance, customer runbooks, authenticated model tests and operational UAT. |
| Marketing Agent | PARTIAL — mock-tested | Campaign brief, audience hypotheses, approved-fact guardrails, creative/content drafts and measurement-plan prompt. | Customer brand/product inputs, performance-data connector, customer approval workflow integration and live acceptance. |
| RevOps AI Studio | PARTIAL — mock-tested | Lead/pipeline prompt, data-gap and forecast caveats, follow-up drafts and human review. | Customer CRM read connector, field/stage mapping, authenticated tests, data permissions and UAT. |
| Three production-ready agents | NOT VERIFIED | All three run through an injected mock provider in CI. | Each must pass scoped normal, invalid, missing, stale, adversarial, provider-outage and customer-specific acceptance cases. |

The public names/descriptions and the prototype package do not prove three sellable customer products. No live connector or real customer model request is claimed.

## 3. Common Enterprise Core

| Component | Status | Notes |
|---|---|---|
| Shared provider-neutral runner | PARTIAL — prototype | Injected HTTPS-compatible provider; bounded request/output; generic errors; no third-party package dependency. |
| Company configuration | PARTIAL | Typed customer context shapes exist; full customer-specific configuration administration is not implemented. |
| Server-side authorization callback | PARTIAL — mock-tested | Requires server-supplied callback verifying active membership, exact tenant and allowed role before model call. Customer identity provider and role administration remain unbuilt. |
| Audit metadata/callback | PARTIAL — mock-tested | Metadata-only event and mandatory persistence callback; the customer must provide a durable audit store. |
| Approval helper | PARTIAL — mock-tested | Owner + distinct Manager sign-off record helper; no external-action executor, even when approved. |
| Customer database and data separation | BLOCKED | Prototype does not supply a customer-owned database/RLS policy, isolation deployment or live cross-tenant proof. |
| Monitoring/recovery/limits | BLOCKED | Customer-specific provider quotas, rate limits, alert destination, backup, restore and support ownership must be agreed and tested. |
| Integration framework | PARTIAL | Provider adapter exists; no live email/document/CRM/ad-account/SCADA connector is included in the package. |

## 4. Public website and showcase

| Requirement | Status | Notes |
|---|---|---|
| Render website live | PASS | opspilot-official service deploys from feature/opspilot-device-local-workspaces. |
| Public login/customer workspace off | PASS | Minimal public server allowlist. |
| Shared public agent execution off | PASS | Non-public API routes fail closed with HTTP 410. |
| Model inference/mailbox/external actions off | PASS | Health declaration is false; no public provider secrets are configured. |
| Privacy and Terms pages | PASS — technical | Public pages are present; legal review remains separate. |
| Synthetic Demo section | PASS | Homepage links to the simulator with explicit limitations. |
| Business email/WhatsApp | BLOCKED | No business contact destination approved for public release. |
| Enquiry receiver | BLOCKED | Brief is prepared locally; it is not submitted or sent to anyone. |
| Pricing/Request a Quote | PARTIAL | Proposal and pricing worksheet exists; final prices/terms are placeholders and owner approval is required. |
| Desktop and mobile visual/browser checks | PASS — CI | Automated tests pass; no independent physical Android check. |
| Public links/buttons | PARTIAL | Critical website routes and primary demo interactions are exercised in CI; manual owner review of all rendered content is still recommended. |

## 5. Security and Data Protection

| Requirement | Status | Notes |
|---|---|---|
| Public Render secret cleanup | PASS — inventory | Render user environment-variable keys read back as empty (keys: []). |
| Public endpoint security boundary | PASS — CI/live evidence | Only health API is exposed; auth and agent-run APIs return 410. |
| Provider secret handling in prototype | PARTIAL — mock-tested | Key remains server-side, HTTPS-only endpoint, redirects rejected, generic errors. No customer secret has been supplied or live tested. |
| Customer credential handling policy | PASS — documentation | Secret-manager-only, least privilege, placeholders in environment template, rotation guidance. |
| Encryption and persistence | PARTIAL | Prototype emits metadata; a customer must provide a hardened persistence and key-management system. |
| Access control / tenant isolation | PARTIAL — callback contract | Mock tests verify denial/mismatch; real customer identity/database/RLS isolation has not been deployed. |
| Sensitive logging | PARTIAL | Metadata-only audit event design; customer-host log redaction scan and independent verification remain required. |
| Dependency/license inventory | PASS — artifact existence | Exact public customer-owned Docker image SBOM is generated and archived by CI. |
| Independent license/IP review | PENDING | SBOM is not a legal opinion; reviewer must assess notices, copyleft/source obligations and ownership. |
| Vulnerability/penetration review | PENDING | Independent qualified review required before live customer use. |
| Backup/restore | PASS — disposable CI only | PostgreSQL 17 disposable backup/restore rehearsal passed; not a customer's production backup. |
| Customer backup/restore | BLOCKED | Requires a customer-owned staging/production-like environment and signed recovery record. |

## 6. GitHub and Render Release

| Requirement | Status | Notes |
|---|---|---|
| Active feature branch | PASS | OpsPilot work remains on feature/opspilot-device-local-workspaces. |
| Functional prototype code baseline | PASS | Commit 9ceeb5ae73186be48f53653e1c27227385f6429e. |
| Latest verified branch candidate | PASS | Commit 472536fc0479ee1c98d1ac632516d3bed3eab293; documentation-only update. |
| Current Render deployment | PASS | Latest verified feature-branch code candidate `566947d4690a49dc67a42d7c1b76aa130abbbfff` deployed Live as `dep-dcrv60i5c62s73ff8ro0`; the release-register refresh is documentation-only. |
| Website checks | PASS | GitHub Actions Website checks #1556 passed on the verified feature-branch code candidate. |
| PostgreSQL security regression | PASS | GitHub Actions OpsPilot PostgreSQL security run #635. |
| Health endpoint | PASS | /api/health HTTP 200 in live route verification/CI. |
| Public auth/agent routes | PASS | /api/auth and /api/agent-run return HTTP 410. |
| Stale PR cleanup | PASS — previous action | PRs #13, #17, #18, #20 and #21 closed; PRs #28 and #29 merged. |
| PR #16 listing kit | PARTIAL — deliberately draft | Updated evidence/positioning; remain unmerged and do not publish directory listings yet. |
| PR #1 and #2 SalesPilot | SEPARATE — draft | Both remain open/draft; do not merge into OpsPilot. |
| main branch protection | BLOCKED — owner action | GitHub branch API reports `protected: false`; repository ruleset list is empty. Connected tools expose no branch-protection write action. Owner must enable required checks/reviews in GitHub repository settings. |
| Final release tag | BLOCKED | Do not tag/merge a production release while customer-delivery and owner gates remain open. |
| Render rollback rehearsal | PENDING | No non-production rollback rehearsal for a customer-owned environment is evidenced. |

## 7. Customer Delivery System

| Requirement | Status | Evidence / missing work |
|---|---|---|
| Customer requirements intake | PASS — template | docs/OPSPILOT_CUSTOMER_REQUIREMENTS_INTAKE.md. |
| Integration permissions | PASS — template | docs/OPSPILOT_CUSTOMER_INTEGRATION_PERMISSION_MATRIX.md. |
| Customer-specific build plan | PARTIAL | Intake/UAT templates define the process; each customer needs an approved completed scope. |
| Acceptance criteria | PASS — template | Customer UAT plan with core, agent-specific, provider, isolation and rollback tests. |
| Fresh installation | PENDING | CI Docker smoke is not a clean customer-owned installation. |
| Customer-owned deployment | PENDING | No buyer/host has supplied a deployment target. |
| Source-code handover | PASS — template/prototype only | Suite is source-controlled and handover checklist exists; no customer package has been accepted or transferred. |
| Installation/setup guide | PARTIAL | Prototype README and deployment/rollback runbook are prepared; tailor per customer's hosting/provider. |
| Secrets handover | PASS — instructions | Placeholder-only example; real secrets stay in the customer's secret manager. |
| Integration documentation | PARTIAL | Permission and scope templates exist; no live integration-specific runbook yet. |
| Admin/user guide | PARTIAL | Handover template exists; customer-role guide must be built with the actual configured identity system. |
| Backup/recovery | PARTIAL | Runbook template plus disposable CI test; customer restoration not run. |
| Support/maintenance policy | PARTIAL | Commercial operating policy is a draft requiring owner/legal approval. |
| Customer sign-off | NOT STARTED | No real project/customer exists in the evidence set. |

## 8. Business, Pricing and Sales

| Requirement | Status | Notes |
|---|---|---|
| Three service scopes | PARTIAL | Prototype capabilities are documented; final scoped offers must be agreed per customer. |
| Final prices | BLOCKED — owner approval | INR pricing worksheet exists; no final amount approved. |
| Development/customization fees | BLOCKED | Requires scope and owner-approved rate card. |
| Maintenance/support fees | BLOCKED | Requires hours, response boundaries, staffing and approval. |
| Advance/milestone terms | BLOCKED | Commercial policy placeholders not approved. |
| Customer agreement | PARTIAL | Draft exists; not a signed/legal-reviewed agreement. |
| Business email/WhatsApp | BLOCKED | Owner must approve the destination. |
| Professional proposal | PARTIAL | Reusable proposal worksheet exists; no customer-specific quote issued. |
| Sales presentation | PARTIAL — draft prepared | A 9-slide customer-facing capability overview deck is attached with this completion update and passed slide rendering/overflow checks. Owner approval of positioning, contact channel and commercial terms is still required. |
| Brand overview video | PASS — local render | 30-second H.264 portrait MP4 created and decode-verified locally; not an InVideo export and not an AI product demo. |
| Three agent teaser videos | PASS — local render | Operations (15s), Marketing (~14s), RevOps (~14s) H.264 portrait MP4s created and decode-verified locally; final owner approval still required before publication. |
| Enquiry/follow-up process | PARTIAL | Process described; no public intake/contact channel configured. |
| Invoice/payment process | PARTIAL | Invoice/payment record template exists; seller identity, business account and tax fields need accountant/owner review. |
| First customer pilot | NOT STARTED | No signed scope, consent, deployment or acceptance evidence exists. |

## 9. Legal and Compliance

| Requirement | Status | Notes |
|---|---|---|
| Privacy Policy / Terms | PASS — pages exist | Website pages are published in the showcase; legal review is not complete. |
| Privacy/Terms legal review | PENDING | Qualified Indian legal review required. |
| Customer development agreement | PARTIAL — draft | IP, scope, data schedule, liability and support sections require counsel. |
| Source ownership/IP transfer | BLOCKED | Complete chain-of-title and third-party license review before assignment/handover. |
| Third-party API/licensing | PARTIAL | SBOM and component inventory exist; customer-provider terms and exact package notices need review. |
| Data processing/confidentiality | PARTIAL | Template clauses exist; must be completed for each actual data flow/customer. |
| Support/liability clauses | BLOCKED | Legal review and commercial approval required. |
| India business/tax/invoicing review | PENDING | Accountant/tax professional must verify legal seller identity, invoicing and applicable tax registration/treatment. |

## 10. Final Testing and Launch Approval

| Requirement | Status | Notes |
|---|---|---|
| Automated prototype tests | PASS | Website checks #1556 passed the synthetic demo, all three customer-agent mock-provider suites, desktop/mobile browser tests and customer-owned Docker smoke test. |
| Database/security regression | PASS | PostgreSQL security regression #645 passed on commit `566947d4690a49dc67a42d7c1b76aa130abbbfff`; all 24 SQL regression checks passed. |
| Fresh clean install | PENDING | CI installation in a disposable environment is not a buyer-owned fresh install. |
| All three agents end-to-end | PARTIAL | Mock provider and prompt tests pass; live model/connector and customer acceptance remain untested. |
| Authenticated live provider | BLOCKED | No approved customer credentials/provider endpoint. |
| Real connectors | NOT STARTED | No customer-approved email/doc/CRM/ad/operations system connection. |
| Permission/approval tests | PASS — mock contracts | Role/tenant callback and distinct owner/manager approval helpers tested; durable customer system is not connected. |
| Failure/recovery tests | PARTIAL | Prototype validation/provider error cases exist; customer-host restore/incident runbook remains untested. |
| Customer data isolation | PENDING | Real database/RLS and two-customer cross-tenant test required. |
| Desktop browser | PASS — CI | Playwright checks pass. |
| Mobile browser | PASS — CI only | 375px emulation passes. |
| Physical Android | PENDING | User/owner must test actual handset. |
| Customer onboarding rehearsal | PENDING | No customer identity or deployment environment exists. |
| Customer delivery rehearsal | PENDING | No buyer-owned install/handover acceptance. |
| Pilot customer acceptance | NOT STARTED | No signed customer UAT. |
| Final release report | PASS — this register | Evidence and blockers consolidated here; update after each gate changes. |

## 11. Owner/customer actions required to close the blockers

1. Approve whether the real Demo Agent must be model-backed; supply/approve its workflow, data boundary and expected demonstration tasks.
2. Approve the provider/model and operating-cost ceiling; enter provider credentials only into a customer-owned secret manager. Do not add them to the public Render service.
3. Approve public business email/WhatsApp or intake provider and the actual seller/business contact.
4. Approve final INR prices, advance/milestones, support, cancellation/refund terms and payment account.
5. Arrange physical Android acceptance.
6. Enable main branch protection and required checks in GitHub settings using repository-owner permissions.
7. Obtain independent security review, legal review and accounting/tax review.
8. Provide a real pilot customer, signed requirements, connector permissions, test accounts, customer-owned deployment and UAT approver.
9. Fund InVideo credits or provide an approved alternative video-production budget before generating MP4 videos.
10. Complete the customer-owned deployment, rollback and backup/restore rehearsals, then obtain written acceptance.

## Final launch rule

OpsPilot Official may be marked **Ready to Sell** only when the required model-backed demo (if part of the approved offer), three customer-scoped working agent versions, secure customer-owned deployment, signed UAT/first-pilot acceptance, verified contact and pricing, independent security/legal reviews, and all required operational evidence are present. Website uptime or mock-provider CI alone is not enough.


## 12. Live Supabase environment check (1 January 2027)

| Requirement | Status | Verified position / closure evidence |
|---|---|---|
| Development / Production SQL schema parity | PASS — live database fingerprints | Both environments have 12 tables, 116 columns, 30 policies, 47 indexes, 20 OpsPilot functions, 5 triggers and 95 constraints. Table, column, policy, index, trigger and constraint fingerprints match. All 20 function definitions match after whitespace normalization; the quota function differed only in formatting. |
| OpsPilot table RLS and FORCE RLS | PASS — live database check | All 12 OpsPilot public tables in both environments have RLS and FORCE RLS enabled; `anon` has no table-level SELECT, INSERT, UPDATE or DELETE privileges. |
| Production Supabase security | PASS — live check | Production security issues at warning severity returned none and the security advisor returned no lints. |
| Development Auth leaked-password protection | BLOCKED — plan / Auth setting | Development organization is on the Free plan. Supabase documentation says leaked-password protection is Pro and above. The connected Supabase tools do not expose this Auth setting. No plan upgrade or paid change was made. |
| Supabase migration-history parity | BLOCKED — CLI repair required | Development has 38 entries and Production has 45. The read-only Production-ledger profile now stages all 45 entries and Website checks #1556 successfully replayed them on disposable PostgreSQL 17. This does not repair the remote migration ledger: version/name/source history still differs. Do not run `supabase db push` until an authenticated Supabase CLI session performs reviewed `supabase migration repair` reconciliation and `supabase migration list --remote` is reviewed. No remote ledger edits were made. |
| Source-controlled Production reconciliation record | PASS — repository update | `20270101164123_ops_pilot_private_admin_rpc_boundary_reconcile.sql` records the Production-specific RPC boundary reconciliation; this does not itself repair migration history. |
| Latest exact-commit automated checks | PASS | Website checks #1556 and PostgreSQL security regression #645 both passed for code candidate `566947d4690a49dc67a42d7c1b76aa130abbbfff`. Website CI also passed the 38-entry clean migration rehearsal, 45-entry Production-ledger replay, backup/restore rehearsal, desktop/mobile browser suite, customer-owned Docker smoke and SPDX SBOM archive. |
| Latest Render deployment | PASS — recorded Live | Render deployment for commit `6613c22` is Live. Service environment-variable inventory is empty (`keys: []`); linked environment groups are not included in that inventory. |


