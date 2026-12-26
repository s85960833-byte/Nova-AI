'use strict';

const runtimes = Object.freeze({
  opspilot: require('../../../agents/opspilot/runtime'),
  marketing: require('../../../agents/marketing/runtime'),
  revops: require('../../../agents/revops/runtime')
});

function buildSpecialistMessages(agentId, input, context) {
  const runtime = Object.prototype.hasOwnProperty.call(runtimes, agentId) ? runtimes[agentId] : null;
  if (!runtime || typeof input !== 'string' || !input.trim()) return null;
  return runtime.buildMessages(input, context);
}

module.exports = { buildSpecialistMessages };
