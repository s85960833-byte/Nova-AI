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
- The Dockerfile pins Node 26 Alpine to digest `sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33`. On current PR #13 head `b0bae27a5cff6f9ecda1dfe120348f37db5e7257`, Website checks `52144473612` and PostgreSQL security regression `52144473611` both passed. The Website workflow includes a clean Docker image build and synthetic self-host runtime smoke test. The final image's Alpine package list and licence metadata still need to be captured using a machine-readable SBOM tool.
- CI downloads Playwright 1.56.1 into a temporary workflow directory for browser tests. It is not included in the customer runtime image.

## External services required by the current implementation

| Service | Customer must supply | Transferable in a source buyout? |
|---|---|---|
| Supabase Auth + Postgres | Buyer's own project, URL, publishable/anon key, SMTP and database plan | No. Account, subscription and service terms belong to the buyer |
| Gemini Developer API | Buyer's own API key and enabled model | No. API key, quota and provider terms belong to the buyer |
| Docker host / HTTPS reverse proxy | Buyer's own compute, domain, TLS and ingress controls | No. Infrastructure accounts are buyer-owned |
| Google OAuth / Gmail | Excluded from this work pass | Not included or represented as working |

## Latest engineering verification — 27 December 2026

- The Website CI workflow now builds the exact customer-owned Docker image, smoke-tests it, generates an SPDX JSON SBOM from the image (including detected OS/runtime packages), and archives the SBOM as a 30-day GitHub Actions artifact. The SBOM-enabled run is still undergoing verification.
- The SBOM artifact is an engineering component inventory, not a final legal licence opinion, source authorship statement, or transfer-of-rights document. It must be reviewed alongside the asset/font/icon/source provenance inventory before buyer handover.
- Latest Preview live checks confirm homepage, builder, public demo and email-only workspace HTTP 200; protected workspace APIs reject anonymous calls with 401. Health reports database, model and encryption configuration present, which does not prove live authenticated Gemini operation.
- Both Supabase projects pass read-only RLS verification: all 11 OpsPilot tables have RLS + FORCE RLS; `anon` has no SELECT/INSERT/UPDATE/DELETE privileges. Rollback-only security and tenant-isolation suites passed in both projects, with no test fixtures persisted.
- Schema fingerprints match for 109 columns, 32 policies, 87 constraints, 5 triggers and 41 indexes. The only function hash mismatch is formatting/whitespace in the quota function; its executable logic is the same. Environment migration ledgers remain distinct and still need controlled CLI reconciliation.
- Development has one Auth advisor warning: `auth_leaked_password_protection` disabled. Supabase documents this setting as Pro+; the connected org is on Free. OpsPilot uses passwordless OTP rather than password sign-in. This is disclosed, not marked remediated.
- Secret values were not decrypted; environment-variable entries alone do not confirm valid provider credentials or successful authenticated Gemini execution.
- Buyer-host installation, authenticated two-company acceptance, backup/restore, physical Android, independent security/privacy review, main branch protection, customer SMTP/real mailbox, final licence/rights review and legal title evidence remain outstanding.

## Required before final buyout

1. Generate a machine-readable SBOM from the exact release image (including Alpine packages) and archive it with the release tag.
2. Verify all bundled images, fonts, icons, snippets, code and documentation have clear provenance and licence compatibility.
3. Add or confirm a repository licence/ownership notice only after a qualified adult/legal reviewer verifies the actual authorship and rights chain. Do not add a permissive open-source licence as a shortcut.
4. Obtain a written IP schedule and assignment document reviewed and handled by an authorized adult/legal representative.
5. Confirm that no secrets, private customer data, developer-owned service credentials, or account identifiers are present in the delivered source and image.
6. Attach the exact source commit, image digest, migration checksums, SBOM, test report and customer acceptance record to the buyer handover.

**Important:** This inventory is not a legal opinion, not proof of exclusive ownership, and not a completed third-party licence audit. A full buyout must explicitly exclude third-party services, accounts, keys, and components that cannot lawfully be assigned.
