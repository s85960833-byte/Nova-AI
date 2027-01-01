# OpsPilot Official — Public Release Status

**Rechecked:** 2 January 2027 (Asia/Kolkata)  
**Decision:** **NOT READY FOR PAID CUSTOMER DELIVERY** (not ready for paid customer pitch).

## 1. Product model and public surface

OpsPilot Official is a custom AI-agent development service. The public website is a marketing and synthetic-demo showcase only. It does not provide shared public agent execution, public customer workspaces, model inference, email/CRM integrations or external actions.

The factory simulator uses fictional, browser-side data and deterministic sample workflows. It is not connected to a live factory, PLC/SCADA, CMMS or customer telemetry. It is not a safety, predictive-maintenance or production operations system.

## 2. Render deployment and CI evidence

- Render service: `opspilot-official` — `https://opspilot-official.onrender.com/`
- Service ID: `srv-dcpr76kipgvc73bnsg7g`
- Configured branch: `feature/opspilot-device-local-workspaces`
- Latest deployment recorded **Live** during this verification: `dep-dcrvbkfhf2fs73fklv4g`
- Verified feature-branch code commit: `29d4b7be559fb0b2d502c013b520a9604027c59d`
- Website checks #1571 — **PASS** on this exact code commit.
- OpsPilot PostgreSQL security regression #660 — **PASS** on this exact code commit.
- Website CI passed both environment-specific migration rehearsals, backup/restore, the Gemini adapter tests for all three specialist runners, desktop/mobile browser tests, the customer-owned Docker smoke test, and SPDX SBOM generation/archive.
- Render service environment-variable inventory: `keys: []`. This is intentional for the public showcase: customer-specific model and SMTP credentials belong in each buyer's own secret manager, not the public Render website. The inventory excludes linked environment groups.

## 3. Supabase Development / Production parity

Live SQL checks confirm the same OpsPilot SQL schema fingerprints in both environments:

- 12 OpsPilot tables
- 116 columns
- 30 RLS policies
- 47 indexes
- 20 OpsPilot functions
- 5 triggers
- 95 constraints

Table, column, policy, index, trigger and constraint fingerprints match. All 20 function definitions match after whitespace normalization; the quota function differed only in formatting.

All 12 OpsPilot public tables in both environments have RLS and FORCE RLS enabled. The `anon` role has no table-level SELECT, INSERT, UPDATE or DELETE privileges on those tables. Production Supabase security issues at warning severity returned none, and the security advisor returned no lints.

### Migration-history reconciliation — exact version mapping; no repair indicated

The read-only Supabase migration API returned:
- Development: 38 unique migration versions.
- Production: 45 unique migration versions.

The repository's environment-specific profiles were compared against every returned version:
- Development profile: **38/38 exact timestamp matches**.
- Production profile: **45/45 exact timestamp matches**.

Production's additional entries reflect its NOVA baseline, Production-only hardening and later approval-boundary work. Supabase CLI compares migration timestamps rather than recorded names, so differing names alone do not justify repairing the remote ledger. The 45-entry Production profile also passed a disposable PostgreSQL 17 replay in Website CI #1571.

**No remote migration repair was run and no remote history row was changed.** This evidence indicates no repair is currently required. A standalone authenticated CLI `supabase migration list --remote` check was not run because the CLI/authenticated session was not available. Do not run `supabase db push` as a substitute. See `docs/OPSPILOT_REMAINING_GATES_2027-01-02.md` for the exact read-only reconciliation and safe commands.

## 4. Development Auth setting

Development still reports `auth_leaked_password_protection` disabled. The connected Supabase organization is on the **Free** plan; Supabase documents this control as Pro-plan-and-above. The warning remains on the legacy Development Auth project, but it is **not a release gate for the current public showcase**, which has no public login/account system. No paid plan upgrade was made. If a future customer scope adds password-based Auth, configure the appropriate plan/security controls in that customer's own project. See [Supabase password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

## 5. Agents and real model integration

The Operations, Marketing and RevOps specialist modules remain customer-owned engineering prototypes. A native Gemini REST provider has now been implemented alongside the OpenAI-compatible adapter, with HTTPS-only requests, the server-side `x-goog-api-key` header, redirect rejection, output bounds and timeout handling. Website CI #1571 passed the synthetic Gemini adapter/integration tests across all three runners.

They are **not** three production-ready agents. A real authenticated Gemini request has not been made because no approved customer-owned API key/model has been supplied. A live synthetic smoke script and manual-only GitHub workflow are prepared; the workflow file is currently on the feature branch and GitHub requires a `workflow_dispatch` file to exist on the default branch before the Actions UI can dispatch it. No provider credential is configured in public Render. Customer connectors, a buyer-owned runtime and customer UAT also remain missing.

## 6. Customer, security, legal and operations gates

Still open:

- Live Gemini synthetic smoke using a customer-owned key/model and explicit cost acknowledgement. The adapter is implemented and mock-tested, but the live call has not been run.
- Customer-specific scope, approved connectors, end-to-end UAT and signed acceptance for each agent.
- GitHub `main` branch protection and required checks: the branch API currently reports `protected: false`, and the repository ruleset list is empty. The connected integration has no branch-protection write action; the repository owner must enable protection and required checks in GitHub settings.
- Physical Android handset acceptance; Playwright 375px emulation is not a physical-device test.
- SMTP and real OTP are not applicable to the public showcase because public login/registration/OTP flows are intentionally disabled. Any future customer-specific authentication/SMTP scope must be configured and tested in that customer's own environment.
- Independent security/penetration and IP/licensing review by qualified reviewers.
- Indian legal review of privacy, terms, customer contract and IP/data-processing provisions.
- Accountant/tax review of seller identity, invoice format and applicable tax treatment.
- Verified business enquiry channel, final owner-approved INR prices and commercial terms. The website intake helper remains local-only; it does not submit or email project briefs.
- Customer-owned fresh installation, monitoring, rollback and backup/restore rehearsal.
- A real customer pilot with signed scope, permissions, deployment and UAT acceptance.

See `docs/OPSPILOT_REMAINING_GATES_2027-01-02.md` for the reconciled owner/customer gates and the distinction between legacy Supabase Auth settings and the current public product scope.

No customer, review report, credentials, price approval or signature has been fabricated.

## 7. Sales collateral and video exports

A 9-slide capability overview PPTX exists and passed slide overflow testing. It remains a draft pending owner approval.

Four local portrait MP4 files have been rendered and decode-verified:
- Brand Overview — 30 seconds
- Operations Agent teaser — 15 seconds
- Marketing Agent teaser — approximately 14 seconds
- RevOps AI Studio teaser — approximately 14 seconds

These are local caption/graphic renders, not InVideo exports or customer case studies. The connected InVideo workspace reports zero credits and does not include generation on its current plan. All videos require owner review before publication.

## 8. Pull requests and release rules

- PR #16 (public listing readiness kit) remains open, Draft and unmerged.
- SalesPilot PRs #1 and #2 remain separate projects.
- OpsPilot remains on its feature branch; do not merge to `main` or create a production release tag while the gates above remain open.
- NOVA remains separate from OpsPilot.

## Final decision

The public showcase, synthetic demo, customer-owned engineering prototype, automated CI checks, SQL schema parity and local sales collateral are prepared. **Paid customer pitch/delivery and production customer deployment are still on HOLD.** Do not claim that three production agents, a successful customer pilot, live model inference or customer acceptance exist.
