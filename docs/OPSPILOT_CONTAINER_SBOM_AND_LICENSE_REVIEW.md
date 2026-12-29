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
