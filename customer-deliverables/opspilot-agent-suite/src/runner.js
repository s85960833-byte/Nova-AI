'use strict';

const { contracts } = require('./contracts');
const opspilot = require('./agents/opspilot');
const marketing = require('./agents/marketing');
const revops = require('./agents/revops');
const { resolveExecutionContext, buildAuditEvent } = require('./enterprise-core');
const AGENTS = Object.freeze({ opspilot, marketing, revops });
const MAX_TASK_CHARS = 6000;
const MAX_CONTEXT_CHARS = 18000;
const MAX_OUTPUT_CHARS = 20000;

function serializedLength(value) {
  try { return JSON.stringify(value).length; } catch { return Number.POSITIVE_INFINITY; }
}

function validateRunInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('run_input_must_be_an_object');
  const task = typeof input.task === 'string' ? input.task.trim() : '';
  const context = input.context === undefined ? {} : input.context;
  const tenantId = typeof input.tenantId === 'string' ? input.tenantId.trim() : '';
  if (!tenantId || tenantId.length > 128) throw new TypeError('tenant_id_required');
  if (task.length < 3) throw new TypeError('task_required');
  if (task.length > MAX_TASK_CHARS) throw new RangeError('task_too_large');
  if (!context || typeof context !== 'object' || Array.isArray(context)) throw new TypeError('context_must_be_an_object');
  if (serializedLength(context) > MAX_CONTEXT_CHARS) throw new RangeError('context_too_large');
  return { task, context, tenantId };
}

function createAgentSuite(options = {}) {
  const provider = options.provider;
  if (!provider || typeof provider.complete !== 'function') throw new TypeError('provider_complete_required');
  const authorize = options.authorize;
  const recordAudit = options.recordAudit;
  if (typeof authorize !== 'function') throw new TypeError('server_authorization_callback_required');
  if (typeof recordAudit !== 'function') throw new TypeError('audit_persistence_callback_required');
  const modelName = typeof options.modelName === 'string' && options.modelName.trim()
    ? options.modelName.trim().slice(0, 120)
    : (typeof provider.model === 'string' ? provider.model.slice(0, 120) : 'customer-configured-model');
  const maxTokens = Number.isInteger(options.maxTokens) ? options.maxTokens : 1800;
  const temperature = Number.isFinite(options.temperature) ? options.temperature : 0.2;
  if (maxTokens < 100 || maxTokens > 4000) throw new RangeError('runner_max_tokens_out_of_range');
  if (temperature < 0 || temperature > 1) throw new RangeError('runner_temperature_out_of_range');

  function createRunner(agentId) {
    const implementation = AGENTS[agentId];
    if (!implementation) throw new TypeError('unknown_agent_id');
    return async function run(input) {
      const validated = validateRunInput(input);
      const access = await resolveExecutionContext(authorize, agentId, validated.tenantId);
      const startedAt = new Date().toISOString();
      const messages = implementation.buildMessages(validated.task, validated.context);
      if (serializedLength(messages) > 30000) throw new RangeError('prompt_too_large');
      const raw = await provider.complete({ messages, maxTokens, temperature });
      const output = typeof raw === 'string' ? raw : raw && typeof raw.output === 'string' ? raw.output : '';
      if (!output.trim()) throw new Error('provider_returned_empty_output');
      if (output.length > MAX_OUTPUT_CHARS) throw new RangeError('provider_output_too_large');
      const completedAt = new Date().toISOString();
      const providerMeta = raw && typeof raw === 'object' ? raw : {};
      const auditEvent = buildAuditEvent({
        agentId, access, startedAt, completedAt,
        model: typeof providerMeta.model === 'string' ? providerMeta.model.slice(0, 120) : modelName,
        promptTokens: providerMeta.promptTokens,
        completionTokens: providerMeta.completionTokens
      });
      try { await recordAudit(auditEvent); } catch { throw new Error('audit_persistence_failed'); }
      return Object.freeze({
        tenantId: access.tenantId,
        agent: Object.freeze({ id: implementation.contract.id, name: implementation.contract.name, version: implementation.contract.version }),
        status: 'draft',
        output: output.slice(0, MAX_OUTPUT_CHARS),
        humanReviewRequired: true,
        externalActionsEnabled: false,
        externalActionsPerformed: false,
        machineControlEnabled: false,
        model: typeof providerMeta.model === 'string' ? providerMeta.model.slice(0, 120) : modelName,
        usage: Object.freeze({
          promptTokens: Number.isInteger(providerMeta.promptTokens) ? providerMeta.promptTokens : null,
          completionTokens: Number.isInteger(providerMeta.completionTokens) ? providerMeta.completionTokens : null
        }),
        auditEvent
      });
    };
  }

  return Object.freeze({
    contracts,
    opspilot: createRunner('opspilot'),
    marketing: createRunner('marketing'),
    revops: createRunner('revops')
  });
}

module.exports = { createAgentSuite, validateRunInput };
