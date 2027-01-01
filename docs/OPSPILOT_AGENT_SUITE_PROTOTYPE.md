# OpsPilot Three-Specialist Agent Suite — Prototype Record

**Version:** 0.1.0  
**Repository path:** `customer-deliverables/opspilot-agent-suite/`  
**Status:** Engineering prototype with mock-provider tests. Not production-certified or customer-accepted.

## Included specialist workflows

| Specialist | Implemented prototype behavior | Not included |
|---|---|---|
| OpsPilot — Operations | Builds evidence-scoped prompts from asset inventory, read-only telemetry, incident history, approved runbooks and security-control evidence; insists on source/freshness separation and human escalation. | Live CMMS/SCADA/PLC/telemetry connectors, operational thresholds, work-order write, paging or machine control. |
| Marketing Agent | Builds task-specific prompts from approved product facts, brand guidance, audience, objective, channels and aggregate performance data. | Live ad-account access, campaign publishing, email/SMS sends, budget changes or performance ingestion. |
| RevOps AI Studio | Builds task-specific prompts from authorized lead records, stage definitions, approved pricing and forecast period. | CRM synchronization, lead creation, stage changes, messaging or revenue-data ingestion. |

## Shared components

The prototype includes a provider-injected runner, HTTPS-only OpenAI-compatible adapter, request/output bounds, redirect rejection, generic provider errors, draft-only results and human-review metadata. Runs require a server-side authorization callback that verifies active membership, tenant scope and permitted role before any model call, plus a durable audit persistence callback. A metadata-only audit event is emitted; a separate dual-signoff helper requires an owner and a different manager for approval records. It is not an action executor. The customer identity provider, role administration, database/RLS isolation, durable audit/approval storage, monitoring, retention, rate limits and deployment hardening remain customer-host responsibilities.

## Verification

- Tests: `test/agent-suite.test.cjs`, `test/provider.test.cjs` and `test/enterprise-core.test.cjs`.
- CI: Functional prototype baseline 9ceeb5ae73186be48f53653e1c27227385f6429e passed Website checks #1543 and PostgreSQL security regression #632. Later documentation-only commits f6f5eb2111b6e4c30148908a3496554bd82d5f0e and f67bf52388c602b0f78c77127eeeb3e381178e7b passed Website checks #1544/#1545 and PostgreSQL security regression #633/#634 respectively.
- Test provider: mocked/injected; no real model endpoint or network request.
- Customer model endpoint: not tested.
- Customer credentials: not supplied or stored.
- Customer integrations: none connected.
- Customer acceptance / UAT: not started.
- Authorization/audit callbacks and dual sign-off rules were exercised with mocks only; no customer identity provider or durable customer store is connected.

## Demo boundary

The public website's synthetic factory simulation uses a separate browser-compatible source module at repository root, `ops-pilot-demo-agent.js`. That module is the source for the deterministic fictional event simulation; it is not a model-backed agent. The customer suite package is not shipped in the public website Docker image.

## Release decision

These prototypes are an engineering starting point and can be tailored for a customer after written scope and approvals. CI verifies mock execution, permission callback, tenant mismatch, audit failure, dual-signoff logic and absence of an action executor. It does not prove a customer identity provider, real tenant database/RLS, durable audit store, real model endpoint, live integrations or production workload. They do not meet the final Ready-to-Sell checklist by themselves. A customer delivery is complete only after the customer's authorized provider/integrations, security controls, failure handling, acceptance cases, UAT, deployment and source-code handover are evidenced.
