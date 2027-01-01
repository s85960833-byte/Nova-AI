(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.OpsPilotDemoAgent = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const BASE_ASSETS = Object.freeze([
    Object.freeze({id:'M-01',name:'Conveyor Motor A',line:'Line 1',state:'healthy',temp:61,vibration:2.1,detail:'Illustrative baseline only.'}),
    Object.freeze({id:'M-02',name:'Packaging Unit B',line:'Line 2',state:'healthy',temp:58,vibration:1.8,detail:'Illustrative baseline only.'}),
    Object.freeze({id:'M-03',name:'Cooling Pump C',line:'Utilities',state:'healthy',temp:54,vibration:1.6,detail:'Illustrative baseline only.'}),
    Object.freeze({id:'M-04',name:'Assembly Line 4',line:'Line 4',state:'warning',temp:78,vibration:5.7,detail:'Fictional sample values; not an engineering threshold.'})
  ]);

  const SCENARIOS = Object.freeze({
    mixed: Object.freeze([
      Object.freeze({asset:'M-04',type:'telemetry',severity:'P2',title:'Temperature and vibration elevated',detail:'Fictional sample temperature 78°C and vibration 5.7 mm/s are above this demo profile. No root cause is confirmed.',action:'diagnostics_only'}),
      Object.freeze({asset:'M-02',type:'health',severity:'P3',title:'Packaging cycle completed',detail:'A fictional cycle-complete event was received.',action:'read_only'}),
      Object.freeze({asset:'M-04',type:'connectivity',severity:'P1',title:'Line 4 telemetry became stale',detail:'The sample telemetry timestamp is outside this demo freshness window. Current machine state is unknown.',action:'human_review_only'})
    ]),
    sensor: Object.freeze([
      Object.freeze({asset:'M-01',type:'telemetry',severity:'P2',title:'Vibration anomaly detected',detail:'Fictional sample vibration 6.2 mm/s is above this demo profile. No root cause is confirmed.',action:'diagnostics_only'})
    ]),
    critical: Object.freeze([
      Object.freeze({asset:'M-03',type:'safety',severity:'P0',title:'Safety-zone alert received',detail:'A fictional safety signal indicates possible people-at-risk context. Automation stops; site emergency procedures and qualified human response take priority.',action:'stop_and_escalate'})
    ]),
    offline: Object.freeze([
      Object.freeze({asset:'M-02',type:'connectivity',severity:'P1',title:'Machine heartbeat missing',detail:'No fictional heartbeat was received in the sample window. Asset state is unknown and requires local human verification.',action:'human_review_only'})
    ])
  });

  const CAPABILITIES = Object.freeze({
    modelInference: false,
    liveTelemetry: false,
    customerSystemConnection: false,
    machineControl: false,
    externalActions: false,
    humanReviewRequired: true,
    dataSource: 'fictional_browser_simulation'
  });

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function validateState(state) {
    if (!state || typeof state !== 'object' || !Array.isArray(state.assets) ||
        !Array.isArray(state.events) || !Array.isArray(state.incidents) ||
        !Number.isInteger(state.eventIndex) || state.eventIndex < 0 ||
        !Number.isInteger(state.clock) || state.clock < 0 ||
        !Number.isInteger(state.escalations) || state.escalations < 0) {
      throw new TypeError('invalid_demo_state');
    }
  }

  function createInitialState() {
    return {
      assets: BASE_ASSETS.map(clone),
      events: [],
      incidents: [],
      escalations: 0,
      eventIndex: 0,
      clock: 0
    };
  }

  function advance(state, scenarioId) {
    validateState(state);
    const scenario = SCENARIOS[scenarioId];
    if (!scenario) throw new TypeError('unknown_demo_scenario');
    const next = clone(state);
    const definition = scenario[next.eventIndex];
    if (!definition) return Object.freeze({state:next,event:null,done:true});
    const asset = next.assets.find((item) => item.id === definition.asset);
    if (!asset) throw new Error('demo_asset_missing');

    next.clock += 1;
    next.eventIndex += 1;
    if (definition.severity === 'P0') asset.state = 'critical';
    else if (definition.severity === 'P1' || definition.severity === 'P2') asset.state = 'warning';
    else asset.state = 'healthy';
    if (definition.type === 'telemetry') {
      asset.temp = Math.max(asset.temp, definition.asset === 'M-01' ? 0 : 78);
      asset.vibration = Math.max(asset.vibration, definition.asset === 'M-01' ? 6.2 : 5.7);
    }

    const time = 'T+' + String(next.clock).padStart(2, '0') + ' min';
    const incident = {
      id:'INC-' + String(1000 + next.incidents.length + 1),
      asset:definition.asset,
      title:definition.title,
      severity:definition.severity,
      detail:definition.detail,
      action:definition.action,
      time,
      resolved:false,
      source:'fictional_browser_simulation'
    };
    const event = {asset:definition.asset,title:definition.title,detail:definition.detail,time,source:'fictional_browser_simulation'};
    next.incidents.push(incident);
    next.events.push(event);
    if (definition.severity === 'P0' || definition.severity === 'P1') next.escalations += 1;
    return Object.freeze({state:next,event:clone(event),incident:clone(incident),done:false});
  }

  function answerQuestion(state, question) {
    validateState(state);
    if (typeof question !== 'string' || !question.trim()) return 'Enter a question first.';
    if (question.length > 180) return 'Question is too long. Keep it under 180 characters.';
    const q = question.trim().toLowerCase();
    const open = state.incidents.filter((item) => !item.resolved);
    if (/how many|number of|कितने/.test(q)) {
      return 'There are ' + open.length + ' open simulated incident(s), across ' + state.assets.length +
        ' fictional assets. Source: current in-browser demo state; not live telemetry.';
    }
    if (/safety|सुरक्षा|people|person/.test(q)) {
      const critical = state.incidents.filter((item) => item.severity === 'P0');
      return critical.length
        ? 'P0 safety signal exists in the fictional sample. Automation is stopped. Follow the site emergency procedure and contact the designated human response team. Source: ' + critical.map((item) => item.id + ' (' + item.asset + ')').join(', ') + '. This is not a live safety alert.'
        : 'No P0 safety signal exists in the current fictional sample. This is not proof of real-world safety; sample data only.';
    }
    const explicitAssetId = (q.match(/\b[a-z]-\d{2}\b/i) || [])[0];
    const target = explicitAssetId
      ? state.assets.find((item) => item.id.toLowerCase() === explicitAssetId.toLowerCase())
      : state.assets.find((item) =>
          q.includes(item.line.toLowerCase()) || q.includes(item.name.toLowerCase())
        ) || state.assets.find((item) => item.id === 'M-04');
    if (!target) return 'No matching asset found in this fictional inventory. Try Line 4 or M-01 to M-04.';
    const related = state.incidents.filter((item) => item.asset === target.id && !item.resolved);
    const latest = related[related.length - 1];
    let report = 'Asset: ' + target.name + ' (' + target.id + '), ' + target.line + '.\n' +
      'Current simulated state: ' + target.state.toUpperCase() + '.\n' +
      'Latest sample reading: ' + target.temp + '°C; vibration ' + target.vibration + ' mm/s.\n';
    if (latest) {
      report += 'Latest incident: ' + latest.id + ' — ' + latest.title + ' (' + latest.severity + ').\n' +
        'Evidence: ' + latest.detail + '\nPolicy: ' + latest.action + '.\n';
    } else {
      report += 'No incident recorded for this asset in the current sample window.\n';
    }
    report += 'Actions actually performed: none.\nNext step: ' +
      (latest && (latest.severity === 'P0' || latest.severity === 'P1')
        ? 'designated manager or qualified technician must review and verify locally using approved site procedures.'
        : 'review the read-only sample evidence; arrange human inspection if a real alert exists.') +
      '\nSource: fictional browser simulation; not live telemetry.';
    return report;
  }

  function prepareEscalation(state) {
    validateState(state);
    const open = state.incidents.filter((item) => !item.resolved);
    if (!open.length) return null;
    const highest = open.find((item) => item.severity === 'P0') ||
      open.find((item) => item.severity === 'P1') || open[0];
    const text = 'SIMULATED ESCALATION DRAFT\nIncident: ' + highest.id +
      '\nAsset: ' + highest.asset + '\nPriority: ' + highest.severity +
      '\nIssue: ' + highest.title + '\nEvidence: ' + highest.detail +
      '\nAgent action: no physical or external action performed.' +
      '\nRequested human next step: acknowledge, assign a qualified technician, and follow approved site procedure.' +
      '\n\nThis is a local draft only. Nothing was sent to anyone.';
    return Object.freeze({
      status:'draft',
      incidentId:highest.id,
      priority:highest.severity,
      text,
      humanReviewRequired:true,
      externalActionsPerformed:false,
      sent:false
    });
  }

  function getCapabilities() {
    return clone(CAPABILITIES);
  }

  function listScenarios() {
    return Object.keys(SCENARIOS).map((id) => ({id,eventCount:SCENARIOS[id].length}));
  }

  return Object.freeze({createInitialState,advance,answerQuestion,prepareEscalation,getCapabilities,listScenarios});
}));
