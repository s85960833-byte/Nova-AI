# Customer Agent Starter

This is a **development scaffold**, not a finished customer agent. A commissioned agent must be customised to the customer's written requirements, tested with approved sample data, and accepted before handover.

## What it includes

- A small provider-adapter interface. The customer-specific project supplies the actual model/provider integration.
- Input and output size limits.
- Draft-only output with human review required.
- No tools, messaging, publishing, database writes, or other external actions.
- A mock-provider test suite that runs without network access or API spend.
- An environment-variable template with placeholders only.

## Run the offline tests

Requires Node.js 20 or later. No third-party packages are needed.

```bash
node test/agent.test.js
```

## Add the customer-specific implementation

1. Agree the job, allowed data, output format, users, permissions and acceptance tests.
2. Add a provider adapter implementing `complete({ systemInstruction, task, context })`.
3. Keep provider credentials in the customer's deployment secret manager. Never commit real keys.
4. Replace the generic system instruction and sample contract with the approved customer-specific scope.
5. Add tests for expected results, malformed input, provider failures, sensitive data handling and approval boundaries.
6. Keep any external action disabled until the customer explicitly approves its scope, authorization and separate tests.

## Handover

Deliver the complete source, this README updated for the customer, a truthful `.env.example`, test evidence, dependency/licence inventory, deployment steps, rollback/recovery notes and known limitations.

Do not represent the starter as a tested production agent without completing those customer-specific steps.
