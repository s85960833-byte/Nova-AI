# SalesPilot — standalone prototype

This folder is an isolated, non-production prototype for the India-first AI Sales Employee concept discussed for real-estate teams.

## Current scope
- Lead inbox with sample-only records
- Explainable lead-priority signals (interest, budget, timeline, response)
- Lead detail and notes
- Manual follow-up scheduling
- Human approval boundary for any customer-facing action

## Safety and release boundary
- This is a browser-only prototype; it has no backend, authentication, tenant isolation, database, or messaging integration.
- All records are illustrative. Do not enter real customer or personal data.
- No email, WhatsApp, calls, or automated customer contact are sent.
- Do not describe this prototype as production-ready or onboard paying customers on its basis.

## Open the prototype
Open `index.html` in a modern browser. Data is in-memory for the current page session and resets on refresh.

## Production gates
A production release needs a secure multi-tenant backend, authenticated roles, consent and communication preferences, validated integrations, durable audit events, retention/deletion controls, monitoring, automated tests, and a security/privacy review.
