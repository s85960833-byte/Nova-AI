> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
# OpsPilot customer-owned deployment (Docker)

**Status — 30 December 2026:** PR #21 remains Draft/open/unmerged. Render `opspilot-official` is LIVE on feature-branch candidate `855c3bf1a402d555d71a2365c183d22b4fad9283`. On this exact candidate, Website CI push run #1461 and PR run #1462 passed; PostgreSQL security regression run #600 passed. Website CI includes desktop/mobile browser tests, clean 38-migration install, the 35+5 Production-ledger rehearsal, disposable PostgreSQL 17 dump/restore verification with synthetic Unicode data, Docker smoke, and SPDX SBOM archive. Code-level auth token-pair binding and upstream redirect protections are tested. Real hosted Auth/SMTP, Gemini/Nylas, Production backup/restore, physical Android, buyer-owned installation, independent security/legal review and pilot acceptance remain unverified. Release HOLD.
**Scope:** Deploy the existing OpsPilot application on a buyer-controlled Docker host while using a buyer-owned Supabase project and Gemini API account.

## Latest CI and Render Preview boundary

The current Website CI workflow builds the customer-owned Docker image, starts it with synthetic placeholder configuration, smoke-tests health/auth/routing, and generates an SPDX 2.3 SBOM for that exact image. Latest verified runs: push Website #1461 and PR Website #1462 are SUCCESS; PostgreSQL security regression #600 is SUCCESS. CI includes the disposable PostgreSQL 17 archive/restore rehearsal. The exact candidate SBOM artifact is `opspilot-image-sbom-855c3bf1a402d555d71a2365c183d22b4fad9283` (artifact SHA-256 `eba3d6e8fd328bc313707b679bcd3d3d3b5db5d272675c062c38860a9a01d600`). The SBOM is a technical component inventory, not a legal licence opinion, vulnerability scan or proof of exclusive ownership. See PR #21 for the current checks and artifact.

The connected Render service `opspilot-official` (`https://opspilot-official.onrender.com`) auto-deploys the `feature/opspilot-device-local-workspaces` branch. This is a development/preview candidate, not an approved customer Production release.

The Render app-side callback map is configured for `https://opspilot-official.onrender.com/ops-pilot.html`. The Supabase hosted Auth Redirect URL allow-list, Custom SMTP settings, actual inbox delivery and complete hosted sign-in session remain owner-controlled and unverified. Nylas grant owner matching and signed-in mailbox read remain unverified. CI does not exercise a buyer-controlled host, live authenticated Gemini inference, a real customer Supabase user or a real reverse-proxy/TLS setup.

## What this package provides

- A Node.js 26 LTS runtime for the existing API handlers and an explicit allow-list of public website files.
- Docker image and Compose definition.
- Runtime security headers, API route rewrites, and a smoke test for fail-closed authentication and private-file denial.
- Environment template with no credentials.

This is not a fully offline bundle. The current app requires a reachable Supabase project for sign-in identity and run-quota metadata, and a Gemini Developer API key for model inference. Company workspace, incident, approval/sign-off, audit-note and specialist-run history are encrypted in the browser/device-local vault; they do not sync across devices. Specialist prompts/context leave the device when the user runs an agent. Optional Nylas inbox preview is read-only. This package does not transfer third-party accounts, keys, plans, or licences.

## Prerequisites

- A customer-controlled Linux host with Docker Engine and Docker Compose plugin.
- A domain with HTTPS termination at a maintained reverse proxy or managed load balancer. Do not expose the container directly to the public internet without HTTPS.
- A customer-owned Supabase project in a region approved by the buyer.
- A customer-owned Gemini Developer API key.
- A verified sender domain and custom SMTP configuration in Supabase Auth for customer-facing sign-in emails.

## 1. Provision the buyer's Supabase project

1. Create a new Supabase project owned by the buyer. Do not reuse the developer's project or credentials.
2. Install the Supabase CLI using Supabase's official installation instructions.
3. From the repository root, link the project:

```bash
supabase link --project-ref YOUR_CUSTOMER_PROJECT_REF
```

4. Inspect the remote history without applying migrations:

```bash
supabase migration list --linked
```

5. **STOP — do not run `supabase db push` from the current flat migration directory.** The repository contains a NOVA-only core baseline and a Production-specific hardening migration that references `public.nova_agent_runs`, which is absent from an OpsPilot-only project. The Development and Production ledgers also use different recorded IDs for all 33 shared logical operations.

6. The repository now provides isolated profiles through `scripts/opspilot-migration-profile.mjs`. For a new OpsPilot-only buyer project, run `node scripts/opspilot-migration-profile.mjs stage opspilot-fresh` (38 reviewed migrations) and use the printed workdir for a read-only migration list and `db push --dry-run` against a disposable buyer-owned project. Use `nova-fresh` only for a dedicated NOVA project. For the two existing shared databases, use the `development-ledger` (38 versions) and `production-ledger` (35 versions) profiles documented in `docs/OPSPILOT_MIGRATION_LEDGER_RECONCILIATION.md`. The helper has no apply/repair command. Inspect all proposed SQL, verify managed backups and complete the disposable forward/rollback rehearsal before any separately approved apply. This runbook does not currently authorize a customer database migration.
7. Run the repository's PostgreSQL security regression and tenant-isolation tests against a disposable test database before enabling customer use. Do not run synthetic destructive tests against a customer's live operational data.
8. In Supabase Auth, configure the buyer's canonical HTTPS Site URL and exact redirect allow-list entry:

`https://YOUR_DOMAIN/ops-pilot.html`

9. Configure a verified custom SMTP sender and test a real mailbox sign-in from an authorized test account. The built-in Supabase sender is not accepted as customer email delivery.

**Important:** `20261223130000_nova_agent_studio_core.sql` explicitly says it is for a dedicated NOVA Agent Studio project only. The Production-specific migration `20261227020000_ops_pilot_production_rls_and_fk_index_hardening.sql` also references the NOVA `nova_agent_runs` table. Do not apply the whole folder to an OpsPilot-only project. Do not edit Supabase's internal migration history tables manually.

## Preview authentication callback configuration

For Render preview deployments, `OPS_PILOT_AUTH_REDIRECT_URLS` may be set as a JSON object keyed by exact lowercase deployment hostnames. Example:

```json
{
  "opspilot-official.onrender.com": "https://opspilot-official.onrender.com/ops-pilot.html"
}
```

The server only uses a callback whose hostname exactly matches the request `Host`; it never trusts `Origin` or an unconfigured host. Every callback must also be added to Supabase Auth → URL Configuration → Redirect URLs. Keep the single `OPS_PILOT_AUTH_REDIRECT_URL` variable for a normal customer-owned deployment with one canonical HTTPS hostname. A host-map environment value is deployment configuration; it is not itself a secret.

The Render app-side callback map is configured, but the Supabase hosted Auth Redirect URL allow-list, Custom SMTP settings, actual inbox delivery and full sign-in session remain owner-controlled and unverified. The presence of a Render map alone does not send or verify emails.

## 2. Prepare runtime secrets

Copy the template and edit it on the buyer's host:

```bash
cp .env.example .env
```

Generate a fresh encryption key on the buyer's machine:

```bash
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url') + '\\n')"
```

Set the values in `.env`:

- `NOVA_SUPABASE_URL`: buyer's Supabase project URL.
- `NOVA_SUPABASE_ANON_KEY`: buyer's publishable/anon key only; never use a service-role key.
- `OPS_PILOT_DATA_ENCRYPTION_KEY`: fresh 32-byte base64url key generated above.
- `GEMINI_API_KEY`: buyer's Gemini Developer API key.
- `GEMINI_MODEL`: model ID enabled for the buyer's account; default template is `gemini-helium`.
- `OPS_PILOT_AUTH_REDIRECT_URL`: exact canonical HTTPS callback URL, ending in `/ops-pilot.html`.

Keep `.env` out of Git, images, issue trackers, email, and chat. Back up the encryption key securely and separately. Losing it can make encrypted run history unrecoverable. Rotate it only with a reviewed re-encryption/migration plan.

## 3. Build and run

```bash
docker compose build --no-cache
docker compose up -d
docker compose ps
docker compose logs --tail=100 opspilot
```

The container listens on port 3000. Publish it only behind the buyer's HTTPS reverse proxy. The Compose definition runs as the unprivileged Node user, drops Linux capabilities, uses a read-only root filesystem, and has a small no-exec temporary filesystem.

The reverse proxy must terminate TLS, preserve the original `Host`, and overwrite (not blindly pass through client-supplied) `X-Forwarded-Host` and `X-Forwarded-Proto` headers. The app's same-origin guard uses the forwarded host when present. Apply request-size limits and per-IP rate limits at the proxy/WAF, and do not expose the container port publicly. Restrict administrative access to the buyer's approved users.

Check runtime readiness:

```bash
curl --fail https://YOUR_DOMAIN/api/health
```

A healthy configuration response is not a substitute for a real sign-in, authenticated Gemini request, tenant-isolation test, or customer acceptance.

## 4. Required acceptance before live use

- Complete a real sign-up, mailbox confirmation, sign-in, sign-out, and session-expiry test.
- Run authenticated Gemini requests for all three specialists using non-sensitive test data.
- Confirm encrypted run history can be read only by its owner and authorized tenant members.
- Use two separate test companies to verify tenant isolation through the browser UI and API.
- Verify incident lifecycle, approvals, audit events, invitations, role changes, and revocation.
- Inspect hosting and application logs for secrets, tokens, prompts, and customer data.
- Verify Supabase backups, perform an isolated restore drill, and record recovery steps.
- Configure an external uptime monitor, alert destination, and named alert owner.
- Test on a physical Android device and a desktop browser.
- Obtain independent security/privacy review and buyer sign-off.

## 5. Current limitations

- The current self-host adapter has passed GitHub CI Docker build/runtime smoke tests; it has not passed a clean installation in a customer-owned environment.
- Supabase and Gemini remain external dependencies; this is not an offline or all-in-one Docker image.
- Supabase migrations and Auth/SMTP configuration are buyer-operated steps; they have not been executed for a new customer tenant.
- A custom SMTP sender, authenticated customer acceptance, and live Gemini acceptance remain outstanding.
- Google OAuth/Gmail is excluded from the current work pass and must not be represented as included.
- Company workspace, incident, approval/sign-off, audit-note and specialist-run history are encrypted in a browser/device-local vault. They do not sync across devices and are not hosted as a shared SaaS workspace. Supabase handles sign-in identity and run-quota metadata. Specialist prompts/context are sent to the configured model provider when the user starts a run; Nylas inbox preview is optional and read-only. The product is not zero-egress.
- Render's connected service deploys a feature branch, not `main`. Do not merge PR #21 or describe this candidate as customer Production solely because the container build passes.

## 6. Buyout packaging

The buyer should receive the exact reviewed source tag/commit, full migration history, Docker files, environment template, operator and recovery documentation, software bill of materials, dependency licence inventory, security/privacy evidence, and a successful customer-specific acceptance report. Third-party services and open-source dependencies remain governed by their own terms.

This guide is a technical deployment draft, not a certificate of production readiness or a legal IP assignment.


## 7. PostgreSQL backup and restore

See `docs/OPSPILOT_POSTGRES_BACKUP_RESTORE_RUNBOOK.md` for the owner-operated Supabase CLI backup procedure, protected storage requirements and isolated restore steps. Website CI now includes a synthetic PostgreSQL 17 archive/restore rehearsal; it is not a real Production backup, not a managed Supabase backup, and not proof that Auth/Storage objects or project settings were copied.

## 8. Current verification boundary

- Encrypted local-vault export/import has automated Chromium and unit-level restore coverage. Physical Android IndexedDB eviction and recovery remain unverified.
- PostgreSQL 17 CI proves migration replay and a generic archive/restore into a separate disposable database. It does not back up or restore the connected Production project.
- PR #21 remains Draft and unmerged; `main` is the production release branch and had no enforced ruleset at the latest check.
- Actual live Auth, SMTP delivery, Gemini inference and Nylas mailbox tests require real authenticated sessions and valid customer-owned provider credentials.
