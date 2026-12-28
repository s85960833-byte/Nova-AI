# NOVA Agent Studio and OpsPilot

This repository contains NOVA Agent Studio foundations and the isolated OpsPilot Enterprise development branch. The OpsPilot branch is not a production service and must not be represented as ready for sale.

## Branch and release safety

- OpsPilot work is isolated on `feature/opspilot-enterprise-operations`.
- The open pull request is [PR #10](https://github.com/s85960833-byte/Nova-AI/pull/10), targeting `main`, Ready for review, and not yet merged.
- `main` has been merged into this feature branch without rewriting history. Current comparison: 394 commits ahead, 0 behind `main`; GitHub reports the PR mergeable.
- Latest merged-candidate verification: Website checks run 711 (PR) PASS and run 710 (push) PASS; PostgreSQL security regression run 110 (push) PASS.
- Production `main` and production deployment remain untouched. Merge readiness does not imply production release approval.
- No provider API key is committed or requested in source code.

## NOVA Agent Studio

- `index.html`: responsive bilingual landing page.
- `builder.html`: browser-local workflow specification preview; it does not run an AI model.
- `studio.html`: account and agent workspace; it remains gated until the NOVA backend is configured.
- `api/`: serverless API entry points.
- `server/api/`: shared authentication, validation, encryption, policy, and runtime modules.

The NOVA Agent Studio core requires its own dedicated Supabase project and its own provider configuration. Do not point it at the OpsPilot development database. Its account lifecycle, provider execution, and production configuration have not been certified by the OpsPilot CI results.

## OpsPilot Enterprise scope

OpsPilot is an asset and service operations workspace, not an inbox-monitoring product. The feature branch includes:

- Specialist runtimes for asset/service operations, marketing analysis, and revenue-operations analysis.
- Tenant registry, invitation and membership administration, active-tenant checks, and tenant-scoped data access.
- Incident intake and lifecycle APIs, incident audit history, and human-confirmation requirements.
- Approval records, append-only audit events, encrypted specialist run history, and per-owner model usage quotas.
- Mobile-first workspace and fictional-data walkthrough.
- Deterministic fail-closed policies for P0/P1, safety-critical, OT/control, and unknown-context incidents.

The runtime is recommendation-only. It does not control machines, PLCs, SCADA, robots, alarms, interlocks, or physical repairs. It does not send email, publish campaigns, or write to CRM systems. Resolution evidence is operator/customer attestation unless a future verified connector provides independent evidence.

## OpsPilot development environment

- Supabase project: `ops-pilot-official` (`smmwxcqxgcpmoaivzafz`), Mumbai region.
- 32 migrations are recorded in the dedicated development project (verified against the live development project's migration history on 2026-12-27).
- Latest completed GitHub Actions verification on merged candidate commit `d4605ee8a01aff399c33cfc2efaeff63d290940a`: PR Website checks run 709 PASS and push Website checks run 708 PASS (source/security-header validation, JavaScript syntax, API/auth/OAuth/encryption/model-provider/tenant/incident/specialist smoke suites, and desktop/mobile Playwright tests); PostgreSQL security regression run 109 PASS (all 18 SQL security assertions plus rollback-only tenant-isolation transaction suite).
- Latest Supabase Security and Health Advisor checks returned zero findings. The Performance Advisor has informational unused-index observations; do not remove indexes without representative workload and query-plan evidence.
- The latest READY staging deployment still points to earlier code commit `cca114ca06dc28f5162fee06d12792b043a58572`: `dpl_4MN7tgufkwqTEjijQPum9XjZ5KAL`, URL `https://nova-agent-studio-7ci1dqpzj-shreyansh-a9b6.vercel.app`. The merged candidate has not been deployed to staging; the current Vercel integration returned 403 for deployment/environment reads. A fresh 256-bit `OPS_PILOT_DATA_ENCRYPTION_KEY` is configured as a sensitive Preview-only variable (not Production); dedicated Supabase URL and publishable key are also Preview-only. Preview SSO remains enabled, so authenticated API acceptance is not verified. Provider base URL, model name, and provider API key remain unconfigured.

These results establish source, smoke-test, browser-test, and development-database regression status only. They are not a penetration test, customer acceptance test, or production-readiness certification.

## Server-side configuration

OpsPilot specialist execution supports providers implementing the OpenAI-compatible Chat Completions protocol. It does not require an OpenAI account or `OPENAI_API_KEY`.

Configure these values only in the protected Vercel environment when the selected provider and release plan are confirmed:

- `OPS_PILOT_MODEL_BASE_URL`: HTTPS provider API base URL.
- `OPS_PILOT_MODEL_NAME`: exact model identifier.
- `OPS_PILOT_MODEL_API_KEY`: provider-issued secret; server-side only.
- `OPS_PILOT_DATA_ENCRYPTION_KEY`: 32-byte base64url key; server-side only.
- `NOVA_SUPABASE_URL` and `NOVA_SUPABASE_ANON_KEY`: only if enabling the separate NOVA Agent Studio backend against its own dedicated database.

Never paste credentials into source files, GitHub issues, chat messages, or browser code. The provider key is intentionally a final configuration step. Providers using a different API protocol require a separately reviewed adapter.

## Validation commands

Run the focused source checks in a Node.js environment:

```bash
node tests/api-smoke.cjs
node tests/ops-pilot-magic-link-auth-smoke.cjs
node tests/ops-pilot-official-smoke.cjs
node tests/ops-pilot-api-smoke.cjs
node tests/specialist-runtime-smoke.cjs
node tests/enterprise-ops-security-smoke.cjs
node tests/incident-lifecycle-smoke.cjs
node tests/ops-incidents-api-smoke.cjs
node tests/ops-incidents-api-runtime-smoke.cjs
node tests/tenant-registry-foundation-smoke.cjs
node tests/tenant-api-smoke.cjs
node tests/tenant-invitations-smoke.cjs
node tests/operational-tenant-isolation-smoke.cjs
node tests/tenant-active-access-smoke.cjs
```

GitHub Actions also validates source structure, JavaScript syntax, and desktop/mobile browser behavior. The PostgreSQL workflow runs security assertions and rollback-only tenant-isolation tests against the dedicated development database.

## Release gates — still required

1. Obtain customer-approved API specifications, test tenants, scopes, credentials, and data-processing authorization for each real SaaS/OT/IoT connector.
2. Implement and verify each connector against its vendor/customer sandbox; do not simulate a live connector as if it were connected.
3. Design, sign, deploy, and independently review any customer-controlled edge gateway before collecting customer telemetry.
4. Define telemetry schemas, freshness/quality rules, idempotency, retention, tenant boundaries, and failure handling with the customer.
5. Connect notification delivery and technician/manager assignment only after delivery channels, identity, escalation rules, and customer consent are supplied.
6. Run authenticated end-to-end tests in the protected Preview using authorized test accounts.
7. Complete independent penetration testing and privacy/compliance review.
8. Configure monitoring, alert ownership, backup and restore drills, incident response, and load/capacity tests.
9. Complete customer acceptance against real authorized systems.
10. Complete provider and encryption-key configuration in the final release environment, then run final regression and operational verification.
11. Obtain explicit release approval before merging or deploying production.

Some gates depend on customer-owned systems, credentials, legal approvals, and independent reviewers. They cannot be truthfully marked complete using repository-only changes or synthetic fixtures.

## Security and privacy

- Use least-privilege customer credentials and explicit admin consent.
- Keep provider credentials and encryption keys in encrypted server-side environment variables.
- Revoke connector access promptly when a customer disconnects.
- Treat unknown, stale, user-asserted, or untrusted evidence as unverified.
- Require qualified human review for safety-critical and high-severity incidents.
- Never enable autonomous control of operational technology through this product.
