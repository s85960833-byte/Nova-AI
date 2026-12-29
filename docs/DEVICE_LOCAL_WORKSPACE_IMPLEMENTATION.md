# OpsPilot device-local workspace implementation

Date: 29 December 2026  
Branch: `feature/opspilot-device-local-workspaces`  
PR: [#21 — Store OpsPilot workspaces, incidents and approvals in the device vault](https://github.com/s85960833-byte/Nova-AI/pull/21)  
Status: **Draft feature branch; CI and device/customer acceptance required; not Production-approved**

## Local records implemented in this branch

The protected OpsPilot workspace now uses the encrypted browser/device vault for:

- Company workspace names and local owner/manager role assignment.
- Incident records, incident lifecycle updates, and incident event notes.
- Approval proposals, Owner/Manager sign-offs, and local audit notes.
- Specialist run history.

All of these records are serialized into the vault and encrypted with AES-256-GCM before being written to IndexedDB. Existing vault record updates are re-encrypted with a fresh IV and retain the original creation timestamp. An encrypted vault backup can be exported and restored using the vault passphrase.

## Identity and access model

- Supabase Auth continues to verify the signed-in account identity.
- A local workspace owner assigns one manager email inside the encrypted vault.
- The manager must sign in as that verified account and unlock the same vault on the same browser/device (or restore an owner-exported encrypted backup into a separate device, with the practical limitations described below).
- Local list/read/update functions check the current authenticated account against the stored owner ID or assigned manager email.
- Approval completion requires distinct authenticated account IDs: one Owner and one Manager. The same account cannot sign both roles.

This is a device-local role model, not a hosted tenant invitation service. It does not sync local role assignments between devices. The browser/device vault and local assignment metadata remain under the control of whoever can unlock and run code in that browser.

## Server-side data boundary

The workspace's tenant, approval, audit and incident browser flows no longer call the corresponding Supabase-backed OpsPilot APIs. Local workspace IDs and business content are not sent in the specialist-run request. The server still verifies account sessions and consumes run-quota metadata. When the user explicitly accepts an AI run, task/context are sent to the configured AI provider for inference.

Google OAuth and Google Gmail connection endpoints return HTTP 410 by default because the legacy flow stored customer OAuth refresh tokens in Supabase. The optional Nylas inbox preview remains an external provider read: message summaries are rendered transiently and are not saved to the local vault. Nylas sending remains disabled by default.

## Important limitations

- This feature branch does not delete or inspect historical business records written to Supabase by earlier Preview builds.
- Legacy authenticated API handlers and Supabase tables remain in source/database for historical compatibility, but the tenant, invitation, approval and incident routes now return HTTP 410 by default with `device_local_storage_required`. - Google OAuth and the Google Gmail message provider also return HTTP 410 by default with `device_local_storage_required`; Nylas Sandbox read-only preview is the only mailbox provider retained in the workspace. They can only be re-enabled by explicitly setting `OPS_PILOT_CLOUD_RECORDS_ENABLED=true` in a deployment. That opt-in is not configured on the current Vercel Preview/Production environments as of this snapshot; verify again before release.
- The local audit log is encrypted at rest but is not server-attested, externally immutable, or legally tamper-proof. A person who controls the browser, source code, browser profile, or vault passphrase may alter or erase local records.
- Local Owner/Manager sign-offs are not a substitute for an independently hosted approval authority if the buyer requires non-repudiation or regulated audit evidence.
- Sharing one encrypted backup with a manager duplicates the entire vault. Separate-device synchronization and merge/conflict handling are not implemented.
- AI inference is not on-device. Provider retention/training/region/deletion terms have not been accepted in this work pass.
- Android IndexedDB eviction/recovery, real-device backup restore, XSS review, independent security/privacy review, buyer-owned installation, external monitoring and real customer acceptance remain open.
- Existing email integration is optional and external; mailbox content may be transmitted by the provider integration even though OpsPilot does not save it in the vault.

## Release rule

Do not advertise this branch as zero-egress, fully offline, independently tamper-proof, or Production-ready. Do not merge to `main`, deploy Production, apply Production migrations, or accept live customer data until the server-side API storage boundary, exact-head CI, Android recovery tests, provider terms, security review, and owner/customer acceptance gates are closed.
