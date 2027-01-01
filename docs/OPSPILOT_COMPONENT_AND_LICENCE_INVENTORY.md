> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
# OpsPilot component and licence inventory

**Status:** Preliminary source inventory; NOT a final legal SBOM.  
**Snapshot:** 27 December 2026  
**Repository:** `s85960833-byte/Nova-AI`  
**Branch:** `feature/opspilot-buyout-hardening`

## Included application components

| Component | Repository location | Current role | Licence / ownership evidence |
|---|---|---|---|
| Public web UI and workspace | Root HTML files | Landing, builder, demo, workspace, tenant admin, privacy and terms | No root `LICENSE` file is present in the checked repository tree; obtain authorship/assignment evidence before sale |
| API handlers | `api/` | Authentication, tenant, incident, approval, audit and specialist endpoints | First-party source inventory; ownership still requires legal chain-of-title review |
| Specialist agents | `agents/` | OpsPilot, Marketing and RevOps message/runtime definitions | First-party source inventory; ownership still requires legal chain-of-title review |
| Shared server modules | `server/api/` | Auth, encryption, validation, provider and tenant access logic | First-party source inventory; ownership still requires legal chain-of-title review |
| Self-host HTTP adapter | `server/self-host.js` | Node.js server for Docker deployment | Uses Node.js built-in modules only |
| Database migrations | `supabase/migrations/` | NOVA foundation and OpsPilot database schema/security | SQL source inventory; review migration history before customer installation |
| Test suite | `tests/` | Browser, API, security and PostgreSQL regression checks | Development/test-only source; not part of the runtime image |

## Direct runtime dependencies

- The checked repository tree has no root `package.json` or npm lockfile.
- The self-host adapter imports Node.js built-in modules (`node:fs/promises`, `node:path`, `node:http`); API handlers use built-in Node.js APIs including `fetch`, `crypto`, and `AbortSignal`.
- The Dockerfile pins Node 26 Alpine to digest `sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33`. A machine-readable SPDX 2.3 SBOM has since been generated from the exact image and archived by the current Website CI. The SBOM contains 165 packages and 439 relationships; it is a component inventory only and not a final licence compatibility assessment.
- CI downloads Playwright 1.56.1 into a temporary workflow directory for browser tests. It is not included in the customer runtime image.

## External services required by the current implementation

| Service | Customer must supply | Transferable in a source buyout? |
|---|---|---|
| Supabase Auth + Postgres | Buyer's own project, URL, publishable/anon key, SMTP and database plan | No. Account, subscription and service terms belong to the buyer |
| Gemini Developer API | Buyer's own API key and enabled model | No. API key, quota and provider terms belong to the buyer |
| Docker host / HTTPS reverse proxy | Buyer's own compute, domain, TLS and ingress controls | No. Infrastructure accounts are buyer-owned |
| Google OAuth / Gmail | Excluded from this work pass | Not included or represented as working |

## Latest engineering verification — 27 December 2026

- CI builds the exact customer-owned Docker image, runs the synthetic self-host runtime check, generates SPDX 2.3 SBOM and archives it as a GitHub Actions artifact. See PR #13's latest Website checks run for the exact artifact and checksum.
- The inspected image SBOM contains 165 packages and 439 relationships; Syft `1.54.0` generated it in SPDX 2.3 format. Declared licence metadata includes ISC, MIT, BlueOak-1.0.0, Apache-2.0, GPL-2.0-only and other identifiers/expressions. Every package has `licenseConcluded=NOASSERTION`, and two packages have no declared licence assertion. Legal compatibility and attribution review therefore remains open.
- A READY, SSO-protected Preview exists for the current branch. The latest deployment URL is maintained in PR #13.
- Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` is configured for exact PR #12 and PR #13 Preview hostnames. Supabase Development Auth must still allow-list both callbacks, and customer-capable SMTP remains required for actual email delivery.
- Both Supabase projects pass read-only RLS verification: all 11 OpsPilot tables have RLS + FORCE RLS; `anon` has no SELECT/INSERT/UPDATE/DELETE privileges. Rollback-only security and tenant-isolation suites also pass in both projects, leaving no synthetic fixtures behind.
- Database fingerprints match for 109 columns, 32 policies, 87 constraints, 5 triggers and 41 indexes. Fourteen OpsPilot routines were compared; one raw hash differs only due to formatting/whitespace in the quota function, whose executable logic is the same. Migration ledger versions are still distinct.
- Development has the single Auth advisor warning `auth_leaked_password_protection` disabled. Supabase documents this setting as Pro+; the connected org is on Free. OpsPilot uses passwordless OTP, not password sign-in. This is disclosed, not marked remediated.
- Secret values were not decrypted; environment-variable entries alone do not confirm valid provider credentials or successful authenticated Gemini execution.
- Buyer-host installation, authenticated two-company acceptance, backup/restore, physical Android, independent security/privacy review, main branch protection and legal title evidence remain outstanding.

## Required before final buyout

1. Generate a machine-readable SBOM from the exact release image (including Alpine packages) and archive it with the release tag.
2. Verify all bundled images, fonts, icons, snippets, code and documentation have clear provenance and licence compatibility.
3. Add or confirm a repository licence/ownership notice only after a qualified adult/legal reviewer verifies the actual authorship and rights chain. Do not add a permissive open-source licence as a shortcut.
4. Obtain a written IP schedule and assignment document reviewed and handled by an authorized adult/legal representative.
5. Confirm that no secrets, private customer data, developer-owned service credentials, or account identifiers are present in the delivered source and image.
6. Attach the exact source commit, image digest, migration checksums, SBOM, test report and customer acceptance record to the buyer handover.

**Important:** This inventory is not a legal opinion, not proof of exclusive ownership, and not a completed third-party licence audit. A full buyout must explicitly exclude third-party services, accounts, keys, and components that cannot lawfully be assigned.
