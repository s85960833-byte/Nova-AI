'use strict';

const assert = require('node:assert/strict');
const { createAgent } = require('../src/agent');

async function main() {
  let calls = 0;
  const agent = createAgent({
    agentName: 'QA Marketing Agent',
    systemInstruction: 'Prepare draft marketing content. Never publish or send it.',
    provider: {
      async complete(request) {
        calls += 1;
        assert.equal(request.task, 'Create a sample campaign outline.');
        assert.deepEqual(request.context, { audience: 'synthetic QA audience' });
        assert.match(request.systemInstruction, /Never publish or send/);
        return { output: 'QA draft campaign outline' };
      }
    }
  });

  const result = await agent.run({
    task: 'Create a sample campaign outline.',
    context: { audience: 'synthetic QA audience' }
  });
  assert.equal(calls, 1);
  assert.equal(result.agent.name, 'QA Marketing Agent');
  assert.equal(result.status, 'draft');
  assert.equal(result.output, 'QA draft campaign outline');
  assert.equal(result.humanReviewRequired, true);
  assert.equal(result.externalActionsPerformed, false);

  await assert.rejects(() => agent.run({ task: '   ' }), /task_required/);
  await assert.rejects(() => agent.run({ task: 'x'.repeat(8001) }), /task_too_large/);
  await assert.rejects(() => agent.run({ task: 'Valid task', context: [] }), /context_must_be_an_object/);

  const limited = createAgent({
    maxContextChars: 8,
    provider: { async complete() { return 'Not reached'; } }
  });
  await assert.rejects(() => limited.run({ task: 'Valid task', context: { detail: 'too large' } }), /context_too_large/);

  const emptyProvider = createAgent({ provider: { async complete() { return ' '; } } });
  await assert.rejects(() => emptyProvider.run({ task: 'Valid task' }), /provider_returned_empty_output/);

  const missingProvider = () => createAgent();
  assert.throws(missingProvider, /provider\.complete is required/);

  process.stdout.write('PASS customer agent starter: mock-provider draft flow, validation, output boundary, and no external actions.\n');
}

main().catch((error) => {
  process.stderr.write(String(error && error.stack || error) + '\n');
  process.exitCode = 1;
});
