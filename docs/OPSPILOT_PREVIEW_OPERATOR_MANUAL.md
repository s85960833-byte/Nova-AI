# OpsPilot Preview Operator Manual

**Status:** Preview-only operating guide. This is not a production release or a promise of autonomous operations.  
**Reviewed:** 27 December 2026

## 1. What OpsPilot currently does

OpsPilot is a three-specialist workspace:

- **OpsPilot:** helps review operator-supplied operational notes and prepare incident or technician-escalation drafts.
- **Marketing Agent:** prepares campaign briefs, content variants, audience hypotheses, and measurement plans.
- **RevOps AI Studio:** reviews supplied sales context and prepares pipeline or follow-up drafts.

The current product is **recommendation-only**. A human must review the output. The product does not control machinery, PLCs, robots, production systems, or external services. It does not send emails or publish campaigns. Approval and audit records document decisions; they do not perform external actions.

The public demo uses fictional sample data. Do not interpret a demo result as a live customer integration.

## 2. Access and account setup

1. Open the authorized Vercel Preview branch URL: `https://nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app`. Preview access requires the Vercel team's SSO; do not share a public bypass link.
2. Sign in using an authorized test account. Where email confirmation is enabled, complete the confirmation from the mailbox before signing in.
3. Create a company workspace with a clear name. Keep each company in its own workspace.
4. Select the active workspace before running a specialist or reviewing its incidents.

The CI browser tests cover signup states and workspace flows with isolated fixtures. A complete real-mailbox signup and email-confirmation journey has not yet been accepted as a customer test.

## 3. Running a specialist

1. Select **OpsPilot**, **Marketing Agent**, or **RevOps AI Studio**.
2. Enter a specific task in the task field.
3. Add only the context needed for that task.
4. Submit the run and review the returned draft.
5. Verify facts, dates, amounts, assumptions, and recommendations before relying on the result.

Use synthetic or anonymized sample data during preview testing. Do not submit passwords, API keys, personal data, confidential customer documents, or production telemetry until the required customer authorization, data-processing terms, access controls, and retention rules have been agreed.

## 4. Recording an incident

1. Select the company workspace in the incident registry.
2. Enter the asset reference, title, summary, source, and severity.
3. Confirm that the customer has authorized the incident record before submitting it.
4. Review the incident timeline and audit events after creation.
5. Make status changes only when the evidence requirements shown in the interface have been met.

P0/P1 resolution requires a qualified human confirmation. OpsPilot is not an emergency-response service and must not replace established safety procedures, an operator, or a qualified technician. The incident registry records information; it does not issue machine commands or dispatch personnel.

## 5. Approvals and audit history

Approval and audit panels show recorded decisions and events available to the signed-in user. They are evidence and governance records only. They do not send an email, publish content, alter a CRM, change equipment state, or trigger an external workflow.

## 6. Gmail connection status

Gmail OAuth is **not enabled in the current Preview environment**. The deployed OAuth initiation and callback routes return `google_oauth_not_configured` because the Google OAuth Client ID and Client Secret are still missing. Do not tell a customer that Gmail is connected.

A Preview `GOOGLE_OAUTH_REDIRECT_URI` value has been preconfigured to the stable branch URL with callback path `/api/google-oauth-callback`. Add that exact URI as an authorized redirect URI in the Google Cloud OAuth client. The remaining required server-side Vercel Preview variables are:

- `GOOGLE_OAUTH_CLIENT_ID`
- `GOOGLE_OAUTH_CLIENT_SECRET`

The Google Cloud OAuth consent screen and authorized test mailbox must also be configured. Never put credentials in Git, browser code, a ticket, or chat. Once the client ID/secret and mailbox are ready, test consent, callback state validation, owner binding, encrypted token storage, token refresh, and read-only Gmail retrieval.

## 7. Current environment status

The latest manually created Preview deployment is `dpl_7Gjn7HjWdCuqucPRNFXMRHr62Ps2`, READY from feature-branch commit `852545566a544fe09dd6d0b0d8722b708e444436` in Mumbai (`bom1`). The current documentation head is `0158f4a958705fb2dd7a1a6f54ecc7f75e4890bb`; no application runtime code changed after the deployed commit. Preview `/api/health` returns HTTP 200 / `configured`; the workspace, public demo, synthetic factory demo, and tenant-admin pages return HTTP 200; anonymous account, tenant, specialist-run, incident, approval, audit, and invitation APIs return HTTP 401. These are anonymous access and configuration checks only. A real mailbox click-through and authenticated Gemini inference/run-history test have not been accepted. Vercel environment metadata contains Preview and Production Gemini API key entries, but secret values are not exposed or inspected. The server-side default model is `gemini-helium`; set `GEMINI_MODEL` only when a reviewed model override is required.

A separate `opspilot-production` Supabase project now exists in Mumbai and has the OpsPilot database schema with RLS and FORCE RLS enabled on all 11 OpsPilot tables; `anon` has no table privileges. This verifies database structure/security settings only. The Vercel Production deployment still runs an older `main` commit, and authenticated app/model acceptance, customer isolation, backups, and operational readiness remain outstanding. Do not treat Production as ready for customer data or paid use.

## 8. Public-page analytics

Vercel Web Analytics is enabled at project level and instrumented in this feature-branch Preview on the public landing page, local builder, and public demo pages only. It measures anonymized page views and aggregate referrer/device/browser/country information without analytics cookies. Workspace, company-access, and admin pages are not tagged. The current Production deployment is still an older main-branch build without this instrumentation. Hobby includes 50,000 events per month across the team with no overage charges; after a 3-day grace period, collection pauses for 7 days. This is visitor analytics, not uptime monitoring or an alerting service. See [Privacy Notice](../privacy.html) for details.

## 9. Safe-use and data boundaries

- Use only accounts and workspaces you are authorized to access.
- Keep credentials and encryption keys in server-side secret storage.
- Use least-privilege access and do not share workspace invitation links publicly.
- Treat unverified, stale, user-asserted, or incomplete evidence as unverified.
- Do not connect real operational technology or customer systems without a signed scope, customer authorization, vendor-approved credentials, and a separately reviewed connector.
- Keep qualified humans responsible for all safety-critical decisions.

## 10. Known limitations

- Gmail OAuth credentials are not configured; the Preview callback URI is prepared, but no live Gmail mailbox connection has been demonstrated.
- Outlook, CRM, ads-platform, and operational-technology connectors are not part of the verified Preview acceptance.
- A real customer account, mailbox confirmation, two-account tenant-isolation journey, and authenticated application-level end-to-end run remain to be tested.
- External uptime alerts, managed-backup verification, and a restore drill remain incomplete.
- Production readiness and customer acceptance have not been granted.

For release status and customer handoff gates, see [OpsPilot Customer Pilot Handoff and Release Gates](OPSPILOT_CUSTOMER_PILOT_HANDOFF_AND_RELEASE_GATES.md).


### Latest operational notes — 27 December 2026

- Latest checked PR #12 head: `0158f4a958705fb2dd7a1a6f54ecc7f75e4890bb`; PR remains open and unmerged. The current push and PR Website/PostgreSQL CI runs passed on the preceding documentation head; no application code changed in the later documentation-only commits.
- Preview health is configured and the tested anonymous APIs reject access as expected. This does not prove authenticated company access or live model execution.
- Development Supabase has one Auth Security warning: leaked-password protection is disabled. Supabase's current documentation lists this feature as available on Pro and above. The connected database tool cannot write Auth dashboard settings.
- GitHub reports `main.protected=false`; the current GitHub integration cannot change repository branch protection.
- The Production Vercel deployment still serves an older `main` commit and its live health endpoint reports `setup_required`. Do not use it for customer data or paid delivery.
- Google OAuth/Gmail is explicitly excluded from the current work pass at the user's request; do not configure credentials or test the OAuth flow.
