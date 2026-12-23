# NOVA Agent Studio

NOVA Agent Studio is an India-first concept for designing practical no-code AI workflows, with a premium dark-and-champagne visual identity and English/Hindi support.

## What is in this repository

- `index.html` — responsive bilingual landing page with product overview, planned use cases, trust principles, and a link to the local builder preview.
- `builder.html` — bilingual, browser-local workflow specification preview with six starting templates (support, sales, research, operations, content, and custom). It can render a proposed step list, copy a JSON specification, or download it.
- `vercel.json` — baseline response security headers for Vercel hosting.
- `tests/browser-smoke.cjs` — Playwright browser checks for desktop and mobile journeys.
- `.github/workflows/site-check.yml` — automated source, JavaScript syntax, security-header configuration, and browser checks.

## Important product status

**This repository does not yet contain a live AI agent platform.** The builder creates a draft specification only. It does not connect to an AI model, execute agents, send messages, access third-party accounts, or persist information to a server. Copying or downloading the JSON is a local browser action.

There is currently no user registration, authentication, database, agent runtime, AI provider connection, integration framework, subscription billing, or customer support system. Do not submit personal, confidential, customer, or business-sensitive information through this prototype.

## Run locally

No build step is needed for the current static pages.

1. Clone or download this repository.
2. From the repository root, run a static HTTP server:

```bash
python -m http.server 8000
```

3. Open `http://localhost:8000` for the landing page or `http://localhost:8000/builder.html` for the local builder preview.

## Validation

GitHub Actions runs on pushes and pull requests to `main`. The workflow checks:

- HTML structure, duplicate IDs, and in-page links.
- Required mobile breakpoints, reduced-motion support, language controls, and honest product-status copy.
- English/Hindi builder content, local-only behavior, human-approval defaults, and JSON export.
- SEO metadata and the configured Vercel response security headers.
- Inline JavaScript syntax.
- Playwright desktop and 375px mobile journeys, including navigation, language switching, template selection, form validation, preview generation, clipboard/download exports, reset behavior, and browser console/runtime errors.

These automated checks are useful regression coverage, not a substitute for a full manual accessibility review, independent penetration test, load test, or production security assessment.

## Hosting

The project is configured for static hosting on Vercel. The current deployment flow uses explicit source uploads; automatic GitHub-to-Vercel deployment is not configured in this repository. Review the latest deployment and test the stable domain after any source upload.

## Before a real product launch

The following must be designed, implemented, and independently tested before NOVA can be represented as a production AI agent platform:

1. A server-side agent runtime with execution isolation, timeouts, quotas, and safe failure handling.
2. Authentication, user-owned workspaces, secure persistence, and account recovery.
3. Server-side AI provider integration with protected credentials, usage metering, and transparent limits.
4. Integrations with explicit scopes, least-privilege access, consent, revocation, and human approval for consequential actions.
5. Privacy notice, retention/deletion controls, audit logging, abuse prevention, and support workflows.
6. End-to-end, accessibility, security, and load testing against production-like infrastructure.
7. A monitored production deployment with documented operational ownership and recovery procedures.
