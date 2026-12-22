# SalesPilot — secure multi-tenant workspace

SalesPilot is a separate India-first real-estate sales workspace in this repository's `salespilot/` directory. It does not replace the Nova-AI RFQ Desk at the repository root and must not share that app's database or deployment. Deploy it as a separate Vercel project with **Root Directory = `salespilot`**.

## Implemented in this branch

- Email/password account creation and sign-in through Supabase Auth, including self-service password recovery.
- HTTP-only, secure, same-site session cookie; refresh token is not exposed to browser JavaScript.
- Company workspace creation with an atomic owner membership operation.
- One-time, email-bound team invitations with a seven-day expiry and verified-email acceptance.
- Admin/owner member management with role-escalation guardrails, last-owner protection, and a tenant-scoped team directory.
- Per-channel consent evidence records; granted consent requires a supporting evidence reference.
- Tenant-scoped audit trail and owner/admin lead CSV export with formula-injection mitigation.
- Permanent lead deletion and owner-only workspace deletion with exact-name confirmation.
- Tenant-scoped leads, editable pipeline stages, archive (soft delete), follow-up scheduling/completion/cancellation, and lead/follow-up audit events.
- PostgreSQL Row Level Security policies for company isolation and role-based access.
- Input validation, same-origin checks for mutations, no-store API responses, security response headers, and a DB/RLS readiness probe.
- Transparent rule-based priority signals and next-step prompts based on missing lead details, pipeline stage and follow-up status. These are not represented as AI predictions.
- No automatic email, WhatsApp, or phone contact. Customer communication remains disabled until consent, approval, and provider integration are implemented and tested.

## Database setup

Apply all six ordered migrations in `supabase/migrations/` only to a dedicated SalesPilot Supabase project: `20261222120000_salespilot_core.sql`, `20261222130000_salespilot_invitations.sql`, `20261222140000_salespilot_membership_hardening.sql`, `20261222150000_salespilot_member_directory.sql`, `20261222160000_data_retention_controls.sql`, then `20261222170000_salespilot_lead_assignment.sql`. The final migration installs the same-tenant lead-assignment guard and raises the readiness contract to schema version 7. Do not apply it to OpsPilot or any database containing another product's records.

The migration creates private helper functions outside the exposed API schema, an atomic tenant bootstrap RPC, tenant-specific tables, indexes, audit triggers, and RLS policies. Do not turn off RLS to resolve an access error.

## Vercel environment variables

Set these in the SalesPilot Vercel project for Preview and Production:

- `SUPABASE_URL` — dedicated SalesPilot project's API URL.
- `SUPABASE_PUBLISHABLE_KEY` — that project's publishable key (never a secret/service-role key).
- `SALES_PILOT_APP_URL` — the exact HTTPS production origin used to generate invitation and password-recovery redirects.

The app does not require or accept a service-role key. Invitation tokens are stored only as SHA-256 hashes and are accepted only by the invited, email-verified account. Never commit environment values to GitHub or paste secret keys into chat.

Supabase Auth email verification must be enabled and its SMTP/delivery configuration verified before inviting customer users. Configure the production Site URL and allowed redirect URLs to the SalesPilot Vercel domain.

## Customer documentation

See [`CUSTOMER_QUICKSTART.md`](CUSTOMER_QUICKSTART.md) for a bilingual English/Hindi pilot guide and [`FIREWALL_SETUP.md`](FIREWALL_SETUP.md) for the production authentication rate-limit rule. It documents the current workflow and clearly lists features that are not yet enabled.

## Local checks

Run:

```sh
cd salespilot
npm test
node --check api/index.js
node --check api/_lib.js
```

The smoke test at repository root checks that the production UI does not contain sample customer records.

## Not yet release-approved

This branch is a development build, not an approved production release. Before customer data or paid pilots:

1. Choose and configure a dedicated SalesPilot Supabase project, apply the migration, and verify database access.
2. Configure Vercel environment variables and production Auth email delivery.
3. Run the database/RLS test suite against the target project and confirm cross-tenant isolation with at least two independent test accounts.
4. Complete account recovery, role management, rate limiting, data export/deletion, retention policy and privacy notices.
5. Implement and test the requested Gmail/Outlook and CRM connectors with least-privilege OAuth scopes, encrypted token storage, consent and human approval.
6. Add end-to-end browser tests, dependency/security checks, monitoring, backup/restore validation and a documented incident process.
7. Verify all checks against the exact production commit and domain before customer handoff.

Do not load real customer data, send outbound communications, or represent this branch as production-ready until all gates pass.


## Separate Vercel deployment

1. Create a new Vercel project for this repository; leave the existing Nova-AI RFQ Desk project unchanged.
2. Set the new project's **Root Directory** to `salespilot` and enable the production branch only after release approval.
3. Provision a new Supabase project exclusively for SalesPilot. Apply the six migrations above in order, then verify the health endpoint reports schema version 7.
4. Add the three values from `.env.example` as server-side environment variables in the SalesPilot Vercel project. Use the project's publishable key, never a service-role or secret key.
5. Configure verified-email delivery and the exact production redirect allow-list. Run the full release checklist on the deployed domain.

Do not point the RFQ Desk Vercel project at this directory. The two applications have different purposes, routes, data models, and deployment settings.

## Integration status

Gmail/Outlook and CRM OAuth integrations, AI-generated recommendations, and automated outbound customer communications are **not implemented** in this build. Deterministic next-step prompts are available in the workspace, but they are not AI. The consent and audit screens store evidence only; they do not authorize or send messages. These items require provider applications, reviewed scopes, secure token storage, end-to-end tests, and explicit customer consent before activation.
