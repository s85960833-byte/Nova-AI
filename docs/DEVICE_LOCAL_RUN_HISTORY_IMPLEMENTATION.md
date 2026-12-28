# Device-local specialist run history — implementation slice

Date: 28 December 2026  
Branch: `feature/opspilot-device-vault`  
Status: **implemented in an unmerged feature branch; not Production-approved**

## What changed

- The workspace loads `/device-vault.js` and creates or unlocks a passphrase-protected IndexedDB vault.
- Specialist run input/output history is encrypted in the browser before storage. Encryption uses AES-256-GCM with a new 96-bit IV per record and a key derived with PBKDF2-HMAC-SHA-256 (310,000 iterations).
- The vault provides five-minute inactivity lock, encrypted JSON backup, passphrase-protected restore to an empty vault, and an explicit local erase action.
- The specialist endpoint returns its result to the authenticated browser but no longer inserts the prompt or result into the OpsPilot specialist-run table. Its GET history endpoint returns an empty `device_local` marker. The browser reads history only from the local vault.
- The workspace requires an explicit checkbox before sending task/context text to the configured model provider.

## Data that still leaves the device

The task and optional context are sent to the OpsPilot API and then the configured external model provider for inference. Per-user quota metadata and tenant authorization lookups still use Supabase. This is **not** on-device inference and is **not** zero data egress.

## Data that is still remote

Company/workspace records, tenant memberships and invitations, approvals and sign-offs, approval audit events, incident records/events, and Nylas integration operations remain on remote services. These features do not satisfy the complete local-only requirement.

Historical run records from earlier preview versions may remain in Supabase. This implementation does not delete or inspect historic records; any deletion needs a separately approved retention and backup plan.

## Verification limits

The added automated vault smoke test exercises cryptography and the vault lifecycle through an in-memory storage adapter. It does not replace browser-level Android IndexedDB testing, backup recovery testing on physical devices, penetration testing, review of provider retention terms, or customer acceptance. The feature branch has not been merged to main and has not been deployed to Production.
