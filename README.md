# NOVA Agent Studio and OpsPilot Official

This repository contains two related but separate code areas:

- **NOVA Agent Studio** — its own application and backend foundation. It is not the public OpsPilot service.
- **OpsPilot Official** — a custom AI-agent development studio with a public marketing/demo showcase. It is not a self-serve SaaS platform.

## OpsPilot Official — current product model

OpsPilot Official scopes, builds, tests, and hands over **individual customer-specific AI agents**. Customers do not register for a shared platform or receive unrestricted access to a common live runtime.

The three public capability areas are examples of work that may be commissioned:

1. **Operations Agent** — organises operational information, prepares summaries, surfaces exceptions, and recommends human-reviewed next steps.
2. **Marketing Agent** — may support research, campaign planning, content drafts, and performance summaries. Publishing requires customer approval.
3. **Revenue Operations Agent** — may structure sales information, prepare follow-up drafts, highlight pipeline gaps, and support reporting.

These are illustrative service areas, not claims that every connector or workflow is already implemented. Each customer's scope, integrations, permissions, acceptance criteria, and operating costs must be agreed and tested separately.

## Public OpsPilot website

- Public site: https://opspilot-official.onrender.com/
- Showcase: https://opspilot-official.onrender.com/ops-pilot.html
- Interactive synthetic factory demo: https://opspilot-official.onrender.com/ops-pilot-factory-demo.html (fictional data, browser-only logic; not an AI model or live factory connection).
- Hosting: Render service `opspilot-official`
- Render branch: `feature/opspilot-device-local-workspaces`
- Release evidence: [docs/OPSPILOT_PUBLIC_RELEASE_STATUS.md](docs/OPSPILOT_PUBLIC_RELEASE_STATUS.md)
- Product decision: [docs/OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md](docs/OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md)

The public website is a marketing/showcase surface only:

- No public registration, login, OTP, password reset, customer workspace, tenant dashboard, or shared agent execution.
- No public model inference, mailbox connection, payment processing, or external actions.
- The only public API route is the read-only `GET /api/health` endpoint.
- Retired account/workspace and legacy NOVA routes redirect to the showcase; non-public API routes fail closed.
- The project-brief helper prepares text locally in the visitor's browser. It does not submit, email, save, or send the brief to an AI provider.
- The actual owner-supplied demo agent has not yet been received or integrated. The page labels this as pending.

The public Docker image is deliberately minimal. It includes only the showcase page, privacy/terms pages, static public assets, the self-host HTTP adapter, and the read-only health endpoint. It excludes customer workspaces, tenant/runtime APIs, model adapters, authentication handlers, and mailbox integrations.

## Customer-specific delivery

Each commissioned agent must be developed and verified for its own agreed requirements. A handover package should include:

- Complete source code and project structure.
- Setup and deployment instructions.
- An `.env.example` containing placeholders only.
- Tests and agreed acceptance evidence.
- Dependency and licence inventory.
- Operator documentation, known limitations, and an operating-cost outline.

The provider-neutral starter at [templates/customer-agent-starter](templates/customer-agent-starter/) is a development scaffold, **not** a complete customer-ready agent. Its mock-provider tests must remain deterministic and must not call the network. Real provider adapters and integrations require customer approval, secure credentials, and separate testing.

## Current release decision

As recorded on **1 January 2027**, the public showcase is recorded as deployed on Render and the automated engineering checks passed. This does **not** mean OpsPilot is ready for paid customer delivery.

Still open:

- Owner supplies the actual demo-agent source files and intended sample workflow.
- Owner approves a public business contact destination or a specific enquiry-intake provider. Until then, the brief helper remains local-only.
- Physical Android acceptance is completed on the intended handset.
- Independent security review and qualified legal review are completed.
- A real customer scope, customer-authorised integrations, and customer acceptance tests are completed before that customer's agent is delivered.
- External live-page verification is recorded separately from Render's deployment status and CI evidence.

Do not claim that enquiries are received, the real demo agent is integrated, a physical Android test passed, or independent review is complete until evidence exists. Do not publish personal contact details without explicit owner approval. Never commit customer credentials, API keys, mailbox contents, or production records.

See [docs/OPSPILOT_PUBLIC_RELEASE_STATUS.md](docs/OPSPILOT_PUBLIC_RELEASE_STATUS.md) for the evidence and the exact owner gates.

## Sales proposal and pricing worksheet

Use [docs/OPSPILOT_CUSTOMER_PROPOSAL_AND_PRICING_TEMPLATE.md](docs/OPSPILOT_CUSTOMER_PROPOSAL_AND_PRICING_TEMPLATE.md) to scope customer-specific work, set measurable acceptance criteria, separate one-time development fees from recurring provider costs, and prepare a proposal. Amounts and commercial/legal terms remain customer- and owner-approved placeholders; do not treat the worksheet as a final quote or contract.

## NOVA Agent Studio separation

NOVA remains a separate code area. Its public/root application files and backend are not part of the OpsPilot showcase runtime. Do not connect NOVA to an OpsPilot customer environment or reuse OpsPilot customer credentials for NOVA.

The public Render service must continue to serve the OpsPilot showcase only. Do not switch it to `main` or merge NOVA application routes into the OpsPilot public runtime as part of an OpsPilot change.

## Security rules

- Keep secrets out of source code, browser JavaScript, issues, logs, and public documentation.
- Use customer-approved scopes and least-privilege credentials for separately commissioned integrations.
- Use synthetic data for public demos and initial tests.
- Make human approval explicit for sensitive or external actions.
- Treat a successful CI run as engineering evidence only; it is not customer acceptance, independent penetration testing, or legal approval.
- Do not describe an illustrative capability as a live integration until it has been implemented and tested with authorised access.

