'use strict';

const DEFAULT_MAX_TASK_CHARS = 8000;
const DEFAULT_MAX_CONTEXT_CHARS = 12000;
const DEFAULT_MAX_OUTPUT_CHARS = 16000;

function serialisedSize(value) {
  try {
    return JSON.stringify(value).length;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

function createAgent(options = {}) {
  const provider = options.provider;
  const agentName = String(options.agentName || 'Customer Agent').slice(0, 100);
  const systemInstruction = String(options.systemInstruction || 'Prepare a useful draft. Do not perform external actions. Clearly state uncertainty.');
  const maxTaskChars = Number(options.maxTaskChars || DEFAULT_MAX_TASK_CHARS);
  const maxContextChars = Number(options.maxContextChars || DEFAULT_MAX_CONTEXT_CHARS);
  const maxOutputChars = Number(options.maxOutputChars || DEFAULT_MAX_OUTPUT_CHARS);

  if (!provider || typeof provider.complete !== 'function') {
    throw new TypeError('provider.complete is required');
  }

  return Object.freeze({
    name: agentName,
    async run(input = {}) {
      const task = typeof input.task === 'string' ? input.task.trim() : '';
      const context = input.context === undefined ? {} : input.context;

      if (!task) throw new TypeError('task_required');
      if (task.length > maxTaskChars) throw new RangeError('task_too_large');
      if (!context || typeof context !== 'object' || Array.isArray(context)) {
        throw new TypeError('context_must_be_an_object');
      }
      if (serialisedSize(context) > maxContextChars) throw new RangeError('context_too_large');

      const raw = await provider.complete({
        systemInstruction,
        task,
        context
      });
      const output = typeof raw === 'string'
        ? raw
        : raw && typeof raw.output === 'string' ? raw.output : '';

      if (!output.trim()) throw new Error('provider_returned_empty_output');
      if (output.length > maxOutputChars) throw new RangeError('provider_output_too_large');

      return Object.freeze({
        agent: Object.freeze({ name: agentName }),
        status: 'draft',
        output,
        humanReviewRequired: true,
        externalActionsPerformed: false
      });
    }
  });
}

module.exports = { createAgent };
