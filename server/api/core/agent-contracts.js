'use strict';

const CONTRACTS = Object.freeze({
  opspilot: require('../../../agents/opspilot/contract.json'),
  marketing: require('../../../agents/marketing/contract.json'),
  revops: require('../../../agents/revops/contract.json')
});

function getAgentContract(agentId) {
  return Object.prototype.hasOwnProperty.call(CONTRACTS, agentId) ? CONTRACTS[agentId] : null;
}

function listAgentContracts() {
  return Object.keys(CONTRACTS).map((id) => ({
    id,
    name: CONTRACTS[id].name,
    description: CONTRACTS[id].description,
    capabilities: CONTRACTS[id].capabilities.slice()
  }));
}

module.exports = { getAgentContract, listAgentContracts };
