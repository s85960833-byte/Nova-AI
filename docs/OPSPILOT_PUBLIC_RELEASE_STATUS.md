# OpsPilot Official — Public Release Status

**Rechecked:** 1 January 2027 (Asia/Kolkata)  
**Decision:** **NOT READY FOR PAID CUSTOMER DELIVERY** (not ready for paid customer pitch).

## 1. Product model and public surface

OpsPilot Official is a custom AI-agent development service. The public website is a marketing and synthetic-demo showcase only. It does not provide shared public agent execution, public customer workspaces, model inference, email/CRM integrations or external actions.

The factory simulator uses fictional, browser-side data and deterministic sample workflows. It is not connected to a live factory, PLC/SCADA, CMMS or customer telemetry. It is not a safety, predictive-maintenance or production operations system.

## 2. Render deployment and CI evidence

- Render service: `opspilot-official` — `https://opspilot-official.onrender.com/`
- Service ID: `srv-dcpr76kipgvc73bnsg7g`
- Configured branch: `feature/opspilot-device-local-workspaces`
- Latest deployment recorded **Live**: `dep-dcrteosaqiuc73ahs9l0`
- Latest deployed commit: `6613c2217feeedf119ffd517624d1b737ec97ec0`
- Website checks #1549 — **PASS** on this exact commit.
- OpsPilot PostgreSQL security regression #638 — **PASS** on this exact commit.
- Render service environment-variable inventory: `keys: []`. The inventory excludes linked environment groups, so it does not prove whether a linked group contains variables.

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

### Important migration-history issue — not resolved

The SQL schema matches, but the migration histories are not clean:

- Development history: 38 entries.
- Production history: 45 entries.
- Production includes a NOVA baseline and Production-specific hardening entries, plus generated/repeated OpsPilot migration records.
- Source filenames, migration version IDs and some recorded names do not line up cleanly.

**Do not run `supabase db push` until this is reconciled.** An authenticated Supabase CLI session must perform a carefully reviewed `supabase migration repair` reconciliation and verify `supabase migration list --remote`. The CLI and an access token were not available in this execution environment, so no manual edits to Supabase's migration-history tables were attempted.

## 4. Development Auth setting

Development still reports `auth_leaked_password_protection` disabled. The Development organization is on the **Free** plan. Supabase documents leaked-password protection as available on Pro and above. No paid plan upgrade was made, and the connected Supabase tools do not expose this Auth setting for direct editing.

## 5. Agents and real model integration

The Operations, Marketing and RevOps specialist modules exist as customer-owned engineering prototypes. Their provider tests use mocks. The prototype includes HTTPS-only provider handling, server-side authorization/audit contracts, draft-only outputs and human approval helpers. It has no external-action executor.

They are **not** three production-ready agents. A live authenticated model request, approved provider credentials, customer-owned tenant database, live customer connectors and customer-specific UAT are still missing. No provider API credential is configured in the Render service inventory.

## 6. Customer, security, legal and operations gates

Still open:

- Real model-backed demo and authenticated provider smoke test using owner/customer-approved credentials and cost limits.
- Customer-specific scope, approved connectors, end-to-end UAT and signed acceptance for each agent.
- GitHub `main` branch protection and required checks; the connected GitHub integration cannot access the required repository administration endpoint.
- Physical Android handset acceptance; Playwright 375px emulation is not a physical-device test.
- Independent security/penetration and IP/licensing review by qualified reviewers.
- Indian legal review of privacy, terms, customer contract and IP/data-processing provisions.
- Accountant/tax review of seller identity, invoice format and applicable tax treatment.
- Verified business enquiry channel, final owner-approved INR prices and commercial terms. The website intake helper remains local-only; it does not submit or email project briefs.
- Customer-owned fresh installation, monitoring, rollback and backup/restore rehearsal.
- A real customer pilot with signed scope, permissions, deployment and UAT acceptance.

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
