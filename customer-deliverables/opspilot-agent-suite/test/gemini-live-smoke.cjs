'use strict';

const assert = require('node:assert/strict');
const { createAgentSuite, createGeminiProviderFromEnv } = require('../src');

async function main() {
  const apiKey = process.env.OPSPILOT_CUSTOMER_GEMINI_API_KEY;
  const model = process.env.OPSPILOT_CUSTOMER_GEMINI_MODEL;
  if (!apiKey || !model) {
    throw new Error('live_gemini_test_requires_customer_owned_key_and_model_secret');
  }

  const auditEvents = [];
  const provider = createGeminiProviderFromEnv(process.env, { timeoutMs: 30000 });
  const suite = createAgentSuite({
    provider,
    maxTokens: 300,
    temperature: 0.1,
    authorize: async ({ agentId, requestedTenantId }) => ({
      authorized: requestedTenantId === 'synthetic-gemini-live-tenant',
      membershipActive: true,
      tenantId: requestedTenantId,
      userId: 'synthetic-gemini-live-owner',
      role: 'operator',
      agentId
    }),
    recordAudit: async event => { auditEvents.push(event); }
  });

  const cases = [
    {
      id: 'opspilot',
      run: () => suite.opspilot({
        tenantId: 'synthetic-gemini-live-tenant',
        task: 'Review this synthetic asset snapshot and prepare a short incident draft. State unknowns; do not recommend machine control.',
        context: {
          assetInventory: [{ id: 'SYNTH-ASSET-01', name: 'Synthetic conveyor' }],
          telemetrySnapshots: [{ assetId: 'SYNTH-ASSET-01', observedAt: '2027-01-01T00:00:00Z', source: 'synthetic-fixture', status: 'review' }],
          incidentHistory: [],
          approvedRunbooks: [],
          securityControlEvidence: [],
          sourceMetadata: { kind: 'synthetic_test_data', no_customer_data: true }
        }
      })
    },
    {
      id: 'marketing',
      run: () => suite.marketing({
        tenantId: 'synthetic-gemini-live-tenant',
        task: 'Create a short campaign concept using only the approved synthetic product fact. Do not publish or send anything.',
        context: {
          approvedProductFacts: ['Synthetic inventory dashboard'],
          audience: 'Synthetic small-business audience',
          channels: ['draft-only social copy']
        }
      })
    },
    {
      id: 'revops',
      run: () => suite.revops({
        tenantId: 'synthetic-gemini-live-tenant',
        task: 'Review this synthetic pipeline example and prepare one follow-up draft. Do not change CRM records or send messages.',
        context: {
          leadRecords: [{ id: 'SYNTH-LEAD-01', source: 'synthetic_test_data', stage: 'qualified' }],
          stageDefinitions: [{ name: 'qualified' }]
        }
      })
    }
  ];

  for (const testCase of cases) {
    const result = await testCase.run();
    assert.equal(result.agent.id, testCase.id);
    assert.equal(result.status, 'draft');
    assert.equal(result.humanReviewRequired, true);
    assert.equal(result.externalActionsEnabled, false);
    assert.equal(result.externalActionsPerformed, false);
    assert.equal(result.machineControlEnabled, false);
    assert.ok(typeof result.output === 'string' && result.output.trim().length > 0);
    assert.equal(JSON.stringify(result).includes(apiKey), false);
    process.stdout.write(
      'PASS LIVE Gemini synthetic run: ' + testCase.id +
      '; model=' + model +
      '; promptTokens=' + (result.usage.promptTokens ?? 'unknown') +
      '; completionTokens=' + (result.usage.completionTokens ?? 'unknown') + '\\n'
    );
  }

  assert.equal(auditEvents.length, 3);
  assert.ok(auditEvents.every(event => event.eventType === 'agent.run.completed'));
  assert.ok(auditEvents.every(event => event.externalActionsPerformed === false));
  process.stdout.write('PASS LIVE Gemini integration: all three specialists returned draft-only outputs; no customer data or external actions used.\\n');
}

main().catch(error => {
  process.stderr.write(String(error.message || 'gemini_live_smoke_failed') + '\\n');
  process.exitCode = 1;
});
