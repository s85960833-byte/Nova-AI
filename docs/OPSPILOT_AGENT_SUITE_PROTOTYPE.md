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

The prototype includes a provider-injected runner, an HTTPS-only OpenAI-compatible adapter, request and output bounds, redirect rejection, generic provider errors, draft-only return objects, human-review metadata and metadata-only audit events. No customer input or output is persisted by this package. The consuming customer application must implement authenticated access, RBAC, tenant/data isolation, durable audit storage, monitoring, retention, rate limits and deployment hardening.

## Verification

- Tests: `test/agent-suite.test.cjs` and `test/provider.test.cjs`.
- Test provider: mocked/injected; no real network request.
- Customer model endpoint: not tested.
- Customer credentials: not supplied or stored.
- Customer integrations: none connected.
- Customer acceptance / UAT: not started.

## Demo boundary

The public website's synthetic factory simulation uses a separate browser-compatible source module at repository root, `ops-pilot-demo-agent.js`. That module is the source for the deterministic fictional event simulation; it is not a model-backed agent. The customer suite package is not shipped in the public website Docker image.

## Release decision

These prototypes are tangible implementation starting points and can be tailored for a customer after written scope and approvals. They do not meet the final Ready-to-Sell checklist by themselves. A customer delivery is complete only after the customer's authorized provider/integrations, security controls, failure handling, acceptance cases, UAT, deployment and source-code handover are evidenced.
