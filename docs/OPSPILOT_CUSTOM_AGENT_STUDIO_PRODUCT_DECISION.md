# OpsPilot Official — Custom AI Agent Studio Product Decision

Status: Approved product direction; implementation in progress.
Date: 1 January 2027

## Product model

OpsPilot Official is a custom AI-agent development studio, not a self-serve SaaS platform. The public website is a showcase and lead-intake surface. It explains the service, displays approved demonstrations, and lets a prospective customer request a discussion or demo. It does not expose a general-purpose agent runtime to anonymous visitors.

The business delivers individually scoped agents to customers. Examples include a Marketing Agent, Operations Agent, and Revenue Operations Agent. Each engagement is built around approved requirements, tested against acceptance cases, and handed over with complete source code, setup instructions, configuration template, and operator documentation.

## Public website requirements

- Explain the custom-agent development service and three example capability areas.
- Clearly distinguish illustrative demos from production/customer deployments.
- Provide a simple contact or demo-request route.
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
2. Prospect requests a demo or shares a requirement.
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
- Retain only the minimum backend needed for safe health checks and an abuse-resistant contact/demo-request workflow. Prefer a mailto or owner-controlled manual intake initially if a safe, low-cost backend is not configured.
- Do not delete customer/provider integration code or database resources until dependency and deployment impact has been audited.

## Demo agent

The owner will provide the demo agent and its intended display/use case. Until then, no operational demo agent is linked or claimed as integrated. Do not invent a real capability or claim integration before the agent is received and tested.

## Current public deployment boundary

The Render public host serves the custom-agent showcase as the root page and at `/ops-pilot.html`. Legacy `/index.html`, `/builder.html`, `/studio.html`, `/ops-pilot-workspace.html`, `/ops-pilot-demo.html`, `/ops-pilot-factory-demo.html`, and `/tenant-admin.html` paths redirect to the showcase.

The public Node server allowlists only `GET /api/health`. Authentication, account, tenant, mailbox, agent, and inference API routes return HTTP 410 with `custom_agent_delivery_only`. The device-vault scripts and internal workspace pages are not in the public static-file allowlist. This keeps the public website from running shared customer agents or incurring model usage from visitors.

The project brief builder runs locally in the browser. It does not submit a server request, send an email, or call an AI provider. A verified owner-controlled contact destination is still needed before the site can receive enquiries.

## Release gates before company pitching

- Public showcase works on desktop and Android.
- No public login or customer workspace path is exposed.
- No passive page-load inference or unintended external action occurs.
- Demo content is clearly labelled and uses approved sample data.
- Contact/demo-request route is tested and has a clear owner recipient.
- Security review confirms no secrets or customer data are exposed.
- Customer-delivery template includes source, setup, environment placeholders, tests, licences, limitations, and handover steps.
- Every capability claim is backed by a working demo or explicitly labelled as a proposed/custom-build capability.

## Change control

Work must happen on a dedicated feature branch. Do not merge to `main`, change Supabase Production, delete existing data, or disable shared infrastructure until the impact is verified and the owner explicitly approves any consequential destructive action. A release is not complete until tests and deployment checks pass and remaining external owner tasks are clearly identified.

## Standard handover package

A reusable customer handover checklist lives at docs/OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md. A provider-neutral, mock-tested starter scaffold lives at templates/customer-agent-starter/. These are reusable engineering starting points, not substitutes for customer-specific scope, provider configuration, acceptance evidence or a customer-owned deployment test.
