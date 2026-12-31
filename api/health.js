'use strict';

// Public health reports only that the static showcase is alive. It deliberately
// reveals no account, model-provider, credential, mailbox, or customer state.
module.exports = function health(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'method_not_allowed' }));
    return;
  }

  const body = JSON.stringify({
    service: 'OpsPilot Official Public Showcase',
    status: 'ok',
    productMode: 'custom_agent_development',
    capabilities: {
      publicShowcase: true,
      publicLogin: false,
      customerWorkspace: false,
      sharedAgentExecution: false,
      modelInference: false,
      externalActions: false
    }
  });
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', String(Buffer.byteLength(body)));
  res.end(req.method === 'HEAD' ? undefined : body);
};
