# OpsPilot Official — Remaining Gates Reconciliation

**Reconciled:** 2 January 2027 (Asia/Kolkata)  
**Latest engineering CI:** Website checks #1571 PASS; PostgreSQL security #660 PASS. Render feature-branch deployment for code commit `29d4b7be559fb0b2d502c013b520a9604027c59` is LIVE.
**Product scope:** Custom AI-agent development service. The public Render website is a showcase and deterministic demo only. Each commissioned agent is built and handed over in a customer-owned environment.

## 1. Supabase migration history — version mapping reconciled; CLI confirmation remains

The connected Supabase migration-list API returned 38 unique Development versions and 45 unique Production versions.

The repository's environment-specific migration profiles were compared against every remote version:
- Development profile: 38/38 exact timestamp matches.
- Production profile: 45/45 exact timestamp matches.
- No missing or extra versions in either mapping.

The 38-versus-45 count difference is intentional for the current environments: Production includes its NOVA baseline, Production-only hardening and the later approval-boundary migrations. Supabase CLI compares migration timestamps, not recorded migration names. A differing recorded name alone is not a reason to repair the ledger.

**No remote migration repair was run and no remote migration-history row was changed.** The current evidence does not justify deleting or inserting records. The Supabase CLI is not installed in this execution environment, and an authenticated CLI session is not available, so the final read-only CLI comparison has not been performed.

When an authenticated CLI is available, run the repository's read-only profile checks:

    node scripts/opspilot-migration-profile.mjs list development-ledger smmwxcqxgcpmoaivzafz
    node scripts/opspilot-migration-profile.mjs list production-ledger snnwcnfhajxqtbpwrixa

Only consider `supabase migration repair` if those timestamp comparisons show a real mismatch and the schema state for each disputed version has been independently verified. Do not use `supabase db push` as a substitute for history reconciliation.

## 2. Gemini provider — adapter implemented; live requests pending customer-owned credentials

The customer agent suite now supports:
- Native Gemini REST calls to the `generateContent` endpoint.
- Server-side `x-goog-api-key` header handling.
- HTTPS-only fixed Google endpoint, redirects rejected and bounded timeout.
- Bounded output-token setting exposed by the agent runner.
- Synthetic adapter/integration tests for all three specialist runners.

A manual workflow named **OpsPilot Gemini live synthetic acceptance** is prepared at `.github/workflows/opspilot-gemini-live-acceptance.yml` on the feature branch. It is manual-only, requests explicit acknowledgement of possible API usage, and sends only synthetic test data. GitHub only dispatches a `workflow_dispatch` workflow when its file exists on the default branch. Because this file is not on `main` and the feature branch is intentionally unmerged, the Actions UI cannot dispatch it yet. A local/controlled run can use `test/gemini-live-smoke.cjs` after securely loading the following owner/customer-controlled values as environment variables:
- Actions secret: `OPSPILOT_CUSTOMER_GEMINI_API_KEY`
- Actions variable: `OPSPILOT_CUSTOMER_GEMINI_MODEL`

The live workflow has not been dispatched and no real Gemini request has been made. Website CI #1571 passed the mock REST adapter and three-agent synthetic integration tests only. Do not place the key in the public Render service, source code, logs or chat. Do not merge the workflow merely to enable a live request until the code and release review is approved.

## 3. Login, OTP, SMTP and Development Auth warning — not required by current public product scope

The approved public product model deliberately excludes public customer accounts, login, password reset, magic links, OTP, mailbox access and a shared agent runtime. Public authentication routes fail closed. Therefore:
- SMTP and real OTP are **not applicable to the public showcase**.
- The Development Supabase Auth leaked-password-protection warning remains on the legacy Development project.
- The linked Supabase organization is on the Free plan; Supabase documentation states leaked-password protection is available on Pro and above.
- No paid plan upgrade was made. Do not pay to enable an unused Auth feature for a website that has no public login.

If a separately commissioned customer build later requires password-based Supabase Auth, that customer's Auth plan, password controls, SMTP sender, redirects and real OTP flow must be configured and tested within that customer's own environment.

## 4. GitHub main branch protection — owner setting required

Current GitHub read-only checks report `main` as unprotected, with required status checks disabled and no repository rulesets. The connected GitHub integration can read repository metadata but its available fetch action is GET-only and its branch-protection endpoint returns 403. No branch protection change was made.

The repository owner must enable protection for `main`, require pull requests, require the successful `Website checks` and `OpsPilot PostgreSQL security regression` statuses, and prevent force pushes/deletions. Re-read the branch protection after saving.

## 5. Three agents — automated prototype tests are not customer UAT

Operations, Marketing and RevOps can all use the same provider adapter; Website CI #1571 passed synthetic Gemini adapter/integration tests through all three runners. This proves request formatting and runner wiring against a mock fetch, not authenticated Google service access. The real smoke script makes three low-output Gemini requests using synthetic data only, once credentials and API usage approval are supplied.

Customer UAT remains **not started** because no real pilot customer, written scope, authorized customer data, approved connectors, customer-owned deployment, named UAT approver or signed acceptance has been supplied. A synthetic Gemini smoke run will not be described as customer acceptance.

## 6. Physical Android acceptance

Desktop and mobile browser automation passed, including a narrow mobile viewport. This is not a physical handset test. Physical Android acceptance remains pending until the live showcase is opened and exercised on the intended handset, and the result is recorded by the device operator.

## 7. Independent security, legal and tax review

CI checks, the PostgreSQL security suite, Docker smoke test and SBOM are engineering evidence only. They are not an independent penetration test, legal opinion, IP chain-of-title opinion or tax determination.

Still required before paid delivery:
- Independent security/privacy and penetration review by a qualified reviewer.
- Legal review of privacy/terms, customer agreement, data processing, confidentiality, liability and IP/source-code assignment.
- Accountant/tax review of seller identity, invoicing, payment records and applicable registration/tax treatment.

These reviews must be performed and signed by the appropriate independent professionals; no report or approval is fabricated here.

## 8. Customer pilot and commercial acceptance

No real customer pilot, deployment, payment, customer UAT or signed acceptance is evidenced. These remain not started until a customer chooses a scoped service, grants permissions, approves costs/data handling, participates in UAT and signs the handover/acceptance record.

## Release decision

**NOT READY FOR PAID CUSTOMER DELIVERY.** Engineering work can continue, but the external owner, customer and independent-review gates above are release conditions. No production database, paid plan, customer account, customer data or external service was changed by this reconciliation.
