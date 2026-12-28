# OpsPilot Nylas Email Preview

**Status:** Preview-only backend scaffold. Not production-ready.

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

Never place the API key or grant ID in browser code, Git, chat, screenshots, or a public issue. Do not use a production mailbox for this preview.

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
- Sandbox acceptance requires an owner-controlled test mailbox, a valid Nylas grant (`grant_status: valid`), successful owner-authenticated read verification, and a separate explicitly approved send to a test recipient. If Nylas reports `grant_status: invalid`, re-authenticate the same grant; do not delete it as a recovery shortcut.
- Production deployment, remote database migrations, and paid customer use remain out of scope.
