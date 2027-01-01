> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
> **CURRENT RELEASE SNAPSHOT — 29 DECEMBER 2026 — supersedes all older status snapshots below.** PR #20 `feature/opspilot-device-vault` is OPEN, Draft and unmerged at `172e0831a5937c54fe016ebc0436bb23b38e4534`. Its GitHub Actions Website checks run `52333076978` completed SUCCESS. The exact-commit Vercel Preview deployment `dpl_3pDafRKyBiDYEP5SJq6m8CjXcYm9` is READY at https://nova-agent-studio-kpr0vn0mp-shreyansh-a9b6.vercel.app. PR #18 (Vercel Hobby function-count fix) is also unmerged; its Preview is READY. PR #13 and #17 remain Draft and unmerged. No Production merge, deployment, or database migration was performed in this work pass.
>
> **Current Supabase read-only snapshot:** Development `ops-pilot-official` is ACTIVE_HEALTHY with 38 migration ledger entries and 12 OpsPilot tables, including `ops_pilot_approval_signoffs`; Production `opspilot-production` is ACTIVE_HEALTHY with 35 ledger entries and 11 OpsPilot tables, without that sign-off table. All observed OpsPilot tables have RLS enabled. Development Security Advisor reports one warning: leaked-password protection disabled; Production Security Advisor and Production Health Advisor returned no findings. The migration-profile helper and 38-migration disposable PostgreSQL 17 rehearsal are covered by the passing PR #20 CI. The 5 newer approval/admin hardening migrations are not applied to Production.
>
> **Current Vercel configuration inventory:** `GEMINI_API_KEY`, `GEMINI_MODEL`, and `OPS_PILOT_DATA_ENCRYPTION_KEY` environment entries exist for Preview and Production. Secret values remain masked and were not retrieved or validated; configuration presence is not proof of a successful Gemini request. Nylas credentials are Preview-only and `NYLAS_SEND_ENABLED=false`. Supabase-hosted Auth redirect allow-list, custom SMTP delivery, real email OTP, authenticated Gemini inference, and owner-authenticated Nylas mailbox acceptance remain unverified.
>
> **Privacy and release boundary:** PR #20 encrypts new specialist run history in the browser vault only. Prompts/context still leave the device for server-assisted AI inference; tenant/quota metadata, workspace records, memberships, approvals, audit records, incidents and integrations remain remote. This is not full local-first, zero-egress, or Production-ready. Production's latest Vercel deployment record still points to old `main` commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`; last recorded health was `setup_required`.
>
> **Still owner/customer-gated:** Supabase Auth URL/SMTP setup and real mailbox test; authenticated model request; Production backup and reviewed migration rollout; buyer-owned clean install and customer account acceptance; physical Android validation; backup/restore on the target environment; monitoring ownership; external security/privacy and legal/licence/IP review; pilot consent/payment. GitHub branch-protection read returned 403 for the connected integration and the repository ruleset list was empty; no branch-protection change was made. **Decision: HOLD — do not sell, hand over, or use with live customer data yet.**
>
> ---
>
> **Latest exact-head update — 28 December 2026 — supersedes older status snapshots in this document:** Latest verified application-code commit `ed50ac398c25261909e9922bfe770b9af48e6057`. Website CI `52244002411` and PostgreSQL security CI `52244002341` both PASS. Website CI passed source checks, 34-migration / 12-table disposable PostgreSQL 17 installation, Owner+Manager dual sign-off and audit tests, Viewer denial, desktop/mobile browser tests, customer-owned Docker build/runtime smoke, and SPDX SBOM archive. Exact-head Vercel Preview `dpl_3bNxAXuLsmcYroNa4P6JqCDJNqsG` is READY in Mumbai; Preview SSO remains enabled and authenticated customer acceptance is not claimed. Root `api/*.js` count is 12 with a CI guard. SBOM artifact `18027843997`, SHA-256 `4c2d28be7d051e26d966b684a98fd6f3eaf92849b3cf8b96325fccc39e58b282`, expires 27 January 2027.
>
> **Shared-schema rollback rehearsal:** The new dual-approval migration and workflow were executed inside explicit transactions against both existing Supabase Dev and Production schemas. Owner-only pending state, separate Manager approval, rejection, Viewer denial, four audit events, and denial of authenticated table/column UPDATE bypass all passed. Both transactions were rolled back; the new sign-off table remains absent and no shared migration ledger or data changed.
>
> **Current external blockers:** Vercel environment inventory shows `GEMINI_API_KEY` and `OPS_PILOT_DATA_ENCRYPTION_KEY` are present but empty for Preview and Production; Google OAuth client credentials and SMTP configuration are not present. Both shared Supabase projects still have 11 OpsPilot tables and the legacy approval UPDATE grants because the migration has not been applied. Development/Production ledgers remain 33/35. No authenticated Gemini/run-history, real mailbox OTP, Gmail OAuth, buyer-owned install, two-company acceptance, physical Android, backup/restore drill, independent security/privacy review, or legal/IP clearance has been completed. **Decision remains HOLD — not cleared for sale, paid delivery, Production use, or source/IP transfer.**

# OpsPilot Official — Complete Product Buyout Readiness

**Status: NOT CLEARED FOR SALE OR TRANSFER.** This document defines the intended transaction as a complete product/business asset sale, not a subscription-only offer. It is an internal readiness register, not a legal opinion, valuation, warranty, or claim that any gate has passed.

## 1. Intended transaction scope

The proposed package is a transfer of the OpsPilot Official product as a going digital product asset, subject to verified ownership and buyer agreement:

- Product source repository and approved release commit.
- Product name, brand assets, domains and social accounts only where ownership and transferability are proven.
- Application UI, API, specialist modules, schemas and migration files.
- Deployment configuration, container build, infrastructure-as-code and operational runbooks.
- Product documentation, architecture diagrams, test suites, security evidence and known-issues register.
- Buyer onboarding, installation and acceptance support for a specifically agreed period.
- Optional separately priced transition services, custom integrations, support SLA, training and future feature development.

**Not automatically included:** third-party provider accounts, API keys, customer data, Supabase/Vercel/GitHub accounts, open-source or third-party IP that cannot be assigned, external SaaS subscriptions, customer contracts, revenue, trademarks/domains not proven to be owned, or any rights requiring third-party consent.

## 2. Product truth — current scope and limitations

OpsPilot Enterprise currently comprises three specialist workspaces:
- Asset/service operations (incident and technician-escalation recommendations).
- Marketing analysis (campaign briefs/content/audience hypotheses).
- Revenue operations (pipeline and follow-up recommendations).

The application includes tenant administration, incident lifecycle/audit, approval records, encrypted specialist run history, per-owner model usage quotas, and a mobile-first workspace.

The current runtime is recommendation-only and human-reviewed. It does not control machinery, PLC/SCADA, robots, alarms, interlocks or physical repairs. It does not send email, publish campaigns or write to CRM. Gmail/Google OAuth is not part of the approved scope in this sale-readiness pass. Do not advertise unimplemented connectors as live.

Customer-related records persist in Supabase and server-assisted inference transmits submitted prompts to the configured AI provider. Do not claim offline operation, zero persistence, local-only processing, or that data never leaves the customer's environment.

## 3. Transaction and IP gates

| Gate | Required evidence | Current disposition |
|---|---|---|
| Chain of title | Contributor/contractor assignments, employer/third-party rights check, invention and code ownership schedule | OPEN — not legally verified |
| Repository licence | Buyer-approved proprietary licence/assignment and notices; reconcile all third-party licences | OPEN — root LICENSE absent at last inspection |
| Third-party inventory | Release-image SBOM, dependency licence report, fonts/icons/assets attribution, base-image provenance | OPEN — current inventory is preliminary |
| Brand/domain | Trademark/domain registrant proof and transferability checks | OPEN |
| Data rights | Confirm no customer/personal data is included in sale package; document deletion/export obligations | OPEN |
| Transfer terms | Qualified counsel to prepare asset/IP assignment, warranties, exclusions, indemnities and acceptance schedule | OPEN |
| Tax/transaction | Indian tax, GST, stamp duty and cross-border issues assessed by qualified advisers | OPEN |

No claim of exclusive ownership or clean IP title may be made until these checks are complete and documented.

## 4. Engineering and release gates

| Gate | Acceptance evidence | Current disposition |
|---|---|---|
| Current source and CI | Reviewed commit; all required GitHub Actions green; review findings resolved | PARTIAL — latest checked PR #13 snapshot has green Website and PostgreSQL CI including image SBOM artifact; PR remains Draft/unmerged and external release gates remain open |
| Customer-owned install | Clean install on a buyer-controlled host from tagged release; compose health and restart test | OPEN — CI smoke is not a buyer install |
| Network exposure | Reverse proxy/TLS, loopback-only app listener, firewall and security headers verified | PARTIAL — loopback-only binding and synthetic Docker runtime checks pass in CI; buyer-host reverse proxy/TLS/firewall acceptance remains OPEN |
| Auth | Buyer Supabase redirect allow-list, production SMTP or Auth Hook, real mailbox click-through, session expiry/logout | OPEN |
| Model | Real authenticated Gemini request, quota, encrypted history write/read, provider error handling | OPEN |
| Tenant security | Two real company accounts, role/invitation/revocation and cross-tenant denial acceptance | OPEN — synthetic DB tests alone do not close this |
| Database | Controlled migration history reconciliation and tested forward/rollback procedure | PARTIAL — isolated project profiles and timestamp mapping helper are implemented and included in CI; remote schema diffs, dry-runs, verified backups, disposable rehearsal and rollback evidence remain OPEN |
| Mobile | Physical Android acceptance on supported device/browser sizes | OPEN |
| Operations | External uptime alerts, named owner, backup retention, isolated restore drill, incident response | OPEN |
| Security/privacy | Independent penetration test, privacy review, remediation retest and data lifecycle validation | OPEN |
| Production | Reviewed release deployed to buyer-approved production, smoke/regression and rollback evidence | OPEN — current Production has previously reported setup_required |

## 4A. Latest verification — 28 December 2026

- PR #13 remains the consolidated candidate, Draft, open and unmerged. Its required Website checks and PostgreSQL security regression are green on the latest checked snapshot.
- Website CI covers source/API/JavaScript checks, desktop/mobile browser tests, customer-owned Docker build/runtime smoke, SPDX SBOM generation from the exact image, and SBOM artifact upload. Exact run IDs and artifact references are maintained on PR #13.
- The generated image SBOM is SPDX 2.3 with 165 packages and 439 relationships. All packages have `licenseConcluded=NOASSERTION`; two have no declared licence assertion. This is a component inventory, not a legal licence approval.
- A READY SSO-protected Preview exists for the current hardening branch. The exact latest deployment URL is maintained on PR #13; Preview readiness is not buyer acceptance.
- Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` is configured with exact PR #12 and PR #13 callback hostnames. Supabase Development Auth still needs both exact callback URLs allow-listed, plus customer-capable SMTP/Auth Hook and real mailbox click-through.
- Live Preview QA confirms homepage, builder, public demo and email-only workspace HTTP 200; no password input; anonymous auth 401; protected tenant, approval, audit, incident and specialist-run routes 401. Health reports database/model/encryption configuration present, but actual authenticated Gemini inference and encrypted run-history acceptance remain open.
- Development and Production each pass read-only catalog checks: 11/11 OpsPilot tables have RLS + FORCE RLS; `anon` has no SELECT/INSERT/UPDATE/DELETE privileges. Rollback-only security and tenant-isolation suites passed in both projects; zero synthetic fixture rows persisted.
- Read-only schema fingerprints match for 109 columns, 32 policies, 87 constraints, 5 triggers and 41 indexes. The only routine definition hash difference is formatting/whitespace in `ops_pilot_consume_run_quota()`; executable quota logic matches. A fresh API read on 28 December reports 33 Development migration rows and 35 Production rows; both environments use different recorded version IDs for all 33 shared logical migrations, and Production additionally records the Nova core baseline plus Production-specific RLS/FK hardening. The FORCE-RLS operation is recorded under `20261227105633` in Development and `20261227105644` in Production. Do not infer replay safety from matching schema fingerprints; use the controlled CLI rehearsal in `docs/OPSPILOT_MIGRATION_LEDGER_RECONCILIATION.md`. A separate table inventory found two additional Production-only `nova_agents` / `nova_agent_runs` tables (both RLS enabled, not FORCE RLS; `anon` has no table privileges; authenticated access is owner-policy-scoped). These are outside the 11-table OpsPilot schema fingerprint, so only OpsPilot subset parity is claimed. The flat migration folder also contains a NOVA-only core baseline and Production-specific hardening that references `nova_agent_runs`; do not run it unfiltered on Development. `scripts/opspilot-migration-profile.mjs` now stages separate OpsPilot/NOVA and Development/Production ledger profiles, with a CI self-test and read-only migration-list/dry-run modes. A disposable customer-install rehearsal, remote schema diffs, verified backup/restore and independent review remain OPEN.
- Development's only current advisor warning is `auth_leaked_password_protection` disabled. The linked organization is Free and Supabase documents this as Pro+. The app uses passwordless email OTP and no password sign-in; no plan upgrade was made.
- Vercel runtime aggregation found no error clusters in the checked 24-hour window and no warning/error/fatal logs in the checked 30-minute window. The Vercel Security Review endpoint returned 404 on this Hobby project, so no Vercel vulnerability-review pass is claimed.
- Production remains on an older `main` deployment; its live health endpoint reports `setup_required`. No merge or Production promotion was performed.
- Production health root cause was investigated on 28 December: live Production deployment `dpl_6dpsZqZrCwfyDc2JvqioaBFEdf3a` runs commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`. That commit's `api/health.js` requires `OPENAI_API_KEY`/`OPENAI_MODEL` and calls `public.nova_agent_studio_health()`. Current Production env inventory has Gemini (`GEMINI_API_KEY`/`GEMINI_MODEL`) rather than those legacy OpenAI variable names, and a read-only database check found `nova_agent_studio_health()` absent while the Nova and OpsPilot tables exist. Reviewed `main` HEAD `19c2bec79b97d41b15d0710b0c6ba121a0c28415` has updated health code using `getModelProviderConfig()` (Gemini-compatible) and the configured encryption key instead of the obsolete RPC. This supports a stale-deployment explanation; it does not prove the new Production runtime until an approved deployment is performed.
- Buyer-host installation, customer SMTP/mailbox, authenticated Gemini, two-company acceptance, physical Android, backup/restore, monitoring owner, independent security/privacy review, final licence review, main branch protection and legal chain-of-title remain OPEN.

## 5. Buyer acceptance test plan

The buyer acceptance pack must include timestamped evidence for each test:
1. Fresh install using the tagged source and buyer-owned infrastructure.
2. Health endpoint reports configured only after all required dependencies are present.
3. Sign-in link delivered to a real authorized mailbox; successful verification, logout and session expiry.
4. Create two isolated company tenants and prove each cannot read or mutate the other's records.
5. Invite a user, change role, revoke membership, and prove access is removed.
6. Run each of the three specialists with approved sample data; verify provider response, quota accounting, encrypted run history and error behavior.
7. Create an incident, record lifecycle changes, require approval where policy demands, and verify append-only audit history.
8. Exercise fail-closed P0/P1, safety-critical, OT/control and unknown-context policies; verify no physical/external action occurs.
9. Verify mobile workspace on a physical Android device.
10. Restore a backup into an isolated environment and verify documented recovery objectives.
11. Run vulnerability/security retest and confirm no unresolved critical/high findings.
12. Obtain signed buyer acceptance against the agreed scope and known limitations.

## 6. Commercial package and separately billable value

For a complete asset sale, the primary consideration is the agreed purchase price for the transferred assets and rights. Additional value can be contracted separately, if requested and deliverable:

- Installation and environment setup.
- Data/schema migration and tenant onboarding.
- Custom connectors (each separately scoped, authorized and tested).
- Buyer-specific workflows and reports.
- Security hardening, compliance evidence and audit preparation.
- Training, documentation adaptation and administrator enablement.
- Transition support, maintenance, SLA and future roadmap work.

Do not present these optional services as existing working features or guaranteed recurring revenue. Any support or earn-out obligation must be explicit in the signed agreement.

## 7. Buyer data room contents

Before marketing a definitive sale, assemble:
- Tagged source release and immutable commit hash.
- Architecture and data-flow diagrams.
- Software bill of materials (SBOM) and licence/attribution report.
- Security threat model, test reports, penetration-test report and remediation evidence.
- Deployment and restore runbooks, environment variable catalogue (names only; never secret values).
- Product manual, API catalogue, schema/migration catalogue and test evidence.
- Known limitations, dependency list, support matrix and roadmap.
- IP ownership schedule, contributor assignments, brand/domain evidence and legal transfer instruments.
- Commercial proposal, asset schedule, exclusions, acceptance criteria and transition plan.

Never place API keys, signing keys, customer data, personal data, or production database dumps in the data room.

## 8. Release decision rule

The product may be labelled **Buyout-ready** only when every applicable engineering, operational, security, legal/IP and buyer acceptance gate above has dated evidence, the release commit is tagged, and counsel has approved the transfer documents. Until then, the accurate status is **development/preview asset — not cleared for sale or source-code handover**.

## 9. Current blockers that require external participation

These cannot be truthfully completed by repository edits alone:
- Verified sender domain and customer-capable SMTP/Auth Hook plus real mailbox tests.
- Buyer-owned infrastructure and test accounts for installation and two-tenant acceptance.
- Provider credentials for authenticated Gemini inference.
- Physical Android device acceptance.
- Independent penetration test and privacy review.
- Backup/restore environment and named operations owner.
- Legal chain-of-title, licence, brand/domain and transaction-document review.
- Buyer-approved commercial scope and signed acceptance.

Credentials must be entered directly into the buyer/provider consoles or secret manager, never pasted into source code or chat.
