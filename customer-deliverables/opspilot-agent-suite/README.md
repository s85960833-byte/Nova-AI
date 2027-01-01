# OpsPilot Customer Agent Suite — Engineering Prototype

**Version:** 0.1.0  
**Status:** Customer-delivery starter; not production-certified and not yet customer-accepted.

This package contains three separately invoked specialist workflows that can be delivered as part of an individually commissioned customer project:

1. **OpsPilot — Operations Agent:** incident and asset-health analysis, source/evidence separation, read-only diagnostic planning and technician escalation drafts.
2. **Marketing Agent:** campaign planning, audience hypotheses, content calendars, creative drafts and aggregate performance interpretation.
3. **RevOps AI Studio:** lead/pipeline analysis, forecast explanations, process reviews and sales follow-up drafts.

The package is provider-neutral. A customer supplies an approved OpenAI-compatible HTTPS endpoint, model identifier and API key through environment variables. The key is used server-side and is not included in prompts, result objects or audit metadata.

## Important limits

- This package does not connect to a customer's email, CMMS, SCADA/PLC, marketing platform, CRM or data warehouse.
- It does not send messages, publish campaigns, write to CRM, change budgets, execute tickets, restart services or control machinery.
- Every result is a draft and requires human review.
- The suite refuses to run unless the customer host supplies server authorization and durable audit callbacks.
- A pure dual-signoff record helper requires owner + distinct manager approval; it never executes the approved external action.
- Customer-specific connectors, data contracts, permissions, tenant/data boundary, operational thresholds, retention, rate/cost limits and acceptance tests are not included until scoped and approved.
- Automated tests use a mock provider. They do not prove that a real customer model endpoint, key, account quota, network policy or live integration works.
- The OpsPilot specialist must never be used as an industrial safety controller or as a substitute for qualified human procedures.
- This prototype is not a claim that all three agents are ready to sell.

## Local verification

Requires Node.js 20 or newer. There are no third-party npm dependencies.

    npm test

The tests run with an injected mock provider and never make network requests.

## Configure a customer-owned model provider

Set these environment variables in the customer's own deployment secret manager. Do not put real credentials in this repository, environment templates, issue trackers or chat.

- **OPSPILOT_CUSTOMER_MODEL_API_KEY**
- **OPSPILOT_CUSTOMER_MODEL_NAME**
- **OPSPILOT_CUSTOMER_MODEL_ENDPOINT**

The endpoint must be HTTPS, without embedded credentials, query parameters or fragments. The provider adapter rejects redirects and uses a bounded request timeout. Confirm the selected model/provider's privacy, retention, data-location, licensing and billing terms with the customer before enabling it.

Example application wiring (illustrative):

    const {
      createAgentSuite,
      createProviderFromEnv
    } = require('./src');

    const provider = createProviderFromEnv(process.env);
    const agents = createAgentSuite({
      provider,
      // Verify the current server-side session, active customer membership,
      // selected tenant and role. Never trust browser-supplied identity values.
      authorize: async ({ agentId, requestedTenantId }) => {
        return customerAuthAndMembershipCheck({ agentId, requestedTenantId });
      },
      // Append this metadata-only event to the customer's durable audit store.
      recordAudit: async (event) => customerAuditStore.append(event)
    });

    const draft = await agents.opspilot({
      task: 'Summarise the approved weekly operations snapshot.',
      context: {
        assetInventory: [],
        telemetrySnapshots: [],
        incidentHistory: [],
        approvedRunbooks: [],
        securityControlEvidence: [],
        sourceMetadata: { kind: 'customer-approved-test-data' }
      }
    });

    console.log(draft.output);

The mandatory `authorize` callback must verify a server-side session, active membership, tenant scope and permitted role before any model call. The mandatory `recordAudit` callback must persist a metadata-only event to a customer-controlled audit store. If authorization fails, the model provider is not called. If audit persistence fails, the run returns an error. The customer host must still implement its identity provider, RBAC administration, database/RLS tenant isolation, rate limits, retention and monitoring. Do not mount this package on the public OpsPilot marketing site.

## Handover requirements for each customer

Before delivery, complete and record:
1. Written task scope, authorized users, inputs, expected outputs and exclusions.
2. Customer-approved provider/model, cost ceiling, data-processing terms and retention settings.
3. Connector-specific read scopes, secret storage and rotation plan; no write scopes by default.
4. Customer-specific acceptance examples including normal, malformed, stale, adversarial and missing-data cases.
5. Authentication/authorization and data-isolation tests in the customer's actual hosting environment.
6. Error, timeout, retry and quota behavior; redacted logs and customer-approved monitoring.
7. Backup/restore plan for any persisted customer configuration or audit records.
8. UAT, known limitations, customer sign-off and source-code handover.

**Release decision:** Useful engineering prototype and customer-specific starting point. No first-customer deployment or paid-delivery acceptance is claimed.
