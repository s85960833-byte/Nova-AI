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
| Current source and CI | Reviewed commit; all required GitHub Actions green; review findings resolved | PARTIAL — PR #13 latest checked source/docs head `1533f30b3aec191c1c8aa3ca7012c0e468c15aa4` passes Website checks (`52146843738`) and PostgreSQL security regression (`52146843745`); PR remains Draft and unmerged |
| Customer-owned install | Clean install on a buyer-controlled host from tagged release; compose health and restart test | OPEN — CI smoke is not a buyer install |
| Network exposure | Reverse proxy/TLS, loopback-only app listener, firewall and security headers verified | PARTIAL — loopback-only binding and synthetic Docker runtime checks pass in CI; buyer-host reverse proxy/TLS/firewall acceptance remains OPEN |
| Auth | Buyer Supabase redirect allow-list, production SMTP or Auth Hook, real mailbox click-through, session expiry/logout | OPEN |
| Model | Real authenticated Gemini request, quota, encrypted history write/read, provider error handling | OPEN |
| Tenant security | Two real company accounts, role/invitation/revocation and cross-tenant denial acceptance | OPEN — synthetic DB tests alone do not close this |
| Database | Controlled migration history reconciliation and tested forward/rollback procedure | OPEN |
| Mobile | Physical Android acceptance on supported device/browser sizes | OPEN |
| Operations | External uptime alerts, named owner, backup retention, isolated restore drill, incident response | OPEN |
| Security/privacy | Independent penetration test, privacy review, remediation retest and data lifecycle validation | OPEN |
| Production | Reviewed release deployed to buyer-approved production, smoke/regression and rollback evidence | OPEN — current Production has previously reported setup_required |

## 4A. Latest verified infrastructure status — 27 December 2026

- PR #13 current head `b0bae27a5cff6f9ecda1dfe120348f37db5e7257` passed Website checks (`52144473612`) and PostgreSQL security regression (`52144473611`); the PR remains Draft.
- Preview deployment `dpl_5dJAGXmZEBWTDCC4X5qfEnwRfNAk` is READY from that same head. Project SSO protects Preview; automated route fetches receive `login_required`, so no public customer route or authenticated customer acceptance can be claimed.
- Both Supabase projects pass read-only RLS verification: all 11 OpsPilot tables have RLS + FORCE RLS and the `anon` role has no SELECT/INSERT/UPDATE/DELETE grants. Development still has the leaked-password-protection warning; Production has no warning-or-higher findings.
- Vercel's global Preview `OPS_PILOT_AUTH_REDIRECT_URL` still targets PR #12. The Vercel project has no connected Git repository, so its API rejected the requested branch-scoped PR #13 environment override. Supabase Auth's redirect allow-list and customer-capable SMTP remain unverified.
- Production deployment remains on older `main` commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`; production health previously reported `setup_required`.

## 4A. Latest verification — 27 December 2026

- PR #13 latest checked source/docs head `1533f30b3aec191c1c8aa3ca7012c0e468c15aa4` passes Website checks (`52146843738`) and PostgreSQL security regression (`52146843745`). Desktop/mobile browser tests and Docker build/runtime smoke completed successfully. PR #13 remains Draft, open and unmerged.
- Latest Vercel Preview deployment `dpl_FRDV1by4R7Yf1R8HauGXNn1ZJ82c` is READY from that exact source head in Mumbai (`bom1`). Vercel SSO protection remains active; this is Preview readiness, not buyer acceptance.
- Preview-only `OPS_PILOT_AUTH_REDIRECT_URLS` is configured with exact PR #12 and PR #13 callback hostnames. The server does not trust incoming Origin and fails closed for unknown hosts.
- Supabase Development Auth still needs both exact callback URLs in its Redirect URLs allow-list, plus customer-capable SMTP/Auth Hook and real mailbox click-through. These are not exposed as writable settings by the connected Supabase integration.
- Development and Production each pass read-only catalog checks: 11/11 OpsPilot tables have RLS + FORCE RLS; `anon` has no SELECT/INSERT/UPDATE/DELETE privileges.
- Development's only current advisor warning is `auth_leaked_password_protection` disabled. The linked organization is Free and Supabase documents this option as Pro+. The application uses passwordless email OTP and does not offer password sign-in; no plan upgrade was made.
- Both deployments have sensitive provider configuration entries, but the values were not decrypted or tested. Real authenticated Gemini inference and encrypted run-history acceptance remain open.
- Production remains on older `main` commit `fb70b0816c17127d0c73abf5f7658aaacbc99f11`; its live health endpoint reports `setup_required`. No merge or Production promotion was performed.
- Buyer-host installation, two-company authenticated acceptance, physical Android, backup/restore, monitoring owner, independent security/privacy review, final SBOM, main branch protection and legal chain-of-title remain OPEN.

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
