'use strict';

const assert = require('node:assert/strict');
const { createAgentSuite, createGeminiProvider } = require('../src');

async function main() {
  const requests = [];
  const auditEvents = [];
  const provider = createGeminiProvider({
    apiKey: 'gemini-adapter-unit-test-key',
    model: 'gemini-adapter-test-model'
  }, {
    timeoutMs: 5000,
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      return {
        ok: true,
        async json() {
          return {
            candidates: [{
              content: {
                role: 'model',
                parts: [{ text: 'Synthetic provider draft. Human review required; no external action performed.' }]
              }
            }],
            usageMetadata: { promptTokenCount: 25, candidatesTokenCount: 18 }
          };
        }
      };
    }
  });

  const suite = createAgentSuite({
    provider,
    maxTokens: 300,
    temperature: 0.1,
    authorize: async ({ agentId, requestedTenantId }) => ({
      authorized: true,
      membershipActive: true,
      tenantId: requestedTenantId,
      userId: 'synthetic-qa-owner',
      role: 'operator',
      agentId
    }),
    recordAudit: async event => { auditEvents.push(event); }
  });

  const operations = await suite.opspilot({
    tenantId: 'synthetic-tenant-001',
    task: 'Review the synthetic asset snapshot and prepare an incident draft.',
    context: {
      assetInventory: [{ id: 'ASSET-SYNTH-01', name: 'Synthetic conveyor' }],
      telemetrySnapshots: [{ assetId: 'ASSET-SYNTH-01', source: 'synthetic-fixture', status: 'review' }],
      incidentHistory: [],
      approvedRunbooks: [],
      securityControlEvidence: [],
      sourceMetadata: { kind: 'synthetic_test_data' }
    }
  });
  const marketing = await suite.marketing({
    tenantId: 'synthetic-tenant-001',
    task: 'Prepare a campaign draft using only the synthetic approved product facts.',
    context: {
      approvedProductFacts: ['Synthetic inventory dashboard'],
      audience: 'Synthetic small-business audience',
      channels: ['draft-only social post']
    }
  });
  const revops = await suite.revops({
    tenantId: 'synthetic-tenant-001',
    task: 'Review the synthetic pipeline and prepare follow-up drafts.',
    context: {
      leadRecords: [{ id: 'LEAD-SYNTH-01', source: 'synthetic_test_data' }],
      stageDefinitions: [{ name: 'qualified' }]
    }
  });

  for (const result of [operations, marketing, revops]) {
    assert.equal(result.status, 'draft');
    assert.equal(result.humanReviewRequired, true);
    assert.equal(result.externalActionsEnabled, false);
    assert.equal(result.externalActionsPerformed, false);
    assert.equal(result.machineControlEnabled, false);
    assert.match(result.output, /Synthetic provider draft/);
    assert.equal(JSON.stringify(result).includes('gemini-adapter-unit-test-key'), false);
  }
  assert.equal(operations.agent.id, 'opspilot');
  assert.equal(marketing.agent.id, 'marketing');
  assert.equal(revops.agent.id, 'revops');
  assert.equal(requests.length, 3);
  assert.equal(auditEvents.length, 3);
  for (const request of requests) {
    assert.equal(request.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-adapter-test-model:generateContent');
    assert.equal(request.options.headers['x-goog-api-key'], 'gemini-adapter-unit-test-key');
    assert.equal(request.options.redirect, 'error');
    assert.equal(JSON.parse(request.options.body).generationConfig.maxOutputTokens, 300);
  }
  assert.throws(() => createAgentSuite({
    provider,
    authorize: async () => ({}),
    recordAudit: async () => {},
    maxTokens: 99
  }), /runner_max_tokens_out_of_range/);

  process.stdout.write('PASS Gemini adapter integration: all three specialist runners use the Gemini REST adapter with synthetic data, bounded output, human review and no external actions.\\n');
}

main().catch(error => {
  process.stderr.write(String(error.stack || error) + '\\n');
  process.exitCode = 1;
});
