> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
# OpsPilot Nylas Email Preview

**Status:** Preview-only Nylas v3 integration implemented on PR #17, with CI smoke coverage and a READY Vercel Preview. It remains unaccepted: the mailbox owner has not completed a live valid-grant/inbox-read test, and no email has been sent. Not production-ready.

## Purpose

This integration uses the Nylas v3 Messages API for one explicitly configured Sandbox mailbox. Nylas requests are made server-side; the API key is never returned to the browser.

Official API references:
- Get grant: https://developer.nylas.com/docs/reference/api/manage-grants/get_grant_by_id/
- Grant lifecycle and expired-grant recovery: https://developer.nylas.com/docs/dev-guide/best-practices/grant-lifecycle/
- List messages: https://developer.nylas.com/docs/reference/api/messages/get-messages/
- Send message: https://developer.nylas.com/docs/reference/api/messages/send-message/
- Dashboard quickstart: https://developer.nylas.com/docs/v3/getting-started/dashboard/

## Server-side environment

Configure these only in the deployment's encrypted environment-variable settings:

- `NYLAS_API_KEY`: Nylas application API key.
- `NYLAS_GRANT_ID`: grant ID for the connected Sandbox mailbox.
- `NYLAS_OWNER_EMAIL`: optional owner-email pin. When set, it must match the email returned by Nylas for the grant. When omitted, the server derives the mailbox owner from the grant itself.
- `NYLAS_API_URI`: `https://api.us.nylas.com` by default; EU applications use `https://api.eu.nylas.com`.
- `NYLAS_SEND_ENABLED`: keep `false` until the Sandbox read test and an explicit send test are separately approved.

Never place the API key or grant ID in browser code, Git, chat, screenshots, or a public issue. Do not use a production mailbox for this preview. The Preview environment contains Nylas key/grant entries, but the API key remains masked and environment-variable presence does not establish that the grant is valid.

## Owner-controlled Preview acceptance

1. Approve access to the Vercel team and open the SSO-protected PR #17 Preview.
2. Confirm the exact callback `https://nova-agent-studio-git-feature-opspilot-ny-ce5974-shreyansh-a9b6.vercel.app/ops-pilot.html` is in Supabase Development → Auth → URL Configuration → Redirect URLs.
3. Sign in with an authorized OpsPilot test account and have the mailbox owner authorize the Nylas Sandbox mailbox using only the scopes required for reading and separately approved sending.
4. Store the Nylas API key and grant ID only in the Vercel Preview Secret/environment settings; never paste them into chat or source control.
5. With `NYLAS_SEND_ENABLED=false`, verify an authenticated GET to the Nylas inbox route returns only the owner-bound mailbox's bounded message summaries and that the grant is reported as valid. A failed/expired grant must be re-authenticated.
6. Keep sending disabled. Any future test send requires separate explicit approval and a human-confirmed recipient, subject, and body.

Supabase's hosted Auth allow-list is distinct from the Vercel app-level callback map. The latter is configured, but hosted Auth acceptance remains outstanding.

## Preview API

- `GET /api/gmail-messages?provider=nylas`: verifies the Nylas grant reports `grant_status: valid`, compares the authenticated OpsPilot session email with the grant email, then returns at most 10 recent message summaries. Invalid/expired grants fail closed with `409 nylas_grant_invalid`; the owner must re-authenticate the mailbox before reading again.
- `POST /api/gmail-messages?provider=nylas`: sends only when `NYLAS_SEND_ENABLED=true`, the authenticated account matches the grant owner, and the request includes `confirm_send: true` plus a valid recipient, subject, and body.

Example request body (do not send automatically from an AI model):
```json
{
  "confirm_send": true,
  "to": "test-recipient@example.test",
  "subject": "OpsPilot sandbox test",
  "body": "This is an explicitly approved Sandbox test."
}
```

The send endpoint is intentionally disabled by default. The UI must show the exact recipient, subject, and body and require a separate human confirmation immediately before sending. Agent output alone is never authorization to send.

## Permission boundary

Request only the provider permissions required for the chosen preview:
- Gmail: read messages and send messages.
- Microsoft: read mail and send mail.

Do not request Contacts or Calendar scopes. Do not request Gmail modify or Microsoft Mail.ReadWrite for this preview: those broader permissions can change or delete mailbox content and are not needed for reading and sending. If the connected Nylas grant was authorized with broader scopes, disconnect/revoke it and reconnect with narrower scopes before using real mailbox data.

## Current limitations

- Single owner-bound grant only; this is not multi-tenant mailbox storage.
- No automatic sending, bulk sending, attachments, mailbox modification, deletion, calendar, or contacts.
- No customer data should be used until security/privacy review and provider terms are approved.
- Sandbox acceptance requires an owner-controlled test mailbox, a valid Nylas grant (`grant_status: valid`) and successful owner-authenticated read verification. A test send is not required for the current read-only Preview acceptance; sending stays disabled unless a separate explicit approval is recorded. If Nylas reports `grant_status: invalid`, re-authenticate the same grant; do not delete it as a recovery shortcut.
- Production deployment, remote database migrations, and paid customer use remain out of scope.
