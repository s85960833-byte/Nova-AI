# OpsPilot Official — Capability Overview

**Customer-facing draft.** Prepared 1 January 2027. Review the business contact, identity, pricing and legal terms before external publication. This document describes a custom-development service and engineering prototype directions, not three finished production products.

## What OpsPilot Official is

OpsPilot Official is a custom AI-agent development service. Each customer engagement starts with a specific business workflow, agreed inputs, data boundaries, permissions and acceptance criteria. The implementation is built for that customer's environment and, as agreed in the signed scope, delivered with its source code, configuration template and documentation.

The public website is a marketing and demo showcase only. It is not a self-serve SaaS workspace and does not expose a shared public agent runtime.

## Three specialist directions

### OpsPilot — Operations Agent

Potential scoped workflows include approved operations-status summaries, incident triage drafts, evidence timelines, read-only diagnostic notes and human escalation drafts.

The current prototype has task-specific prompt construction and evidence-handling rules. It does not connect to a live CMMS, SCADA/PLC, telemetry feed or customer operations system. It does not control equipment or determine industrial safety.

### Marketing Agent

Potential scoped workflows include campaign briefs, audience hypotheses, content calendars, creative variants and aggregate performance summaries using customer-approved facts/data.

The current prototype prepares drafts only. It does not access live advertising accounts, publish campaigns, send messages or change budgets.

### RevOps AI Studio

Potential scoped workflows include lead qualification support, pipeline-health summaries, forecast explanations, sales-process reviews and follow-up drafts.

The current prototype uses supplied context only. It does not connect to a CRM, update records, change deal stages or send sales messages.

## How a customer project works

1. **Discover:** choose one workflow, identify users, data sources and current process.
2. **Design:** confirm what the agent can read, what it can draft and what must remain human-approved.
3. **Build:** implement the customer-specific workflow and approved integrations in an isolated project.
4. **Verify:** test expected cases, missing/stale data, prompt injection, provider errors, access denials and approval controls.
5. **Hand over:** provide the source code, setup guide, environment placeholders, tests, operator notes and agreed acceptance evidence.

## Public factory demonstration

The public factory simulator uses fictional browser-side data. It demonstrates deterministic scenario progression, sample Q&A and local escalation drafts. It is not a model-backed AI agent, live factory connection, predictive-maintenance system or safety controller. Nothing is sent and no machine action is performed.

## Security and human responsibility

The three-agent engineering prototype includes an HTTPS-only provider adapter, server-side authorization and durable-audit callback contracts, draft-only responses and a dual-signoff helper. Those callbacks are mock-tested. A customer's identity provider, database/RLS isolation, durable audit/approval store, secret manager, monitoring, backup/restore and live integrations must still be implemented and tested in the customer's environment.

The current prototype has no external-action executor, even when an approval record is approved. Any future external action requires separate written scope, least-privilege permission, tests and customer sign-off.

## Evidence available

The public showcase is recorded live on Render from the OpsPilot feature branch. The latest verified branch checks are Website checks #1545 and PostgreSQL security regression #634 on documentation/release-register commit f67bf52388c602b0f78c77127eeeb3e381178e7b. The functional prototype code baseline is 9ceeb5ae73186be48f53653e1c27227385f6429e.

These CI runs include automated code checks, disposable PostgreSQL migration and backup/restore rehearsals, desktop and 375px mobile browser tests, customer-owned Docker image smoke tests and SBOM generation. They do not prove a real customer deployment, live model-provider test, physical Android acceptance, independent security assessment, legal review or customer pilot.

## Commercial scope

Every proposal is prepared against an agreed customer requirement. One-time development, integrations, provider/API usage, hosting, support and maintenance must be priced separately. No final price, seller identity, payment destination, business contact or service-level commitment is published in this draft.

## Important release boundary

The three specialist agents are engineering prototypes, not production-ready customer deployments. A customer-specific version is only complete after approved credentials/integrations, customer-host security controls, live end-to-end tests, UAT, deployment and signed acceptance.
