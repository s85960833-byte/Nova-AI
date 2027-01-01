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

## Customer-agent starter package

A provider-neutral starter scaffold is maintained at `templates/customer-agent-starter/`. It has no third-party runtime dependencies, accepts a customer-supplied provider adapter, validates input/context/output sizes, returns draft-only results, requires human review, and has no external-action implementation. Its tests use a mock provider and must not call the network.

This scaffold is not itself a customer-ready agent. Every customer delivery still requires custom task design, the real customer-approved provider adapter, acceptance tests, configuration and deployment instructions, and a documented operating-cost boundary.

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

The public website now links to `/ops-pilot-factory-demo.html`, a deterministic browser-only factory simulator built from fictional data. It demonstrates sample event progression, incident labels, evidence timeline, local Q&A based on page state, and a manager escalation draft that is not sent. Its page is explicitly marked simulation-only; it has no customer system, PLC/SCADA, live telemetry, notification, or model connection and takes no physical/external action.

This simulator is a public presentation aid, **not** the owner-supplied model-backed demo agent and not proof that a production Operations Agent is ready. The owner-supplied/model-backed workflow and actual agent source remain outstanding. Do not describe the three specialist offerings as production-ready without separate working versions and acceptance evidence.

## Current public deployment boundary

The Render public host serves the custom-agent showcase as the root page and at `/ops-pilot.html`. Legacy `/index.html`, `/builder.html`, `/studio.html`, `/ops-pilot-workspace.html`, `/ops-pilot-demo.html`, and `/tenant-admin.html` paths redirect to the showcase. `/ops-pilot-factory-demo.html` is explicitly allowlisted as a public synthetic simulation page.

The public Node server allowlists only `GET /api/health`. Authentication, account, tenant, mailbox, agent, and inference API routes return HTTP 410 with `custom_agent_delivery_only`. The device-vault scripts and internal workspace pages are not in the public static-file allowlist. This keeps the public website from running shared customer agents or incurring model usage from visitors.

The project brief builder runs locally in the browser. It does not submit a server request, send an email, or call an AI provider. A verified owner-controlled contact destination is still needed before the site can receive enquiries.

## Verified release evidence — 1 January 2027

- Render service `opspilot-official` deploys from `feature/opspilot-device-local-workspaces`; the deployed code release is commit `105fb18e2a6a3f72965aaefcd1d6470fab07f9f1`, recorded live as deployment `dep-dcrjfg8jo6nc73bciu3g`.
- Public routes independently fetched after deployment: `/` HTTP 200, `/ops-pilot-factory-demo.html` HTTP 200, and `/api/health` HTTP 200. Legacy `/api/auth` and `/api/agent-run` both return HTTP 410.
- Public health response reports `publicLogin=false`, `customerWorkspace=false`, `sharedAgentExecution=false`, `modelInference=false`, and `externalActions=false`.
- Render environment-variable inventory is empty (`keys: []`); no model, auth, or mailbox secrets are configured on the public showcase service.
- Website checks run #1523 completed successfully for commit `105fb18e2a6a3f72965aaefcd1d6470fab07f9f1`: source checks; clean OpsPilot PostgreSQL 17 migrations; Production-ledger gap migration rehearsal; disposable PostgreSQL backup/restore; JavaScript syntax; desktop/mobile Playwright tests including the public synthetic demo; customer-owned Docker build/runtime smoke test; SPDX SBOM generation and archive.
- The OpsPilot PostgreSQL security regression run #611 completed successfully on the previous feature-branch commit. Run #612 for the latest commit was still in progress at the last status check; it must not be called passed until GitHub reports success.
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
