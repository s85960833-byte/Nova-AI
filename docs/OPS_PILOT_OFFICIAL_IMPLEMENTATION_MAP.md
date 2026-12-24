# Ops Pilot Official — implementation map

## Scope

Ops Pilot Official is one platform with three separate specialist agents:

1. **OpsPilot** — operations and email monitoring.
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
- Two additive Supabase migrations define owner-scoped approval/audit records and specialist run history. They are committed but not applied.
- `ops-pilot.html` provides the combined three-specialist workspace and shared controls.
- CI now includes specialist runtime tests and workspace source checks.
- Specialist run inputs and outputs are encrypted at rest with AES-256-GCM; the key is server-only and the API fails closed when it is absent or malformed.
- The audit trigger is isolated in a non-exposed `private` schema, and audit rows cascade with approval/account deletion.
- CI includes encryption round-trip/tamper tests and source assertions for the new migrations.

## Not yet verified / not implemented

- Live Supabase migration application, RLS verification, auth lifecycle, and tenant-isolation E2E tests.
- Configure and securely back up `OPS_PILOT_DATA_ENCRYPTION_KEY` in the deployment environment; verify encryption/decryption against the actual database.
- Live OpenAI provider run and cost/usage limits.
- Real Gmail/Outlook, ads-platform, or CRM connectors. The current specialists work only on user-supplied context.
- Browser E2E pass for the new workspace and full approval/audit lifecycle integration tests.
- Independent security/privacy review, monitoring, backups, and recovery checks.

The branch is still draft-only. Do not merge or deploy until all release gates are evidenced and explicit production authorization is provided.


## Approval proposal confidentiality

- Approval payloads are encrypted with the same server-only AES-256-GCM key used for specialist run history.
- The approval API returns the decrypted proposal only through the authenticated owner-scoped path, alongside the SHA-256 fingerprint.
- Approval creation and listing fail closed if the encryption key is unavailable. Legacy rows created before encrypted payload storage retain a NULL ciphertext and cannot be reconstructed from their hash.
- Migration `20261224180000_ops_pilot_encrypted_approval_payloads.sql` adds the encrypted payload column and validates its envelope format.
