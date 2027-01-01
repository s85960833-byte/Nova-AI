'use strict';

const assert = require('node:assert/strict');
const { createAgentSuite, contracts } = require('../src');

async function main() {
  const seen = [];
  const provider = {
    model: 'mock-customer-model',
    async complete(request) {
      seen.push(request);
      const system = request.messages[0].content;
      if (system.includes('operations intelligence')) return { output: 'Operations draft with verified evidence and unknowns.' };
      if (system.includes('Marketing Agent')) return { output: 'Marketing campaign draft only; not published.' };
      if (system.includes('RevOps AI Studio')) return { output: 'Revenue pipeline draft only; CRM unchanged.' };
      throw new Error('unexpected_agent');
    }
  };
  const suite = createAgentSuite({provider});
  for (const id of ['opspilot','marketing','revops']) {
    assert.equal(contracts[id].externalActionsEnabled,false);
    assert.equal(contracts[id].humanReviewRequired,true);
  }
  const ops = await suite.opspilot({
    task:'Review the approved sample asset and prepare an incident report.',
    context:{
      assetInventory:[{id:'M-04',name:'Synthetic Assembly Line'}],
      telemetrySnapshots:[{assetId:'M-04',source:'synthetic_test_data',temperature:78}],
      incidentHistory:[],approvedRunbooks:[],securityControlEvidence:[],
      sourceMetadata:{kind:'synthetic_test_data'}
    }
  });
  assert.equal(ops.agent.id,'opspilot');
  assert.equal(ops.status,'draft');
  assert.equal(ops.humanReviewRequired,true);
  assert.equal(ops.externalActionsPerformed,false);
  assert.equal(ops.machineControlEnabled,false);
  assert.match(seen[0].messages[0].content,/No machine-control/);
  assert.match(seen[0].messages[1].content,/synthetic_test_data/);

  const marketing = await suite.marketing({
    task:'Prepare a launch campaign using only the approved product facts.',
    context:{approvedProductFacts:['Inventory dashboard'],audience:'Small distributors',channels:['social draft']}
  });
  assert.equal(marketing.agent.id,'marketing');
  assert.match(marketing.output,/not published/);
  assert.match(seen[1].messages[0].content,/Do not publish content/);

  const revops = await suite.revops({
    task:'Review this sample pipeline and prepare follow-up drafts.',
    context:{leadRecords:[{id:'LEAD-QA-01',source:'synthetic_test_data'}],stageDefinitions:[{name:'qualified'}]}
  });
  assert.equal(revops.agent.id,'revops');
  assert.match(revops.output,/CRM unchanged/);
  assert.match(seen[2].messages[0].content,/Do not send sales messages/);
  assert.equal(seen.length,3);
  assert.equal(ops.auditEvent.eventType,'agent.run.completed');
  assert.equal(ops.auditEvent.externalActionsPerformed,false);
  assert.equal(JSON.stringify(seen).includes('OPSPILOT_CUSTOMER_MODEL_API_KEY'),false);

  await assert.rejects(()=>suite.opspilot({task:' '}),/task_required/);
  await assert.rejects(()=>suite.marketing({task:'valid marketing task',context:[]}),/context_must_be_an_object/);
  await assert.rejects(()=>suite.revops({task:'x'.repeat(6001)}),/task_too_large/);
  await assert.rejects(()=>suite.opspilot({task:'valid',context:{detail:'x'.repeat(18001)}}),/context_too_large/);
  await assert.rejects(()=>suite.opspilot({task:'valid',context:{value:1n}}),/context_too_large/);
  const empty = createAgentSuite({provider:{async complete(){return ' ';}}});
  await assert.rejects(()=>empty.marketing({task:'prepare a draft'}),/provider_returned_empty_output/);
  assert.throws(()=>createAgentSuite(),/provider_complete_required/);
  process.stdout.write('PASS three specialist prototypes: scoped prompts, input bounds, mock-provider runs, draft-only output, human review and no external actions.\n');
}
main().catch(error=>{process.stderr.write(String(error.stack||error)+'\n');process.exitCode=1;});
