# NOVA Agent Studio

A premium, India-first concept for a no-code AI agent platform.

## Current repository status

This repository currently contains:
- `index.html`: a responsive bilingual (English/Hindi) product landing page.
- `.github/workflows/site-check.yml`: automated static checks for the landing page.

**Important:** The agent builder, agent execution engine, user accounts, integrations, billing, and data storage are not implemented. The landing page is not a live agent builder and does not collect sign-ups or business data.

## Run locally

No build step is required for the current static landing page.

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

For a local HTTP preview, run a static file server from the repository root, for example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Validation

GitHub Actions runs the static checks in `.github/workflows/site-check.yml` on pushes and pull requests to `main`.

These checks verify selected source-level requirements. They do not replace real-browser testing, accessibility testing, security review, integration tests, or production deployment verification.

## Product principles

- Mobile-first and usable on small screens.
- English and Hindi support.
- Clear permissions and human review for consequential actions.
- No claims that planned capabilities are already live.
- Do not submit confidential or personal information through the current landing page.

## Before a public product launch

The following work remains:
1. Complete and test the no-code agent builder.
2. Implement the agent runtime with safe execution boundaries.
3. Add authentication, user-owned agent configuration, and secure persistence.
4. Implement integrations with explicit scopes, consent, and approval controls.
5. Add usage limits, billing, privacy/retention disclosures, and support workflows.
6. Run browser, accessibility, security, and end-to-end tests.
7. Configure hosting and verify the deployed site and all production dependencies.
