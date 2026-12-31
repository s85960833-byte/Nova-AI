# OpsPilot Official — Public Release Status

**As of:** 1 January 2027  
**Current decision:** Public showcase deployed; not ready for paid customer pitch or customer delivery.

## What is live

- Public site: https://opspilot-official.onrender.com/
- Showcase page: https://opspilot-official.onrender.com/ops-pilot.html
- Render service: `opspilot-official`
- Render branch: `feature/opspilot-device-local-workspaces`
- Release merge commit: `be5339ae68524a6e1631dd2285ae8fda0705ef71`
- Render deployment: `dep-dcraej0473hc73bs5870` — status reported as `live`
- GitHub Actions: push run #1502 and pull-request run #1503 — both successful.

## Automated engineering checks that passed

- Static source and website validation.
- Existing OpsPilot migration set rehearsed on disposable PostgreSQL 17.
- Production-ledger gap migration rehearsal performed on disposable PostgreSQL 17.
- PostgreSQL backup/restore rehearsal performed using disposable test databases.
- Inline JavaScript syntax checks.
- Desktop and 375px mobile browser tests, including legacy-route redirects, no-login UI, local-only brief preparation, and no public model/API calls.
- Docker image build and runtime smoke test for the public showcase.
- SPDX SBOM generation and artifact archive.

These are CI/rehearsal results. They are not evidence of a live Supabase Production migration or a production database backup/restore.

## Public product boundary

- Custom AI-agent development studio; not public self-serve SaaS.
- The public host serves a showcase and read-only health endpoint.
- No public login, customer workspace, shared agent execution, model inference, mailbox connection, or external action.
- The project brief is prepared in the visitor's browser. Nothing is submitted, emailed, saved to a server, or sent to an AI provider.
- The demo-agent source has not been supplied; the website labels this explicitly.
- Customer-specific agent code must be scoped, tested and handed over separately.

## Open release gates

| Gate | Status | What closes it |
|---|---|---|
| Owner's real demo agent | BLOCKED | Owner supplies source files and intended workflow; integrate and test with synthetic data first. |
| Enquiry delivery | BLOCKED | Owner supplies an approved public business email/WhatsApp destination or explicitly approves an intake service and its privacy/cost settings. |
| Physical Android test | PENDING | Test on the intended physical Android handset and record acceptance evidence. 375px Playwright CI is not a substitute. |
| Independent security review | PENDING | Qualified independent reviewer signs off on the public site, deployment boundary and customer delivery pattern. |
| Legal review | PENDING | Qualified reviewer checks privacy/terms and future customer agreement before paid work. |
| Customer acceptance | NOT STARTED | Requires a real customer scope, customer-approved data/integrations, acceptance cases and customer-owned deployment test. |
| External live URL browser verification | NOT COMPLETED IN THIS SESSION | Render reports the deploy as live and its logs show service startup; a separate external page fetch could not be completed from this execution environment. |

## Do not mark complete yet

Do not claim that the site receives enquiries, that the actual demo agent works, that physical Android acceptance passed, or that the product is independently security/legal approved. Do not expose personal contact details without owner approval. Do not enable customer integrations or accept customer secrets in public code or chat.

## Owner-supplied items needed

1. Actual demo-agent source files and the intended sample workflow.
2. Approved public business contact channel.
3. Physical Android acceptance on the target handset.
4. Independent security/legal review.
5. Customer scope and customer-controlled credentials only when a customer project is commissioned.
