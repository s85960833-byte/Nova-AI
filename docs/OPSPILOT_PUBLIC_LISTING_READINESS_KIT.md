# OpsPilot Official — Public Listing Readiness Kit

Status: **DRAFT ONLY — NOT READY FOR A PAID LAUNCH**

This document prepares accurate listing copy and a release checklist. It does not certify production readiness, create accounts, submit listings, or authorize a paid offer.

## 1. Product identity

- **Product name:** OpsPilot Official
- **Suggested tagline:** Human-reviewed AI workflows for operations, marketing and revenue teams.
- **Category suggestions:** AI Agents; Workflow Automation; Operations Management; Revenue Operations; Business Productivity.
- **Primary audience:** Small and mid-sized teams that need structured, reviewable workflows for operational incidents, marketing analysis and revenue operations.
- **Market:** India-first; English/Hindi positioning may be used only where the actual UI supports it.

## 2. Listing description (use only after the public product page and release scope are aligned)

OpsPilot Official is an early-stage, multi-agent workspace being developed to help teams organise operational work, review AI-generated recommendations and keep decisions auditable. Its planned specialist areas include operations and incident workflows, marketing analysis, and sales/revenue operations.

The current public experience is a demonstration, not a production SaaS service. Visitors can explore fictional sample workflows and a local workflow-builder preview. These previews do not connect to customer systems, execute live AI model runs, send messages, or modify business records.

We are collecting early product feedback while completing authenticated setup, live model validation, customer acceptance and independent security/privacy review.

## 3. Short description

Explore an early-stage, human-reviewed AI workflow workspace for operations, marketing and revenue teams. Public pages currently provide sample-data demonstrations only; live customer integrations and production AI execution are not yet available.

## 4. Feature wording — safe, evidence-aligned

May describe as **in development / intended scope**:
- Operations and incident workflow support.
- Marketing analysis workflows.
- Sales and revenue-operations analysis.
- Human review and approval concepts.
- Auditability and tenant-scoped workspace design.

May describe as **available in the public preview**:
- Public landing page.
- Fictional-data walkthrough.
- Browser-local workflow specification preview.

Do not describe as currently available:
- Live Gmail or Outlook monitoring / sending.
- Live CRM write-back or campaign publishing.
- Autonomous remediation or OT/IoT control.
- Production customer accounts, durable agent runs, or live Gemini execution.
- Offline or local-only data handling.
- Certified security, compliance, or production readiness.

## 5. Pricing and offer

- **Public demo:** Free; fictional sample data only.
- **Paid plan / subscription:** Not published.
- **Paid pilot:** Do not accept payment or promise delivery until the live authenticated workflow, support model, customer data handling, written scope, and acceptance criteria are verified.
- **CTA for the current stage:** “Request an early-access discussion” or “Share feedback”. Do not use “Buy now”, “Start paid pilot”, or a guaranteed delivery date.

## 6. Public URLs

- Landing page: https://nova-agent-studio-six.vercel.app/
- Public sample demo: https://nova-agent-studio-six.vercel.app/ops-pilot-demo.html
- Local workflow-builder preview: https://nova-agent-studio-six.vercel.app/builder.html

Important: the current public pages are not the same as the protected customer workspace. The path /ops-pilot.html currently returns 404 on this public host. The API health endpoint currently reports setup_required.

## 7. Platform-specific draft

### Product Hunt
- **Name:** OpsPilot Official
- **Tagline:** Human-reviewed AI workflows for operations, marketing and revenue teams.
- **Topics:** Artificial Intelligence, Productivity, Workflow Automation, Developer Tools (choose only those actually offered by the platform and relevant to the release).
- **Launch status:** Do not schedule a public launch yet. Prepare a draft only after the public URL, product identity, screenshots and working primary action are aligned.
- **Maker comment:** “We’re building OpsPilot as a human-reviewed workspace for structured operational and business workflows. The current public preview uses fictional sample data; live customer integrations and production AI runs are still under validation. We’d value feedback on the workflows teams need most.”

### AI-agent directories
- **Agent type:** Business workflow / operations assistant (early preview).
- **Tools and integrations:** None are live in the public demo; do not list Gmail, Outlook, CRM, WhatsApp, or external actions as connected.
- **Autonomy:** Human-reviewed recommendations only; no autonomous external actions.
- **Data:** Demo uses fictional sample data. Do not invite users to enter confidential or personal information.

## 8. Assets required before submission

- [ ] Three to five current screenshots captured from the public, unauthenticated product experience.
- [ ] One short walkthrough video showing exactly what a visitor can do.
- [ ] A stable public URL with correct canonical metadata and no preview SSO.
- [ ] Product identity aligned across homepage, demo, metadata, screenshots and listing.
- [ ] Public contact/support email controlled by the product owner.
- [ ] Privacy notice and Terms that accurately describe storage, processors, retention, and user rights.
- [ ] Clear stage label (preview / beta) and no unsupported security/compliance claims.
- [ ] Working feedback or early-access contact path.

## 9. Production / paid-pilot release gates

The following are not completed by preparing listing copy:
1. Configure Supabase Auth redirect allow-lists and customer-capable email delivery; verify real OTP receipt and click-through.
2. Run a real authenticated Gemini request in the intended customer environment.
3. Verify encrypted run-history behavior and owner/tenant isolation using two separately authorized test accounts.
4. Complete clean buyer-owned installation and safe migration rehearsal, including rollback/backup verification. Do not run an unfiltered migration push against existing environments.
5. Resolve the Development/Production migration-ledger mapping through a reviewed, environment-specific process.
6. Complete physical Android acceptance, monitoring/alert ownership, backup/restore drill, and load/capacity testing.
7. Complete independent security/privacy and legal/licensing review, including SBOM obligations and brand/IP ownership.
8. Enable branch protection and require passing checks before release.
9. Deploy an approved exact commit to Production; verify public routes and health endpoint from an unauthenticated external session.
10. Complete customer acceptance using authorized customer systems and written scope.

**Release rule:** Keep the product in preview/discovery mode until the applicable gates above have evidence. Do not merge, promote, charge, or represent the product as production-ready merely because CI passes or a preview deployment is READY.

## 10. Final submission handoff

When the release gates and public assets are complete:
- Owner creates/signs into the platform account directly.
- Owner verifies ownership of the product URL and email.
- Review every field and screenshot.
- Submit only after the owner explicitly approves the exact final listing.
