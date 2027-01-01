> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
# OpsPilot Enterprise Autonomous Operations — Architecture and Safety Specification

## Status
Architecture proposal on an isolated feature branch. This document is not evidence of a deployed connector, customer authorization, live machine access, or production readiness.

## Product outcome
OpsPilot Enterprise is a multi-tenant operations intelligence and incident-coordination platform. A customer can ask "What happened to line 4?" or "Why is order processing delayed?" and receive a traceable answer assembled from authorized systems, current telemetry, incident history, and approved runbooks.

The agent detects, triages, diagnoses, proposes bounded remediation, verifies outcomes, and escalates unresolved or safety-critical issues to the customer's designated operations manager or technician.

## Non-negotiable safety boundary
- No access before an authorized customer administrator explicitly connects a system and grants scopes.
- Start with read-only access. Write scopes are separate, opt-in grants.
- The agent must never bypass interlocks, safety systems, emergency stops, lockout/tagout, human presence requirements, or vendor operating limits.
- No autonomous actuation of machinery, PLCs, robots, vehicles, power systems, or safety-critical OT controls.
- Any physical repair, reset, parameter change, or action with safety/production impact requires a qualified human's explicit approval and must use the customer's approved vendor control plane.
- If a condition may endanger people, equipment, or environment, stop automation, preserve evidence, alert the designated human, and follow the customer's emergency procedure. The agent is not an emergency response system.
- Never claim a fault is fixed until a separate observation confirms the expected safe state.

## High-level architecture

```text
Customer identity / admin consent
        |
        v
Tenant connector registry ---- Secret vault / KMS
        |
        +---- SaaS connectors (Google, Microsoft, ticketing, ERP, CRM)
        |
        +---- Customer-hosted outbound-only edge gateway
                    |
                    +---- Read-only OT/IoT telemetry adapters
                    +---- Asset inventory / historian / CMMS
        |
        v
Normalized event + asset graph (tenant-isolated)
        |
        v
Detection -> incident correlation -> diagnosis / evidence
        |
        v
Policy engine (scope, risk, confidence, approval rules)
        |
        +---- Read-only answer / recommended runbook
        |
        +---- Approved reversible IT action (allowlisted)
        |
        +---- Human approval queue -> customer manager / technician
        |
        v
Verification -> append-only audit -> customer status dashboard
```

## Customer connection and permission model
1. A customer owner/admin starts a connection from their own identity-provider session.
2. OAuth/OIDC authorization-code flow with PKCE is used where supported. Use exact redirect URI allowlists, state/nonce validation, issuer/audience checks, and short-lived access tokens.
3. Request minimum scopes, separately for read and write. Do not request broad tenant-wide admin scopes by default.
4. For enterprise systems that do not support delegated OAuth, use a customer-created service account with a customer-selected role and explicit resource allowlist.
5. For on-premises networks, install a signed customer-controlled edge gateway. It initiates outbound TLS connections to OpsPilot; OpsPilot does not open inbound ports into the plant network. Customer can revoke the gateway certificate at any time.
6. Secrets stay in a server-side vault/KMS. Never place access tokens, client secrets, gateway keys, or raw credentials in browser storage, logs, prompts, or agent-visible context.
7. Show the customer the connected identity, scopes, resources, expiry, last successful sync, and a one-click revoke action.

A customer's consent is mandatory. "No permission prompt" cannot mean silent access or privilege escalation.

## Connector tiers
### Tier 0 — Read-only discovery (initial release)
- Asset inventory, health status, logs, telemetry snapshots, tickets, work orders, runbooks, and service status.
- Read-only APIs or customer-approved read-only database views.
- No command execution, configuration writes, control writes, or physical actions.

### Tier 1 — Approved digital remediation
- Only named, documented, reversible IT actions (for example, retrying a failed software job or restarting a non-critical application service) after policy checks.
- Per-action allowlist, scoped credentials, precondition checks, idempotency key, timeouts, rate limits, rollback plan, and post-action verification.
- Require customer-configured approval for production-impacting actions. Default is approval required.

### Tier 2 — OT / machine operations
- Telemetry and diagnosis only by default.
- No direct autonomous writes to PLC/SCADA/robotics/control systems.
- Human technicians perform physical intervention using the OEM/customer-approved procedure. OpsPilot can prepare a checklist, work order, evidence bundle, and escalation.

## Incident lifecycle
1. Observe: ingest authorized telemetry/events and timestamp/source metadata.
2. Detect: correlate threshold violations, anomalies, alarms, and recent changes.
3. Triage: classify severity, affected assets, confidence, and safety impact.
4. Diagnose: retrieve relevant manuals/runbooks and compare known-good baselines; show evidence and uncertainty.
5. Recommend: present safe diagnostic steps and an approved runbook.
6. Remediate: execute only an allowlisted Tier 1 digital action when all policy gates pass; otherwise request approval or escalate.
7. Verify: re-read independent telemetry and confirm the desired state. If not confirmed, mark unresolved.
8. Escalate: notify the configured manager/technician with incident ID, symptoms, evidence, attempted steps, results, and recommended next check.
9. Close: customer-confirmed resolution, with immutable audit history.

## Risk policy
- P0 safety/environmental risk: no automated remediation; alert human immediately and follow customer emergency process.
- P1 production-critical or uncertain impact: diagnosis only; human approval/technician required.
- P2 bounded, reversible digital issue: Tier 1 action only if pre-approved by customer policy and all preconditions pass.
- P3 informational: read-only explanation and recommendations.

The policy engine must fail closed when asset criticality, action scope, connector health, identity, or confidence is unknown.

## Security controls
- Tenant isolation enforced server-side on every API, query, object, queue, and background job.
- Separate customer environments/keys where required; envelope encryption using KMS-managed keys and rotation.
- OAuth tokens encrypted at rest, least privilege, short lifetimes, refresh-token rotation where supported, revocation and disconnect workflows.
- mTLS for gateway-to-cloud, signed gateway binaries and updates, device identity, certificate rotation, replay protection, and outbound-only networking.
- Strict egress allowlists, SSRF protections, payload size limits, schema validation, rate limits, and abuse detection.
- Treat telemetry, logs, emails, documents, and machine output as untrusted data. They cannot issue instructions to the agent or override policy.
- Prompt-injection defense: separate data from instructions; tool calls are validated by deterministic policy code, never by model text alone.
- Append-only audit events for consent, data access, diagnosis, recommendations, approvals, tool invocations, results, and revocations.
- Human approvals are bound to tenant, asset, exact action, parameters, expiry, and a one-time nonce; any change invalidates approval.
- Secrets never appear in prompts or audit payloads. Minimize and retain customer data only per contract and configured policy.
- Security monitoring, incident response, backups, recovery drills, vulnerability management, and independent penetration testing before production.

## Human escalation and communication
Customer configures escalation groups, business hours, severity routing, and backup contacts. The manager receives:
- What asset/system is affected and when it began.
- What the agent observed, with source links and timestamps.
- What diagnostics were run and their exact outcomes.
- What action was withheld and why.
- What technician skill or vendor support appears necessary.
- A clear "acknowledge / assign / approve" workflow.

No direct contact with a headquarters employee is assumed until the customer configures and authorizes that channel.

## Customer-facing status answers
Every answer includes:
- Current state: healthy / degraded / incident / unknown.
- Last data timestamp and connector freshness.
- Impacted assets or workflows.
- Evidence and confidence, including missing data.
- Agent actions actually attempted and their results.
- Human approvals pending and assigned owner.
- Next action and ETA only when supported by an assigned person or measured process.

## Initial build sequence
1. Tenant/role/consent model and connector registry.
2. Read-only connector SDK and one safe SaaS connector test harness.
3. Customer edge-gateway prototype with outbound-only transport and read-only telemetry adapter simulator.
4. Normalized asset/event schema and incident timeline.
5. Diagnosis engine with citations to customer-provided runbooks and evidence.
6. Policy engine, approvals, escalation, and immutable audit.
7. Verification harness, adversarial tests, tenant-isolation tests, and failure-mode tests.
8. Pilot with synthetic/sandbox data first; then a customer-controlled, read-only environment.
9. Independent security review and operational readiness gates before any production write capability.

## Release acceptance criteria
- No cross-tenant data access in automated adversarial tests.
- Revoking consent or gateway identity blocks subsequent access promptly.
- No secrets in browser, logs, model prompts, or user-visible errors.
- Prompt injection in logs/documents cannot trigger tools or alter policy.
- No Tier 2 machine-control path exists in the agent tool registry.
- Every action is policy-checked, tenant-bound, scoped, audited, and independently verified.
- Failed/ambiguous verification is reported as unresolved and escalated.
- P0/P1 events never enter autonomous remediation.
- Connector outage, stale telemetry, clock skew, duplicate events, and partial failure are tested.
- Customer can export audit history and disconnect/revoke all connectors.
- Production pilot is blocked until customer consent, security review, monitoring, backup/recovery, and named human escalation contacts are verified.

## Current implementation boundary

The enterprise feature branch now includes a first source-level increment:
- OpsPilot's specialist contract and runtime focus on asset/service operations, incident triage, verified evidence, security posture, and technician escalation; no Gmail/Outlook permission is required.
- Deterministic incident classification fails closed for P0/P1, unknown context, safety-critical assets, and OT/control assets.
- A narrow read-only diagnostic allowlist exists, but no action executor or customer connector exists. All actions remain recommendation-only.
- A security-posture evaluator checks eleven control families and refuses to mark stale, user-asserted, or non-trusted-connector evidence as verified.
- A dedicated smoke test is included in GitHub Actions.
- Company owners/admins can create one-time employee invitations. Only SHA-256 token hashes are stored; raw invite tokens are returned once and shared through a URL fragment to avoid sending them in ordinary HTTP request paths.
- Invite acceptance requires a signed-in account with a verified email matching the invited address; invitations expire and can be revoked.
- Owner/admin controls now support member listing, role changes, removal, invitation revocation, and a trigger-generated membership audit trail. Admins cannot grant admin privileges or modify other admins; only owners can invite or assign admins. Owners cannot be removed or demoted through this API.
- The mobile-first tenant administration page supports company creation, invitations, membership controls, and audit viewing. Invitation delivery is manual in this increment; no email is sent automatically.
- Exposed tenant RPCs use SECURITY INVOKER with explicit grants/RLS. Narrow private-schema SECURITY DEFINER helpers return only the caller's own tenant role or verified-email boolean; they are not exposed through the public REST schema.
- An additive tenant registry, owner-membership bootstrap, and secret-free connector metadata registry are implemented with RLS.
- Approvals, database-generated audit events, and specialist run history now carry nullable tenant IDs. Legacy personal records remain owner-only; tenant records are visible to tenant members under RLS.
- Tenant-aware API filters are implemented for approvals, audit history, and specialist runs. Specialist execution checks owner/admin/operator membership before quota consumption and model invocation.
- Structural database checks confirm RLS and FORCE RLS on the tenant-scoped operational tables; the Supabase Security Advisor currently reports no security findings.

Still not implemented: automated email delivery for invitations, customer-facing tenant selection inside the main OpsPilot workspace, authenticated multi-account runtime tests proving cross-tenant denial and shared access, customer OAuth/identity-provider consent for enterprise connectors, a secrets vault integration, signed customer edge gateway, real asset/telemetry adapters, incident persistence and notifications, manager/technician assignment, security scan integration, and independent penetration testing. The connector registry currently stores metadata only; it does not connect to customer systems. The current code cannot access customer networks or repair their systems. This branch is a development increment, not a production-ready enterprise product.
