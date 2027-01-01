> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
> **Current implementation snapshot — 29 December 2026:** PR #21 adds encrypted device-local workspaces, incidents/events, approval proposals/sign-offs, local audit notes, and run history. The workspace page no longer calls the Supabase-backed tenant, approval, incident, or audit APIs; local workspace IDs are not sent to the inference endpoint. Owner and assigned Manager must sign in as distinct verified accounts and unlock the same device vault. Local sign-offs/audit notes are encrypted at rest but are not server-attested or legally tamper-proof. Supabase Auth/session and run-quota metadata remain remote; task/context is sent to the configured AI provider for inference; Nylas inbox previews remain optional external provider reads. Historical cloud records are not deleted. **Legacy API handlers and Supabase tables still exist in source/database, but the tenant, invitation, approval and incident API routes now return HTTP 410 `device_local_storage_required` by default. The shared policy returns HTTP 410 in deployed runtimes even if the retired opt-in variable is set. The opt-in is accepted only when `NODE_ENV=test` for isolated legacy regression tests; it cannot re-enable cloud persistence in Preview/Production. Historical cloud records are not deleted. This PR is Draft and not Production-approved.**
>
# OpsPilot Local-First and Zero-Persistent-Storage Architecture

Status: **partial feature-branch implementation; complete local-first requirement NOT YET IMPLEMENTED**

This document records the product requirement approved for OpsPilot: the public demo opens without sign-in, while customer information is kept on the customer's own device wherever technically possible. OpsPilot must not retain customer business content in its own database, object storage, logs, analytics, or backups.

## Product modes

### 1. Public demo
- Open directly from the website without an account or sign-in.
- Use fictional, bundled sample data only.
- Do not accept real customer records, credentials, mailbox content, documents, or confidential text.
- Do not write demo input/output to a database, analytics event, application log, browser sync, or server cache.
- Apply abuse controls that do not require collecting customer content (for example, request limits and coarse operational counters).

### 2. Customer agent
- Customer data, run history, drafts, approvals, incident notes, and audit history should be stored locally on the customer's device in an encrypted browser/device vault (IndexedDB + Web Crypto or an equivalent native secure-storage layer).
- Do not persist customer content in OpsPilot-owned Supabase tables, Vercel storage, object storage, queues, traces, analytics, crash reports, or backups.
- Keep customer data on-device by default. Any optional export or transfer must be initiated by the customer and clearly identified.
- Provide local delete, export, and device-reset/recovery guidance. Explain that clearing browser data or losing a device may remove local records unless the customer made an encrypted export.
- A device change must not silently copy customer records to OpsPilot infrastructure.

## Processing boundary — important distinction

A server-hosted AI model cannot process a prompt without receiving the prompt. Until a verified on-device model is implemented, a customer request may be transmitted transiently to the OpsPilot API and then to the selected AI provider for inference.

For the server-assisted mode:
- Transmit only the minimum fields needed for the selected task, after explicit user action and a clear disclosure.
- Do not write request bodies, prompts, outputs, attachments, or provider responses to logs, traces, analytics, caches, or persistent queues.
- Disable request-body logging and redact sensitive headers; verify this at the hosting platform and provider.
- Do not claim that data never leaves the device. State that it is transmitted for the requested inference and is not intentionally retained by OpsPilot.
- Verify the AI provider's retention, abuse-monitoring, training, region, and deletion terms before enabling customer data. If those terms cannot meet the agreed privacy promise, disable server-assisted processing for customer data.
- Offer a true on-device inference mode only after its model, device requirements, offline behavior, and quality have been tested.

## Security requirements for local storage

- Encrypt records before writing them to IndexedDB using Web Crypto AES-GCM with a fresh IV per record.
- Generate and protect the encryption key on the device; do not send it to OpsPilot or store it in a server database.
- Prefer a non-extractable CryptoKey held by the device/browser secure context. Clearly explain the limits: same-origin script compromise (including XSS), compromised devices, browser extensions, and unlocked-device access can expose data while the app is in use.
- Enforce HTTPS, a strict Content Security Policy, dependency minimization, output encoding, and safe DOM APIs.
- Never put secrets, provider API keys, refresh tokens, or customer integration credentials in localStorage, IndexedDB, URLs, or client JavaScript. Integrations must use a separately reviewed customer-controlled authorization flow.
- Provide an inactivity lock and explicit local-vault reset. Do not imply that a browser vault is equivalent to hardware-backed native secure storage.
- Provide customer-controlled encrypted export/import for recovery, with the recovery key/passphrase remaining with the customer.

## Identity and access

- The public demo does not need sign-in.
- Paid customer access still needs an authorization boundary, but it need not use Gmail magic links. Evaluate customer-provisioned device enrollment, passkeys/WebAuthn, or a customer-controlled deployment.
- Never make private customer data public merely to remove a sign-in screen.
- Device entitlement and subscription checks must not grant access to another customer's local vault.
- No unauthenticated endpoint may read, list, mutate, or export another customer's records.

## Existing implementation that must be replaced or re-scoped

The current feature branch is not local-first:
- `api/specialist-run.js` no longer stores new prompt/result history in Supabase; it still validates the authenticated session, consumes server-side run-quota metadata, and sends the explicitly authorized prompt/context to the configured external model provider.
- The current `ops-pilot-workspace.html` page stores workspaces, incidents/events, approvals/sign-offs, audit notes, and run history in the encrypted device vault and no longer calls the corresponding Supabase-backed API routes. Legacy API handlers and remote tables still exist, but tenant, invitation, approval and incident routes fail closed with HTTP 410 unless `OPS_PILOT_CLOUD_RECORDS_ENABLED=true` is explicitly set.
- `ops-pilot.html` now routes visitors directly to the no-login fictional-data public demo. Magic-link and Google OAuth callbacks are forwarded to `ops-pilot-workspace.html`, which retains the protected, authenticated workspace and its server-backed records.
- The current model runtime is server-assisted and sends the task to a configured external model provider.

These paths must not be described as satisfying the no-persistent-customer-storage requirement until redesigned and verified. Existing auth and tenant checks must remain in place until an alternative customer access-control design has passed security review.

## Verified implementation slice — feature branch only (28 December 2026)

The branch `feature/opspilot-device-vault` now contains a first, limited device-local history slice. It is not merged to the parent branch or deployed to Production.

- `device-vault.js` stores specialist run records in IndexedDB after AES-256-GCM encryption. A passphrase-derived key uses PBKDF2-HMAC-SHA-256 (310,000 iterations); the key is not stored in Supabase. Each record gets a fresh 96-bit IV and authenticated record identity/type.
- The vault supports passphrase unlock, five-minute inactivity lock, encrypted JSON backup, passphrase-protected restore into an empty vault, and local erase.
- `api/specialist-run.js` no longer inserts specialist prompt/result content into `ops_pilot_specialist_runs`; its history GET returns an empty device-local marker. The client retains history in the encrypted vault.
- The UI requires an explicit acknowledgement that task/context text is sent to the configured external model provider. Server-side per-user quota counters and tenant authorization checks remain metadata operations.
- This does **not** make all OpsPilot data local-first. Company workspaces, approval payloads/sign-offs, audit events, incident records, tenant memberships/invitations and Nylas mailbox access still use remote services. Historical specialist run records created by earlier preview versions have not been deleted. This code does not inspect or delete them.
- Automated Node tests use an in-memory storage adapter. Real Android browser IndexedDB, browser eviction, backup file handling, multi-tab locking, XSS review, provider retention terms and customer acceptance still require separate tests/review.

## Release acceptance gates

1. Public demo opens directly, uses fictional sample data, and has no login gate or customer-data persistence.
2. Customer app stores all supported customer content locally, encrypted at rest, and survives refresh/reopen on the same device.
3. Automated tests prove no customer content is written to Supabase, server storage, logs, analytics, traces, caches, or backups.
4. Network inspection proves exactly which fields leave the device during an AI request; the UI discloses this before the first such request.
5. Provider retention/training/region terms are reviewed and match the customer promise; otherwise customer-data inference remains disabled.
6. Local export/import, delete, inactivity lock, and loss/recovery behavior are tested on supported Android browsers.
7. Multi-customer isolation and authorization tests pass; removing Gmail sign-in must not remove customer data boundaries.
8. Independent security and privacy review, plus customer acceptance, are complete before production release.

**Release status:** NO-GO for claiming local-first, zero-persistent-storage, or production readiness until all applicable gates above are evidenced.

## Exact-head verification — 29 December 2026, 15:01 IST

Commit `76cb91ea924cea6c8df185989112262a82adb4f5` passed [GitHub Actions run 52440640685](https://github.com/s85960833-byte/Nova-AI/actions/runs/52440640685): source validation, clean 38-migration PostgreSQL 17 rehearsal, JavaScript syntax, desktop/mobile Playwright, customer-owned Docker build/runtime smoke, SPDX SBOM generation and artifact archive. The SBOM artifact is `opspilot-image-sbom-76cb91ea924cea6c8df185989112262a82adb4f5` (ID `18110632263`).

The matching Vercel Preview deployment `dpl_6PhkTot1GJYoQQ3YR3ehKMQjAsbg` is **READY** at [the OpsPilot workspace preview](https://nova-agent-studio-mu4lb3lil-shreyansh-a9b6.vercel.app/ops-pilot-workspace.html). Preview `/api/health` reports `configured`; that is configuration evidence only, not a live authenticated inference test. Direct unauthenticated requests to the eight guarded legacy business-record/OAuth routes listed in the implementation document returned HTTP 410 `device_local_storage_required`.

**Still not proven:** authenticated end-to-end use on a physical Android device; vault backup/restore across actual devices; authenticated live Gemini inference and provider data terms; Nylas mailbox ownership/read verification; XSS/independent security review; historical Supabase data inventory/deletion; buyer-owned installation; two-customer isolation and customer acceptance. The device-local vault is not a synchronized multi-device tenant database and its local audit/sign-off records are not independent tamper-proof evidence. Keep synthetic data only until these gates are closed.

## Follow-up security and exact-head verification — 29 December 2026, 15:06 IST

Current PR head: `d104e5bfdc9cc90727b21889362ab23e085b86cd`.

- [Website checks run 52492584849](https://github.com/s85960833-byte/Nova-AI/actions/runs/52492584849) passed on this PR head. This run includes the new local workspace unit coverage, the retired cloud-record policy guard, and the test-mode-only legacy regression workflow configuration.
- The shared cloud-record policy accepts `OPS_PILOT_CLOUD_RECORDS_ENABLED=true` only when `NODE_ENV=test`. In deployed Preview/Production runtimes it always returns HTTP 410, even if the variable is present.
- The CI run completed successfully, including migration rehearsal, syntax, desktop/mobile browser tests, customer-owned Docker smoke, and SBOM generation/archive.
- The exact-head Preview deployment is [available here](https://nova-agent-studio-cehg7xhp7-shreyansh-a9b6.vercel.app/ops-pilot-workspace.html), deployment ID `dpl_ENta7pEw1SfR9xCPiUZYJTEjK9LV`, state **READY**, commit matches the PR head.
- Direct Preview checks again returned HTTP 410 `device_local_storage_required` for the legacy tenant, invitation, approval, incident, Google OAuth, Gmail, and audit endpoints; `/api/health` reports configuration readiness only.

PR #21 remains Draft/open/unmerged. This does not certify live authenticated inference, Android device recovery, independent security/privacy review, historical data deletion, or customer acceptance. Do not use real customer confidential data on this Preview.

