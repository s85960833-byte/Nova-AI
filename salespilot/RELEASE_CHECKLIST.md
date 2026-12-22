# SalesPilot Production Release Checklist

This checklist must be completed against the exact commit and production domain before a customer pilot.

## Platform and database
- [ ] Dedicated SalesPilot Supabase project selected; no OpsPilot database reuse.
- [ ] Migration applied successfully to the dedicated project.
- [ ] RLS is enabled on every SalesPilot table; private helper schema is not exposed through the Data API.
- [ ] The live health endpoint reports schema version 7 only after all seven SalesPilot tables have RLS enabled, the assignment RPC exists and the same-tenant assignee guard is installed.
- [ ] All six ordered SalesPilot migrations applied successfully.
- [ ] Lead assignment picker is restricted to owner/admin/manager; direct API and database writes reject assignees outside the same tenant.
- [ ] Permanent lead deletion and owner-only workspace deletion tested with cascading related records.
- [ ] Two or more independent test tenants verified to be isolated for reads, inserts, updates, deletes, follow-ups, invitations and consent records.
- [ ] Member role changes cannot escalate an admin to owner or remove the final owner.
- [ ] Database Auth user flow, email verification, recovery email delivery, reset-token validation and session refresh tested.
- [ ] Backups, retention, export and deletion procedures tested.
- [ ] Supabase security, performance and health checks complete with all critical findings resolved.

## Vercel and application
- [ ] SalesPilot is deployed from a separate Vercel project whose Root Directory is exactly `salespilot`; the existing Nova-AI RFQ Desk project and its Root Directory remain unchanged.
- [ ] Production Supabase URL and publishable key configured as server environment variables.
- [ ] Public landing page, public demo and private workspace routes verified on the production domain.
- [ ] Production domain and Auth redirect allow-list verified.
- [ ] CSP, HSTS, secure cookies, CSRF/origin checks and no-store API behavior verified over HTTPS.
- [ ] Authentication, workspace creation, tenant switch, lead CRUD, archive and follow-up flows tested in browser on desktop and Android.
- [ ] Consent grant/revocation evidence flow, audit trail and CSV export tested.
- [ ] API input validation, body limits, abuse controls and error handling tested.
- [ ] Vercel Firewall rate-limit rules for signup, login and password recovery are configured on the SalesPilot deployment and verified against the production domain; record the rule configuration and test evidence.
- [ ] Automated CI passes on the exact release commit.

## Customer communications and integrations
- [ ] Consent model, evidence and withdrawal flow reviewed for India privacy obligations.
- [ ] Human approval is enforced before sending any customer-facing message.
- [ ] Gmail/Outlook OAuth apps, scopes, redirect URIs, secure token storage, reconnect and revoke flows tested.
- [ ] CRM, email and calendar integrations tested with non-production test accounts.
- [ ] No unapproved or synthetic lead is used as real customer information.

## Operations and handoff
- [ ] Monitoring, alert routing, incident response and backup restoration tested.
- [ ] Privacy notice, terms, data processing details and support route published.
- [ ] Review and approve the bilingual `CUSTOMER_QUICKSTART.md` for the exact pilot deployment.
- [ ] A customer pilot is scoped, authorized and onboarded.
- [ ] Production domain smoke test passes after deployment.
- [ ] Final release review records the commit SHA, deployment ID, evidence and approver.

**Release rule:** any unchecked item is a no-go for paid customer onboarding. The current branch is a development build.
