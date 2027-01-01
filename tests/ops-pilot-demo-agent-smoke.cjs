'use strict';

const assert = require('node:assert/strict');
const agent = require('../ops-pilot-demo-agent.js');

function run() {
  assert.deepEqual(agent.getCapabilities(), {
    modelInference:false,
    liveTelemetry:false,
    customerSystemConnection:false,
    machineControl:false,
    externalActions:false,
    humanReviewRequired:true,
    dataSource:'fictional_browser_simulation'
  });
  assert.deepEqual(agent.listScenarios().map(x=>x.id), ['mixed','sensor','critical','offline']);

  const initial = agent.createInitialState();
  assert.equal(initial.assets.length, 4);
  assert.equal(initial.incidents.length, 0);
  assert.equal(initial.escalations, 0);

  const critical = agent.advance(initial, 'critical');
  assert.equal(initial.incidents.length, 0, 'advance must not mutate caller-owned state');
  assert.equal(critical.incident.severity, 'P0');
  assert.equal(critical.incident.asset, 'M-03');
  assert.equal(critical.state.assets.find(x=>x.id==='M-03').state, 'critical');
  assert.equal(critical.state.escalations, 1);
  assert.match(agent.answerQuestion(critical.state, 'Is there a safety concern?'), /P0 safety signal exists/);
  assert.match(agent.answerQuestion(critical.state, 'Is there a safety concern?'), /not a live safety alert/);

  const escalation = agent.prepareEscalation(critical.state);
  assert.equal(escalation.status, 'draft');
  assert.equal(escalation.priority, 'P0');
  assert.equal(escalation.humanReviewRequired, true);
  assert.equal(escalation.externalActionsPerformed, false);
  assert.equal(escalation.sent, false);
  assert.match(escalation.text, /Nothing was sent to anyone/);
  assert.equal(agent.prepareEscalation(initial), null);

  const mixed1 = agent.advance(initial, 'mixed');
  const mixed2 = agent.advance(mixed1.state, 'mixed');
  const mixed3 = agent.advance(mixed2.state, 'mixed');
  assert.equal(mixed1.incident.severity, 'P2');
  assert.equal(mixed2.incident.severity, 'P3');
  assert.equal(mixed3.incident.severity, 'P1');
  assert.equal(mixed3.state.escalations, 1);
  assert.match(agent.answerQuestion(mixed3.state, 'How many incidents?'), /3 open simulated incident/);
  const line4 = agent.answerQuestion(mixed3.state, 'What happened to Line 4?');
  assert.match(line4, /Assembly Line 4/);
  assert.match(line4, /INC-1003/);
  assert.match(line4, /Actions actually performed: none/);
  assert.match(line4, /not live telemetry/);
  assert.equal(agent.advance(mixed3.state, 'mixed').done, true);

  const offline = agent.advance(initial, 'offline');
  assert.equal(offline.incident.severity, 'P1');
  assert.equal(offline.incident.action, 'human_review_only');
  assert.match(agent.answerQuestion(initial, 'Is there a safety concern?'), /not proof of real-world safety/);
  assert.match(agent.answerQuestion(initial, 'Look up unknown asset Z-99'), /fictional inventory/);

  assert.match(agent.answerQuestion(initial, ''), /Enter a question first/);
  assert.match(agent.answerQuestion(initial, 'x'.repeat(181)), /too long/);
  assert.throws(() => agent.advance(initial, 'not-a-scenario'), /unknown_demo_scenario/);
  assert.throws(() => agent.advance({}, 'critical'), /invalid_demo_state/);
  process.stdout.write('PASS OpsPilot demo agent source: immutable scenario progression, evidence-bound sample Q&A, safety escalation, draft-only output and no network/external actions.\n');
}
run();
