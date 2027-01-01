> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
> **Latest exact-image SBOM review — 30 December 2026 (IST).**
>
> **GitHub Actions evidence:** PR #21 Website checks run `52778939292` completed SUCCESS. The exact candidate customer-owned Docker image was smoke-tested, then scanned by Syft 1.54.0 and archived. Artifact name: `opspilot-image-sbom-ecd85439908e0eef662c79ace40ff10e567cba1c`; artifact ID: `18253755006`; ZIP size: 13,456 bytes; expiry: 29 January 2027. Archive SHA-256: `fe1a1e228e3177c787dc8ac062c3d214b7fd4f017041a7a7b12e868e2fb5bf95`. SPDX JSON SHA-256: `6db548876803105f4e953ca7aac22d3ea3a707f06020bc1741c8edbd1bd6a2c5`.
>
> **SPDX contents:** SPDX 2.3; 21 package records; 83 file records; 151 relationships. The 21 declared licence expressions comprise GPL-2.0-only (8), GPL-2.0-or-later AND LGPL-2.1-or-later (3), MIT AND BSD-2-Clause AND GPL-2.0-or-later (1), Apache-2.0 (2), MIT (3), MPL-2.0 AND MIT (1), Zlib (1), and NOASSERTION (2). Twelve package records declare GPL-family expressions; one more declares MPL-2.0 together with MIT. All 21 `licenseConcluded` fields are `NOASSERTION`; the SBOM does not make a legal conclusion.
>
> **Unasserted records:** `node` 26.15.1 and the root image record have `licenseDeclared=NOASSERTION` and `licenseConcluded=NOASSERTION`. The package inventory also includes Alpine/BusyBox/apk-tools, GCC runtime libraries, musl and OpenSSL components. This is an engineering inventory, not a package notice bundle or compatibility opinion. Confirm package-specific notices/source obligations and Node upstream licensing with counsel before redistributing the image.
>
> **Release gate:** Exact-image vulnerability scanning, package notice/source bundle validation, legal/IP chain-of-title review and counsel sign-off remain OPEN. Do not mark licensing cleared based only on this SBOM.
>
> ---
>
# OpsPilot customer container — SBOM and licence inventory

Date: 29 December 2026  
Branch: `feature/opspilot-device-local-workspaces`  
Runtime Dockerfile base: `node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33`

## Runtime image inventory

The Dockerfile removes the bundled npm CLI, its `npm`/ `npx` launchers, and the npm dependency tree because the application starts with Node directly and does not invoke npm at runtime.

The exact-head CI run [52493578579](https://github.com/s85960833-byte/Nova-AI/actions/runs/52493578579) built and smoke-tested the customer-owned image, generated an SPDX 2.3 SBOM with Syft 1.54.0, and archived it.

- Artifact: `opspilot-image-sbom-7c00926d9e4b1533c8adae2542241f5c523913a2`
- Artifact ID: `18133520816`
- Package records: 21.
- Declared licence expressions: 19 records.
- `NOASSERTION`: 2 records — the Node runtime record and the root image/container record. Node.js upstream states its runtime is MIT-licensed, while also identifying separately licensed bundled dependencies; the SBOM has not normalized that upstream declaration into its Node package record.
- No npm package tree appears in the rebuilt runtime SBOM after removing npm.

## Declared licence groups in the SBOM

| SPDX expression | Package records |
|---|---:|
| GPL-2.0-only | 8 |
| (GPL-2.0-or-later AND LGPL-2.1-or-later) | 3 |
| (MIT AND BSD-2-Clause AND GPL-2.0-or-later) | 1 |
| Apache-2.0 | 2 |
| MIT | 3 |
| (MPL-2.0 AND MIT) | 1 |
| Zlib | 1 |
| NOASSERTION | 2 |

GPL-family records are from Alpine/base runtime packages such as BusyBox, apk-tools, libgcc/libstdc++, and musl-utils. Their presence is not itself evidence of a violation; any redistribution must preserve applicable licence notices and satisfy the corresponding source/notice obligations. The exact obligations depend on the package, linkage, distribution method, and whether modified binaries or source are supplied.

## Important limits of this review

- This is an inventory review of the generated image SBOM, not a legal opinion or a complete open-source compliance clearance.
- Node.js upstream describes Node as MIT-licensed and notes that bundled external libraries may have separate licences: https://github.com/nodejs/node
- The SBOM leaves Node and the root image as `NOASSERTION`; the Node record should be reconciled with upstream Node 26.15.1 release/source licence materials before a formal buyer handoff.
- The SBOM is not a CVE/vulnerability scan, penetration test, malware scan, or proof of absence of vulnerabilities.
- Alpine package licence metadata is informative package metadata; preserve the upstream notices and review the package-specific terms for redistribution.
- A formal buyer data room still needs a dated legal/IP chain-of-title review, package-level notice bundle, vulnerability scan of the exact image digest, and counsel's approval.

## Release decision

**Licence clearance: NOT COMPLETE.** The image inventory is available and the unused npm CLI has been removed, but formal licence review, notice-bundle validation, exact-image vulnerability scanning, and legal/IP review remain buyer/owner release gates.


## Exact-image SBOM snapshot — 30 December 2026

- Exact candidate commit: `d8633f2a3735a256c503eb5b56d166afd3285a12`. GitHub Actions Website checks run `52801210832` and PostgreSQL security regression run `52801210789` both completed SUCCESS. The Website workflow includes source/JS validation, disposable PostgreSQL 17 migration rehearsal, desktop/mobile browser tests, Docker build/runtime smoke, and SPDX generation/archive.
- Render deployment: `dep-dcqjqn6k1f9s73918go0`, status LIVE, finished `2026-12-30T17:21:00.735933Z`.
- Artifact ID: `18261576897`; artifact name: `opspilot-image-sbom-d8633f2a3735a256c503eb5b56d166afd3285a12`; ZIP size: 13,455 bytes; expiry: `2027-01-29T17:21:40Z`.
- Archive SHA-256: `21a106b2814fa52b85dafd3713b27db49ad1f2407d64f1c017536ca9d2b4b250`.
- SPDX file: `opspilot-image-sbom.spdx.json`; SPDX 2.3; 101,749 bytes; SHA-256: `4259b1ce26f2848d7f3b65b58f7e63f6b8ce60dfc786b9f9841c7dc68b90b9fb`.
- Inventory: 21 package records, 83 file records, 151 relationships. Declared license expressions: GPL-2.0-only (8), MIT (3), GPL-2.0-or-later AND LGPL-2.1-or-later (3), Apache-2.0 (2), NOASSERTION (2), MPL-2.0 AND MIT (1), MIT AND BSD-2-Clause AND GPL-2.0-or-later (1), and Zlib (1). All 21 package records have `licenseConcluded=NOASSERTION`.
- Twelve package records contain GPL-family declarations; one additional record contains an MPL-2.0/MIT compound declaration. The Alpine base-image packages and Node runtime are inventoried, but this SBOM does not determine whether distribution triggers a particular source/notice duty.
- This is a technical inventory, not legal clearance. Still required: validate Alpine and Node notices/source obligations against the actual distribution model, provide required notices/corresponding source where applicable, confirm application/repository licensing and contributor chain-of-title, and obtain qualified legal review. No vulnerability scan or independent licence opinion is claimed.

**Decision:** artifact generation and integrity verification = PASS; licence/notice legal clearance = OPEN.

- Final exact candidate commit: `776bd7cae8b38ba61be5a7de05ac1dbd314e43d2`. GitHub Actions Website checks run `52795402241` and PostgreSQL security regression run `52795402161` both completed SUCCESS; Website workflow completed Docker build/runtime smoke and SPDX generation/archive.
- Artifact ID: `18258728594`; name: `opspilot-image-sbom-776bd7cae8b38ba61be5a7de05ac1dbd314e43d2`; ZIP size: 13,454 bytes; expiry: `2027-01-29T16:49:33Z`.
- Archive SHA-256: `f62bd1cf17d8a80face25fda53a3d556aa957bf8d2d918428295155d5e84559b`.
- SPDX file: `opspilot-image-sbom.spdx.json`; SPDX 2.3; 101,749 bytes; SHA-256: `f6cc4060b3c37c4380e2a252eff5c98b1a4509cf4b168fb9a812cb187f34cbc3`.
- Inventory: 21 package records, 83 file records, 151 relationships. Declared license expressions: GPL-2.0-only (8), MIT (3), GPL-2.0-or-later AND LGPL-2.1-or-later (3), Apache-2.0 (2), NOASSERTION (2), MPL-2.0 AND MIT (1), MIT AND BSD-2-Clause AND GPL-2.0-or-later (1), and Zlib (1). All 21 package records have `licenseConcluded=NOASSERTION`.
- Twelve package records contain GPL-family declarations; one additional record has an MPL-2.0/MIT compound declaration. The Alpine base-image packages and Node runtime are inventoried, but the SBOM does not itself decide whether distribution triggers a particular source/notice duty. The Node package and root image still have `licenseDeclared=NOASSERTION`.
- This is a technical inventory, not legal clearance. Still required: validate Alpine and Node notices/source obligations against the actual distribution model, include required notices/corresponding source where applicable, confirm the application/repository licence and contributor chain-of-title, and obtain qualified legal review. No vulnerability scan or independent licence opinion is claimed by this artifact.

**Decision:** artifact generation and integrity verification = PASS; licence/notice legal clearance = OPEN.

- GitHub Actions Workflow run: `52794534801` (Website checks) and `52794534823` (PostgreSQL security regression), both completed successfully on candidate commit `4a2f897a51c028ac5f3e7d4d2f11d0efaa4765cd`.
- Artifact ID: `18257884255`; artifact name: `opspilot-image-sbom-4a2f897a51c028ac5f3e7d4d2f11d0efaa4765cd`; ZIP size: 13,455 bytes; expiry: `2027-01-29T16:44:41Z`.
- Archive SHA-256: `44986b3934de3d492b7ad5e82dcf2b1261c93e98bffa71dc957049a17031a6f2`.
- SPDX JSON: `opspilot-image-sbom.spdx.json`; SPDX 2.3; 101,749 bytes; SHA-256: `38ae3fdac85936caa6e8a6a80bd40f986735f90a3dbe509112230e6d8a93eb59`.
- Inventory: 21 package records, 83 file records, 151 relationships. Declared license expressions: GPL-2.0-only (8), GPL-2.0-or-later AND LGPL-2.1-or-later (3), MIT (3), Apache-2.0 (2), NOASSERTION (2), MPL-2.0 AND MIT (1), MIT AND BSD-2-Clause AND GPL-2.0-or-later (1), and Zlib (1). All 21 package records have `licenseConcluded=NOASSERTION`.
- Twelve package records contain GPL-family declarations; one additional record has an MPL-2.0/MIT compound declaration. The Alpine base-image packages and Node runtime are inventoried, but the SBOM does not itself decide whether the image distribution triggers a particular source/notice duty. The Node package and root image still have `licenseDeclared=NOASSERTION`.
- This is a technical inventory, not legal clearance. Still required: validate Alpine and Node notices/source obligations against the actual distribution model, include all required notices/corresponding source where applicable, confirm the application/repository licence and contributor chain-of-title, and obtain qualified legal review. No vulnerability scan or independent licence opinion is claimed by this artifact.

**Decision:** artifact generation and integrity verification = PASS; licence/notice legal clearance = OPEN.
