# Nova-AI — RFQ Desk Beta

A lightweight RFQ-to-quotation workflow beta for Indian manufacturers and industrial suppliers.

## Included in this beta

- Capture customer enquiries / RFQs and track their status.
- Flag missing enquiry details so requirements can be completed.
- Maintain a product list with customer-approved unit prices.
- Prepare quotation drafts using saved prices, quantity and an editable GST reference.
- Require a deliberate human approval step before a quote can be marked approved.
- Record a quotation as sent only after a user confirms it was sent outside the app.
- Track follow-up dates, see overdue items, and export enquiry and quotation CSV files / browser-data backups.
- Edit quotations while they are awaiting approval; approved quotations are locked against edits.
- Manually progress enquiries through the pipeline, including Won and Lost.
- Import a validated JSON backup with a confirmation step.
- Use the local RFQ Intake Agent to extract buyer, product, quantity, dates and delivery details from pasted RFQ text, match saved products and flag missing fields.
- Responsive interface for desktop and mobile.

## RFQ Intake Agent

The included agent uses a separate, independently unit-tested deterministic parser that runs in the browser. It can parse labelled RFQ email text, detect basic quantities and common date formats, match exact names/SKUs in the local product catalogue, and identify missing fields. It displays a saved approved rate only when there is an unambiguous catalogue match. It does not use a hosted language model, send messages, invent prices, create quotations automatically, or persist the raw pasted RFQ. An operator must review the extracted details and save the enquiry.

## Installable mobile app

The app includes a web-app manifest, SVG app icon, install prompt and a small service worker for the app shell. On a supported browser, open the app over HTTPS and use the browser's install option (or the in-app Install app prompt when available). Static app files can then load offline after the first successful visit. Browser-local RFQ data is not synchronised across devices.

## Run locally

Open `index.html` in a modern browser, or serve the folder with any static web server.

No build step or package installation is required.

## Important beta limitations

**This is a front-end demonstration, not production software.**

- Data is stored in the current browser's local storage. It does not sync between devices and can be lost if browser data is cleared.
- There is no authentication, user/role management, server database, audit log, multi-user collaboration, automated email, WhatsApp integration, or automatic customer messaging. The service worker caches only the static app shell; it does not create a server backup of browser-local records.
- Do not use real confidential customer, supplier, pricing, or personal data in this public demo.
- Sample records are illustrative and labelled as demo data in the interface.
- A quotation is only a draft until a person reviews and approves it. Only unapproved drafts can be edited. The app does not send quotes.
- Backup restore replaces the browser workspace after explicit confirmation. Keep an external backup before restoring.
- Product prices must be entered and approved by the operator; the app does not invent prices.
- GST shown is a configurable reference only. Confirm HSN/SAC, applicable tax, freight, terms and invoice requirements with a qualified accountant before issuing a real quotation.

## Current release check

GitHub Actions runs JavaScript syntax and smoke checks on pushes and pull requests. The beta should still be treated as a demo until the backend, authentication, database, privacy controls, and security review in the roadmap are completed.

## Project structure

- `index.html` — application shell
- `styles.css` — responsive visual system
- `app.js` — RFQ, product, quotation, follow-up and local-storage workflows

## Roadmap before any live customer deployment

Add a secure backend and database, authentication and role permissions, tenant isolation, encrypted transport and storage, server-side validation, audit history, backups, retention/deletion controls, monitoring, automated tests and a reviewed deployment process. Complete privacy and security testing before storing customer data.

## License

No license is granted by this repository unless a separate license file is added.


## Additional application: SalesPilot

The separate SalesPilot real-estate sales workspace lives in `salespilot/`. It does not replace or share data with the Nova-AI RFQ Desk described above.

- Deploy SalesPilot as a **separate Vercel project** with its Root Directory set to `salespilot`. Do not change the existing RFQ Desk Vercel project's Root Directory.
- Provision a dedicated SalesPilot Supabase project and apply the six migrations listed in [`salespilot/README.md`](salespilot/README.md). Never reuse the database for another app.
- Configure the three server environment variables documented in `salespilot/.env.example` in the separate SalesPilot Vercel project. Never commit real credentials.
- SalesPilot remains a development build until every item in [`salespilot/RELEASE_CHECKLIST.md`](salespilot/RELEASE_CHECKLIST.md) is verified. Do not enter live customer records before that review.
- Gmail, Outlook and CRM OAuth integrations, AI recommendations, and automated customer messages are not implemented. Do not treat the consent log as permission to send messages.
