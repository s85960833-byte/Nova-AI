> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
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

The optional Nylas inbox preview is an external provider read. Message summaries are rendered transiently and are not saved to the local device vault. Sending remains disabled by default and no email has been sent by this change.

## Important limitations

- This feature branch does not delete or inspect historical business records written to Supabase by earlier Preview builds.
- Legacy authenticated API handlers and Supabase tables remain in source/database for historical compatibility, but the tenant, invitation, approval and incident routes now return HTTP 410 by default with `device_local_storage_required`. The shared policy returns HTTP 410 in deployed runtimes even if the retired opt-in variable is set. The opt-in is accepted only when `NODE_ENV=test` for isolated legacy regression tests; it cannot re-enable cloud persistence in Preview/Production.
- The local audit log is encrypted at rest but is not server-attested, externally immutable, or legally tamper-proof. A person who controls the browser, source code, browser profile, or vault passphrase may alter or erase local records.
- Local Owner/Manager sign-offs are not a substitute for an independently hosted approval authority if the buyer requires non-repudiation or regulated audit evidence.
- Sharing one encrypted backup with a manager duplicates the entire vault. Separate-device synchronization and merge/conflict handling are not implemented.
- AI inference is not on-device. Provider retention/training/region/deletion terms have not been accepted in this work pass.
- Android IndexedDB eviction/recovery, real-device backup restore, XSS review, independent security/privacy review, buyer-owned installation, external monitoring and real customer acceptance remain open.
- Existing email integration is optional and external; mailbox content may be transmitted by the provider integration even though OpsPilot does not save it in the vault.

## Release rule

Do not advertise this branch as zero-egress, fully offline, independently tamper-proof, or Production-ready. Do not merge to `main`, deploy Production, apply Production migrations, or accept live customer data until the server-side API storage boundary, exact-head CI, Android recovery tests, provider terms, security review, and owner/customer acceptance gates are closed.

## Verification snapshot — 29 December 2026, 15:01 IST

Exact commit: `76cb91ea924cea6c8df185989112262a82adb4f5`.

- GitHub Actions run [52440640685](https://github.com/s85960833-byte/Nova-AI/actions/runs/52440640685) completed with **SUCCESS** on this exact commit.
- Passed: website/source validation; clean 38-migration PostgreSQL 17 rehearsal; inline JavaScript syntax; desktop and mobile Playwright browser tests; customer-owned Docker build/runtime smoke; SPDX SBOM generation and artifact archive.
- SBOM artifact: `opspilot-image-sbom-76cb91ea924cea6c8df185989112262a82adb4f5` (artifact ID `18110632263`; expires 28 January 2027).
- Exact-commit Vercel Preview: [open OpsPilot workspace](https://nova-agent-studio-mu4lb3lil-shreyansh-a9b6.vercel.app/ops-pilot-workspace.html). Deployment ID: `dpl_6PhkTot1GJYoQQ3YR3ehKMQjAsbg`; state **READY**; commit matches the CI-tested SHA.
- Preview `/api/health` returned `configured`, with encrypted workspace and specialist-run capabilities enabled. This reports configuration, not a successful live Gemini inference.
- Direct unauthenticated checks of `/api/tenants`, `/api/tenant-invitations`, `/api/approvals`, `/api/ops-incidents`, `/api/google-oauth`, `/api/gmail-messages`, `/api/audit-events`, and `/api/ops-incident-events` returned HTTP 410 with `device_local_storage_required`. These checks confirm the default route guard, not authenticated user acceptance.

The CI pass does not close physical Android IndexedDB/recovery, authenticated Gemini provider-retention review, real mailbox verification, buyer-owned fresh installation, customer acceptance, independent security review, or Production release gates. PR #21 remains Draft/open/unmerged. No Production deployment, Production database migration, or external email send was performed.

## Follow-up security and exact-head verification — 29 December 2026, 15:06 IST

Current PR head: `d104e5bfdc9cc90727b21889362ab23e085b86cd`.

- [Website checks run 52492584849](https://github.com/s85960833-byte/Nova-AI/actions/runs/52492584849) passed on this PR head. This run includes the new local workspace unit coverage, the retired cloud-record policy guard, and the test-mode-only legacy regression workflow configuration.
- The shared cloud-record policy accepts `OPS_PILOT_CLOUD_RECORDS_ENABLED=true` only when `NODE_ENV=test`. In deployed Preview/Production runtimes it always returns HTTP 410, even if the variable is present.
- The CI run completed successfully, including migration rehearsal, syntax, desktop/mobile browser tests, customer-owned Docker smoke, and SBOM generation/archive.
- The exact-head Preview deployment is [available here](https://nova-agent-studio-cehg7xhp7-shreyansh-a9b6.vercel.app/ops-pilot-workspace.html), deployment ID `dpl_ENta7pEw1SfR9xCPiUZYJTEjK9LV`, state **READY**, commit matches the PR head.
- Direct Preview checks again returned HTTP 410 `device_local_storage_required` for the legacy tenant, invitation, approval, incident, Google OAuth, Gmail, and audit endpoints; `/api/health` reports configuration readiness only.

PR #21 remains Draft/open/unmerged. This does not certify live authenticated inference, Android device recovery, independent security/privacy review, historical data deletion, or customer acceptance. Do not use real customer confidential data on this Preview.

