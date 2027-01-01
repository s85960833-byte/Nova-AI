> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
# OpsPilot customer-image SBOM review notes

**Purpose:** technical evidence to support a future third-party licence review. This is not legal advice, licence clearance, a source-code authorship statement, or proof that the product is transferable.

## Exact image inventory

The latest checked customer-owned container build produced an SPDX 2.3 JSON SBOM using Anchore Syft 1.54.0.

- 165 package entries.
- 227 file entries.
- 439 relationships.
- 165/165 packages have `licenseConcluded=NOASSERTION`; the scanner did not make a legal conclusion for any package.
- 163 packages have a declared licence expression or identifier; two have `licenseDeclared=NOASSERTION`: Node.js 26.15.1 and the built image's own root package record.
- 20 packages do not publish a download location in this SBOM; this requires upstream metadata verification where applicable.

## Declared licence metadata

| Declared expression | Package count |
|---|---:|
| ISC | 72 |
| MIT | 46 |
| BlueOak-1.0.0 | 11 |
| Apache-2.0 | 10 |
| GPL-2.0-only | 8 |
| BSD-2-Clause | 5 |
| (GPL-2.0-or-later AND LGPL-2.1-or-later) | 3 |
| NOASSERTION | 2 |
| Other declared expressions/identifiers | 8 |

## GPL/LGPL-family packages present in the image

These are detected as Alpine OS/runtime packages in the built container:

- `alpine-baselayout` 3.8.0-r0 — GPL-2.0-only
- `alpine-baselayout-data` 3.8.0-r0 — GPL-2.0-only
- `apk-tools` 3.0.12-r0 — GPL-2.0-only
- `busybox` 1.38.0-r9 — GPL-2.0-only
- `busybox-binsh` 1.38.0-r9 — GPL-2.0-only
- `libapk` 3.0.12-r0 — GPL-2.0-only
- `libatomic` 15.2.0-r9 — GPL-2.0-or-later AND LGPL-2.1-or-later
- `libgcc` 15.2.0-r9 — GPL-2.0-or-later AND LGPL-2.1-or-later
- `libstdc++` 15.2.0-r9 — GPL-2.0-or-later AND LGPL-2.1-or-later
- `musl-utils` 1.2.6-r7 — MIT AND BSD-2-Clause AND GPL-2.0-or-later
- `scanelf` 1.3.11-r0 — GPL-2.0-only
- `ssl_client` 1.38.0-r9 — GPL-2.0-only

Detection of these packages is not itself a determination of a licence breach or of the exact obligations for a given distribution model. A qualified reviewer should establish which packages are shipped, applicable licence texts, required notices, corresponding-source/offer obligations where relevant, and whether the planned buyer delivery satisfies them.

## Release actions still required

1. Preserve the exact SPDX artifact and verify its checksum at buyer handover.
2. Review every package and upstream licence text, especially the GPL/LGPL-family OS/runtime packages and the two `NOASSERTION` entries.
3. Capture and ship required third-party notices and any required corresponding source or source-offer material.
4. Review application assets (fonts, icons, images, templates), source provenance, contribution records, and any generated or AI-assisted content separately; the container SBOM does not inventory every repository asset or prove ownership.
5. Obtain a documented legal sign-off before claiming that third-party rights are cleared or assigning the product.

