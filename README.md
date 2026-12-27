# NOVA Agent Studio and OpsPilot

This repository contains NOVA Agent Studio foundations and the isolated OpsPilot Enterprise development branch. The OpsPilot branch is not a production service and must not be represented as ready for sale.

## Branch and release safety

- OpsPilot Enterprise's incident/security foundation was merged to `main` by PR #10; the premium black-and-gold interface was merged by PR #11.
- Current `main` HEAD: `19c2bec79b97d41b15d0710b0c6ba121a0c28415` (PR #10 merge commit).
- Current integration PR: [PR #12 — OpsPilot Gemini API integration](https://github.com/s85960833-byte/Nova-AI/pull/12), on `feature/opspilot-gemini-api`. The branch is ahead of `main` with no behind commits; PR #12 remains open and unmerged.
- Latest application-logic snapshot: `13f9875fbd07e7f0d45a3cd8ace3866f94e6f981`; current PR #12 branch head: `cec56fcd29ed839d0ce872d4b3ddca34bbb457c0`. The branch adds the idempotent Google-connection FORCE RLS migration and release documentation. Latest PR Website CI `52098993569` and PostgreSQL security regression `52098993540` PASS; latest push runs `52098990771` and `52098990758` also PASS.
- Latest Preview deployment: `dpl_zBdPacKp5BfpxHo2ssaTY6fFwx52`, READY from PR #12 head `cec56fcd`: https://nova-agent-studio-a7n12ju5j-shreyansh-a9b6.vercel.app. Preview SSO remains enabled; authenticated app acceptance has not been completed.
- Latest Vercel Production-target deployment: `dpl_6dpsZqZrCwfyDc2JvqioaBFEdf3a`, from older `main` commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`. It predates current `main` HEAD, so Production is not running the current merged source. Do not promote or deploy while release gates remain open.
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

## OpsPilot development and production environments

- Development Supabase project: `ops-pilot-official` (`smmwxcqxgcpmoaivzafz`), Mumbai, `ACTIVE_HEALTHY`; 33 migrations recorded. All 11 OpsPilot public tables have both RLS and FORCE RLS enabled. The `anon` role has no table grants. Security and Health Advisors returned no findings.
- Production Supabase project: `opspilot-production` (`snnwcnfhajxqtbpwrixa`), Mumbai, `ACTIVE_HEALTHY`; 34 migrations recorded, including production RLS/FK hardening and Google-connection FORCE RLS. All 11 OpsPilot public tables have RLS and FORCE RLS enabled; `anon` has no table grants. Production Security and Health Advisors returned no findings. No operational OpsPilot rows were present at the verification snapshot.
- Latest PR #12 Preview deployment: `dpl_zBdPacKp5BfpxHo2ssaTY6fFwx52`, READY from commit `cec56fcd`: https://nova-agent-studio-a7n12ju5j-shreyansh-a9b6.vercel.app. Preview SSO remains enabled; authenticated acceptance has not been completed.
- Vercel Production-target deployment remains on older commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`, before current `main` HEAD `19c2bec`. No production deployment or promotion has been performed.
- Vercel Preview and Production each have a separate CSPRNG-generated 32-byte AES-256-GCM `OPS_PILOT_DATA_ENCRYPTION_KEY`, saved as a sensitive server-side variable. The values were rotated on 27 Dec 2026 before operational data existed; Vercel metadata intentionally hides them. The variables were rotated before any operational data existed; secret values are not exposed in deployment metadata. `GEMINI_API_KEY` entries exist for Preview and Production, but their values could not be verified in this audit. `NOVA_SUPABASE_URL` and publishable-key entries are present for the dedicated Preview and Production databases. Runtime loading and authenticated encryption/decryption acceptance remain unverified.
- No `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, or `GOOGLE_OAUTH_REDIRECT_URI` entries were found in the Vercel project environment metadata. Gmail OAuth remains unconfigured. Gmail OAuth remains unconfigured.

These results establish source, smoke-test, browser-test, and database-structure/security status only. They are not authenticated customer acceptance, a penetration test, a backup/restore drill, or production-readiness certification.

## Server-side configuration

OpsPilot specialist execution supports providers implementing the OpenAI-compatible Chat Completions protocol. It does not require an OpenAI account or `OPENAI_API_KEY`.

Configure these values only in the protected Vercel environment when the selected provider and release plan are confirmed:

- `OPS_PILOT_MODEL_BASE_URL`: HTTPS provider API base URL.
- `OPS_PILOT_MODEL_NAME`: exact model identifier.
- `OPS_PILOT_MODEL_API_KEY`: provider-issued secret; server-side only.
- `OPS_PILOT_DATA_ENCRYPTION_KEY`: 32-byte base64url key; server-side only.
- `NOVA_SUPABASE_URL` and `NOVA_SUPABASE_ANON_KEY`: legacy variable names used by the OpsPilot server-side auth/data layer. Preview must point to the dedicated `ops-pilot-official` project; Production must point to the separate `opspilot-production` project. Use only the project's publishable/anon key, never a service-role key. The separate NOVA Agent Studio backend still requires its own isolated project and configuration.

Never paste credentials into source files, GitHub issues, chat messages, or browser code. The provider key is intentionally a final configuration step. Providers using a different API protocol require a separately reviewed adapter.

## Validation commands

Run the focused source checks in a Node.js environment:

```bash
node tests/api-smoke.cjs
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
