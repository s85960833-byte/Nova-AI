# OpsPilot Official — Custom AI Agent Studio Product Decision

Status: Public showcase deployed; customer-service readiness is pending owner-supplied inputs and independent review.
Date: 1 January 2027

## Product model

OpsPilot Official is a custom AI-agent development studio, not a self-serve SaaS platform. The public website is a showcase and local project-brief preparation surface. It explains the service and displays approved demonstrations. The current brief helper does not transmit enquiries; it only prepares text in the visitor's browser until an owner-controlled contact destination is configured and tested. It does not expose a general-purpose agent runtime to anonymous visitors.

The business delivers individually scoped agents to customers. Examples include a Marketing Agent, Operations Agent, and Revenue Operations Agent. Each engagement is built around approved requirements, tested against acceptance cases, and handed over with complete source code, setup instructions, configuration template, and operator documentation.

## Public website requirements

- Explain the custom-agent development service and three example capability areas.
- Clearly distinguish illustrative demos from production/customer deployments.
- Provide a verified, tested owner-controlled contact or demo-request route. Until one is configured, state clearly that the local brief helper does not submit or deliver enquiries.
- Use approved demo content and synthetic/sample data unless the owner explicitly approves otherwise.
- Work well on Android/mobile and desktop.
- Do not offer customer registration, login, password reset, magic-link or OTP flows.
- Do not expose customer workspaces, tenant dashboards, internal consoles, run history, or operational APIs to public visitors.
- Do not run paid inference or make model/API calls merely because a visitor opens the site.
- Do not send email or perform external actions from a demo without explicit owner approval and clear disclosure.

## Customer-agent starter and three-specialist prototype

Two code packages are maintained separately:

- `templates/customer-agent-starter/` is the minimal provider-neutral starter scaffold.
- `customer-deliverables/opspilot-agent-suite/` is a first engineering prototype package with separate Operations, Marketing and RevOps runners, task-specific prompt builders, specialist contracts, an injected HTTPS-only OpenAI-compatible provider adapter, request bounds, draft-only results, human-review flags and metadata-only audit events.

The three prototype agents have mock-provider tests and do not call external services during tests. The runner now requires a customer-host authorization callback and durable audit persistence callback. At run time, the callback must verify active membership, tenant equality and permitted role before any model call. A dual-signoff helper records owner plus distinct-manager approvals, but the suite has no external-action executor. The customer identity provider, role administration, database/RLS isolation, durable approval/audit persistence, mailbox/CRM/ad-account connectors, monitoring, billing controls, operational runbook integrations and customer-specific deployment are not supplied. Mock tests are not evidence of real provider operation, three production-ready agents or customer acceptance.

For every customer delivery, create an isolated project and repository/build, approve the provider and data-processing boundary, configure secrets in the customer's secret manager, implement the customer's requested integrations with least privilege, add durable audit/monitoring and role controls, pass live authenticated tests, complete UAT, and hand over the exact reviewed source and documentation.

## Customer delivery templates

Reusable templates are available for requirements intake, integration permissions, UAT, deployment/rollback, customer development agreement (draft only), commercial operations (draft only), invoice/payment record and promotional scripts. They require customer completion, owner approval and qualified legal/tax/security review where applicable.

## Custom delivery workflow

1. Prospect reviews the public showcase.
2. Prospect prepares a non-confidential brief locally and shares it through a verified owner-published contact channel; the public site currently does not receive enquiries.
3. Owner scopes purpose, inputs, outputs, integrations, data boundary, human approvals, and acceptance criteria.
4. A separate customer-specific agent is implemented in an isolated project/repository or clearly isolated module.
5. Tests verify workflows, security boundaries, and failure cases using synthetic data first.
6. Owner reviews and demonstrates the deliverable.
7. Handover includes source code, README/setup guide, `.env.example` with placeholders only, dependency/licence inventory, tests, deployment instructions, and known limitations.
8. Customer credentials are supplied through a secure channel and are never committed or pasted into chat.

## Cost and credential policy

- No shared always-on model API is required for the public showcase.
- Passive site visits must not trigger model/API costs.
- Keep public demos deterministic or local/sample-data driven unless an explicit budget and provider configuration are approved.
- Never place customer secrets, tokens, mailbox contents, or production records in public code, screenshots, demo data, or repository history.
- Identify provider usage and hosting costs per customer deployment; do not imply a custom agent is free to run.

## Architecture changes required

The current branch contains an authenticated customer workspace and protected specialist-run APIs. This decision supersedes that self-serve customer-workspace direction for the OpsPilot public website.

- Convert the public entry point into a showcase and contact/demo-request site.
- Keep interactive demonstrations sample-only and ensure they make no live model or external-provider calls by default.
- Remove public navigation and callback behavior that routes visitors into customer login/workspace flows.
- Remove or disable public-facing login, registration, OTP, password-reset, and account-management UI/routes for the showcase.
- Keep custom-agent execution out of the public website. Customer-specific agents must be built and delivered separately, not exposed through a shared anonymous runtime.
- Keep the current public backend limited to the read-only health endpoint. Do not enable contact submission until the owner supplies and verifies a public business contact destination or approves a specific intake provider and its data-handling/cost settings.
- Do not delete customer/provider integration code or database resources until dependency and deployment impact has been audited.

## Public demonstration

The public website now links to `/ops-pilot-factory-demo.html`, a deterministic browser-only factory simulator built from fictional data. The page loads the source-controlled `/ops-pilot-demo-agent.js` runtime for scenario progression, sample Q&A and local escalation drafts. Unit tests verify immutable scenario progression, P0/P1 human escalation, evidence-bound sample answers, output bounds and the absence of network calls or external actions.

This is a source-backed synthetic simulation, **not** a model-backed AI agent, live telemetry integration, customer system connection or proof that a production Operations Agent is ready. The InVideo project brief/storyboard is prepared, but no MP4 is generated: the connected workspace reports zero generation credits. A separate model-backed/customer-specific demo still requires an owner-approved workflow, provider, budget, integration boundary and live acceptance test. Do not describe the three specialist offerings as production-ready without separate customer-specific working versions and acceptance evidence.

## Current public deployment boundary

The Render public host serves the custom-agent showcase as the root page and at `/ops-pilot.html`. Legacy `/index.html`, `/builder.html`, `/studio.html`, `/ops-pilot-workspace.html`, `/ops-pilot-demo.html`, and `/tenant-admin.html` paths redirect to the showcase. `/ops-pilot-factory-demo.html` is explicitly allowlisted as a public synthetic simulation page.

The public Node server allowlists only `GET /api/health` plus the marketing pages and the explicit synthetic demo HTML/runtime assets. Authentication, account, tenant, mailbox, agent, and inference API routes return HTTP 410 with `custom_agent_delivery_only`. The device-vault scripts, customer prototype package and internal workspace pages are not in the public static-file allowlist. This keeps the public website from running shared customer agents or incurring model usage from visitors.

The project brief builder runs locally in the browser. It does not submit a server request, send an email, or call an AI provider. A verified owner-controlled contact destination is still needed before the site can receive enquiries.

## Verified release evidence — 1 January 2027

- Render service `opspilot-official` deploys from `feature/opspilot-device-local-workspaces`; the latest confirmed public application/documentation content is on commit `9ceeb5ae73186be48f53653e1c27227385f6429e`, with Render deployment `dep-dcrmgruc6qcc73ac8b70` recorded live.
- Public routes independently fetched after deployment: `/` HTTP 200, `/ops-pilot-factory-demo.html` HTTP 200, and `/api/health` HTTP 200. Legacy `/api/auth` and `/api/agent-run` both return HTTP 410.
- Public health response reports `publicLogin=false`, `customerWorkspace=false`, `sharedAgentExecution=false`, `modelInference=false`, and `externalActions=false`.
- Render environment-variable inventory is empty (`keys: []`); no model, auth, or mailbox secrets are configured on the public showcase service.
- Website checks run #1543 completed successfully for commit `9ceeb5ae73186be48f53653e1c27227385f6429e`: source checks; clean OpsPilot PostgreSQL 17 migrations; Production-ledger gap migration rehearsal; disposable PostgreSQL backup/restore; JavaScript syntax; desktop/mobile Playwright tests including the public synthetic demo and customer-agent prototype tests; customer-owned Docker build/runtime smoke test; SPDX SBOM generation and archive.
- The OpsPilot PostgreSQL security regression run #632 also completed successfully on the same feature-branch commit.
- These checks do **not** prove a live Supabase Production backup/restore, physical Android device acceptance, a customer-owned deployment, or independent security/legal approval. No Supabase Production migration was performed.

## Release gates before company pitching

| Gate | Current evidence / status |
|---|---|
| Showcase source and responsive layout | PASS — source checks and 375px mobile/desktop Playwright CI |
| No public login/workspace or shared agent execution | PASS — public server allowlist and fail-closed API tests |
| No passive model inference or external action | PASS — no public API requests in browser tests; health reports inference and external actions disabled |
| Public synthetic demo | PASS — live HTTP 200; browser-only fictional-data simulator and no model/customer connection |
| Model-backed owner/customer demo | BLOCKED — actual source, intended workflow, provider/cost approval, and acceptance tests not supplied |
| Contact / enquiry delivery | BLOCKED — no owner-approved public contact destination; project brief remains local-only and is not submitted |
| Render deployment state | PASS — deployment recorded live by Render; external browser fetch was not independently completed in this session |
| Physical Android acceptance | PENDING — automated 375px mobile test passed; real Android device test not performed |
| Independent security review | PENDING — engineering smoke tests passed; no independent security assessor has signed off |
| Legal review | PENDING — privacy/terms pages exist, but they have not been confirmed by a qualified legal reviewer |
| Customer-specific delivery and handover | NOT STARTED — requires a defined customer workflow, approved data/integration scope, and customer acceptance tests |

**Release decision:** The public showcase is deployed and its automated engineering checks pass. OpsPilot Official is **not yet ready for a paid customer pitch or customer delivery** because the demo-agent, enquiry-delivery, physical-device, and independent-review gates remain open.

## Owner inputs required to close the remaining gates

1. Supply the actual demo-agent source files and the intended demonstration workflow. Use synthetic data unless the owner explicitly authorizes other data.
2. Supply a public business contact destination (business email or business WhatsApp) or approve a specific intake provider. Do not publish a personal account address without explicit approval.
3. Complete a physical Android acceptance test on the intended handset.
4. Arrange independent security and legal review before claiming those gates are passed.
5. For a customer build, provide the customer's written task scope, approved integrations/data boundaries, acceptance examples, and customer-controlled credential/deployment path.

## Change control

Work must happen on a dedicated feature branch. Do not merge to `main`, change Supabase Production, delete existing data, or disable shared infrastructure until the impact is verified and the owner explicitly approves any consequential destructive action. A release is not complete until tests and deployment checks pass and remaining external owner tasks are clearly identified.

## Standard handover package

A reusable customer handover checklist lives at docs/OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md. A provider-neutral, mock-tested starter scaffold lives at templates/customer-agent-starter/. These are reusable engineering starting points, not substitutes for customer-specific scope, provider configuration, acceptance evidence or a customer-owned deployment test.
