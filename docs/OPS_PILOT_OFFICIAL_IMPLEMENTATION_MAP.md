> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
# Ops Pilot Official — implementation map

## Scope

Ops Pilot Official is one platform with three separate specialist agents:

1. **OpsPilot** — enterprise operations intelligence and incident coordination; no Gmail/Outlook connection is required.
2. **Marketing Agent** — marketing and campaigns.
3. **RevOps AI Studio** — sales and revenue operations.

Shared platform capabilities are implemented once in the shared/core layer: authentication, dashboard shell, permissions and approvals, and the shared audit log. Agent-specific workflows, prompts, data models, and execution logic remain isolated.

## Repository baseline inspected

The starting point for this feature branch is `feature/nova-agent-engine` at `139bf3e13ccae172f3053f5a275a2875de4aa15f`.

Verified existing paths:

- `api/auth.js` and `api/lib/auth.js`: existing Supabase session/auth foundation.
- `api/agents.js`: generic owner-scoped agent CRUD.
- `api/agent-run.js`: generic text-only agent execution; requires human review and performs no external actions.
- `api/runs.js`: owner-scoped run history.
- `api/lib/http.js`, `api/lib/validation.js`: shared request and validation helpers.
- `supabase/migrations/20261223130000_nova_agent_studio_core.sql`: generic agent/run tables with RLS.
- `studio.html`: current private workspace UI.
- `tests/api-smoke.cjs`, `tests/browser-smoke.cjs`: existing smoke-test entry points.

The README explicitly states that the runtime is not activated until a dedicated Supabase project and provider configuration are supplied and release gates are passed.

## Source gaps — do not fabricate

The inspected branch does not contain separate OpsPilot, Marketing Agent, or RevOps AI Studio implementation directories. The similarly named `personal-agent-mvp`, `salespilot-production-build`, and `salespilot-standalone` refs resolve to empty-tree commits in this repository. The two open SalesPilot draft PRs contain a standalone RFQ/lead-desk prototype, not verified source modules for all three specialists.

Therefore no existing specialist code has been moved, copied, overwritten, or represented as complete.

## Target module boundaries

- `agents/opspilot/`: OpsPilot-only workflows, prompts, schemas, and tests.
- `agents/marketing/`: Marketing Agent-only workflows, prompts, schemas, and tests.
- `agents/revops/`: RevOps AI Studio-only workflows, prompts, schemas, and tests.
- `api/core/` (or the repository's established shared API layer): shared authorization/permission checks, approval lifecycle, audit events, and common platform services.
- Shared dashboard shell remains separate from agent-specific screens/components.

Before adding runtime code, each module must have an explicit contract for inputs, outputs, allowed tools, data ownership, approval requirements, and failure behavior. Shared services must enforce tenant/owner scope server-side; UI-only permission checks are insufficient.

## Release and safety constraints

- Keep all work on this feature branch; do not merge to `main` or deploy without explicit authorization.
- Do not enable email sending, campaign publishing, CRM writes, or other external side effects until explicit server-side approval gates and audit records are implemented and tested.
- Never expose provider credentials to browser code.
- Apply database changes only to a dedicated, confirmed project after reviewing migration compatibility.
- Required verification includes unit/API tests, browser tests, tenant-isolation tests, approval bypass tests, audit completeness tests, and end-to-end tests against configured services.
- Do not claim production readiness until configuration, security/privacy review, monitoring, recovery, and all release gates are evidenced.

## Next implementation sequence

1. Define specialist contracts and map each existing feature to its owner module.
2. Implement shared core identity, role/permission enforcement, approval records, and audit event primitives.
3. Implement each specialist in its own module, with no cross-agent imports except through documented shared interfaces.
4. Connect the shared dashboard to the three separate agent workspaces.
5. Add isolated tests and combined end-to-end tests; verify all changes on this branch.


## Implemented on the feature branch

- Versioned specialist contracts and separate prompt runtimes now exist under all three agent directories.
- Shared registry and fail-closed approval policy live under `api/core/`.
- Authenticated specialist run and owner-scoped run-history endpoints are implemented.
- Approval request/decision and audit-history endpoints are implemented. They record approvals but do not execute external actions.
- Thirty-two ordered Supabase migrations define approval/audit records, specialist run history, narrow approval updates, database-generated audit events, private trigger hardening, encrypted payload columns, quota limits, tenant registry and membership, secret-free connector metadata, and tenant-aware RLS for approvals, audit events, and specialist run history. They are applied to the dedicated development project only.
- `ops-pilot.html` provides the combined three-specialist workspace and shared controls.
- CI now includes specialist runtime tests and workspace source checks.
- Specialist run inputs and outputs are encrypted at rest with AES-256-GCM; the key is server-only and the API fails closed when it is absent or malformed.
- The audit trigger is isolated in a non-exposed `private` schema, and audit rows cascade with approval/account deletion.
- CI includes encryption round-trip/tamper tests and source assertions for the new migrations.
- Tenant create/list API and strict tenant-scope parsing are implemented. Tenant-scoped approvals, audit history, and specialist runs use explicit tenant filters; legacy records default to personal owner-only scope.
- Specialist execution checks membership role before consuming quota or calling the model; viewers cannot start runs.
- Owner/admin invitation, acceptance, revocation, role-change, and member-removal RPCs now use SECURITY INVOKER and RLS. Private-schema helpers expose only the caller's own tenant role and verified-email boolean.
- Invitations use 256-bit random tokens; only SHA-256 hashes are stored. Acceptance requires a verified email match, and invitation/member changes create database-triggered audit events.
- `tenant-admin.html` is a mobile-first company access console. It supports workspace creation, private invite-link sharing, team roles, revocation, and audit viewing. Email delivery is not yet integrated; admins share the one-time link manually.
- Tenant creator bootstrap stays SECURITY INVOKER: the creator can read the just-created tenant row long enough to create the initial owner membership.

## Not yet verified / not implemented

- Live Supabase migration application and structural security verification are complete on the dedicated development project. Full Auth lifecycle tests and application-level tenant-isolation E2E tests remain outstanding. Authenticated multi-account runtime verification has not yet been completed; invitation flow has source/CI and database-policy verification but has not yet been exercised with real separate employee accounts.
- Configure and securely back up `OPS_PILOT_DATA_ENCRYPTION_KEY` in the deployment environment; verify encryption/decryption against the actual database.
- Live OpenAI provider run and cost/usage limits.
- Real Gmail/Outlook, ads-platform, or CRM connectors. The current specialists work only on user-supplied context.
- GitHub Actions desktop/mobile browser tests pass. Full application-level approval/audit lifecycle integration tests against the deployed API remain outstanding.
- Independent security/privacy review, monitoring, backups, and recovery checks.

The branch is still draft-only. Do not merge or deploy until all release gates are evidenced and explicit production authorization is provided.


## Approval proposal confidentiality

- Approval payloads are encrypted with the same server-only AES-256-GCM key used for specialist run history.
- The approval API returns the decrypted proposal only through the authenticated owner-scoped path, alongside the SHA-256 fingerprint.
- Approval creation and listing fail closed if the encryption key is unavailable. Legacy rows created before encrypted payload storage retain a NULL ciphertext and cannot be reconstructed from their hash.
- Migration `20261224180000_ops_pilot_encrypted_approval_payloads.sql` adds the encrypted payload column and validates its envelope format.


## Dedicated development database verification

- Project `ops-pilot-official` (`smmwxcqxgcpmoaivzafz`), Mumbai (`ap-south-1`); created on the zero-cost project quote.
- All thirty-two OpsPilot migrations, including the database-derived incident resolution actor guard, are recorded as applied to the dedicated development project.
- Tenant and operational tables have RLS and FORCE RLS enabled. Legacy rows remain owner-only; non-null tenant rows use membership-based policies. Connector records contain metadata only, not secrets.
- `anon` has no table privileges. Authenticated users can update only the approval decision columns; owner and payload-hash columns are not updateable. Audit rows cannot be inserted, updated, deleted, or truncated by authenticated users.
- The audit trigger is in the non-exposed `private` schema and cannot be executed directly by `anon` or `authenticated`.
- Transactional SQL smoke test confirmed an approval creates an audit event and a second owner sees zero approval/audit rows; test rows were rolled back.
- Supabase security and health advisors returned no findings. Performance advisor's unused-index notices are informational on a fresh database with no workload.
- GitHub Actions push and pull-request workflows passed, including desktop/mobile browser tests. PR #10 remains Draft and targets `feature/ops-pilot-integrated`; no merge to `main` or production deployment occurred.


## Incident registry implementation on enterprise operations branch

- Added a tenant-scoped incident registry migration at `20261226001000_ops_pilot_incident_registry.sql`. It applies FORCE RLS, member read access, operator/admin/owner write access, and a tenant-scoped idempotency key.
- Added `api/ops-incidents.js` for authenticated tenant-scoped listing, creation, and optimistic status transitions. Creation requires explicit customer consent; membership, active tenant status, and operator role are checked server-side.
- Added `ops_pilot_incident_events`, a separate append-only tenant-scoped audit trail populated by a private database trigger, plus a read-only audit API and workspace timeline.
- Applied the incident registry, incident audit, and foreign-key index migrations to the dedicated development project; verified both tables have FORCE RLS, expected grants/policies, private trigger execution denied to client roles, and indexed new foreign keys. Security Advisor returned no security findings; remaining linter notices are pre-existing tenant-invitation/membership policy overlaps and unused indexes on a fresh database.
- Added `api/core/incident-lifecycle.js` for validated incident states, safety escalation, and customer-attested resolution evidence. P0/P1 incidents require human confirmation; machine and external actions remain disabled.
- Added smoke coverage in `tests/ops-incidents-api-smoke.cjs` and included it in the website CI workflow.
- The migration is committed but has not been applied to any database in this work. Runtime, authenticated multi-user, and end-to-end checks remain required before claiming completion.


## Incident Lifecycle hardening
- Added persisted P0/P1 human acknowledgement (timestamp and authenticated confirmer) with a database CHECK constraint; audit-event foreign keys now use RESTRICT so incident/audit history cannot be deleted through tenant or incident cascades.
- Verified the fourth incident migration against the development database: confirmation columns, P0/P1 resolution constraint, audit-retention foreign keys, and narrow authenticated update grants. No pre-existing P0/P1 resolved/closed rows needed backfill.
- Latest GitHub Actions push and pull-request runs both passed, including static validation, JavaScript syntax, and desktop/mobile Playwright tests.