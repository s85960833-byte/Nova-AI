'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

// The deployed OpsPilot website is a showcase, not a customer SaaS console.
const PUBLIC_FILES = new Set([
  'ops-pilot.html', 'ops-pilot-factory-demo.html', 'ops-pilot-demo-agent.js',
  'privacy.html', 'terms.html', '404.html', 'favicon.svg',
  'robots.txt', 'sitemap.xml'
]);

const SHOWCASE_REDIRECTS = new Set([
  '/index.html', '/builder.html', '/studio.html',
  '/ops-pilot-workspace.html', '/ops-pilot-demo.html',
  '/tenant-admin.html'
]);

// Keep only the infrastructure health endpoint public. Customer-specific
// agents and their credentials are deployed separately for each engagement.
const PUBLIC_API_ROUTES = new Set(['/api/health']);

const REWRITES = Object.freeze({
  '/api/google-oauth-callback': { pathname: '/api/google-oauth', query: { callback: '1' } },
  '/api/ops-incident-events': { pathname: '/api/ops-incidents', query: { view: 'events' } },
  '/api/specialist-runs': { pathname: '/api/specialist-run', query: {} },
  '/api/runs': { pathname: '/api/agent-run', query: {} },
  '/api/audit-events': { pathname: '/api/approvals', query: { view: 'audit' } }
});

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.js': 'application/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
});

function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self' data:");
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

function resolveApiRequest(req, url) {
  const rewrite = REWRITES[url.pathname];
  if (rewrite) {
    url.pathname = rewrite.pathname;
    for (const [key, value] of Object.entries(rewrite.query)) {
      if (!url.searchParams.has(key)) url.searchParams.set(key, value);
    }
  }
  const match = /^\/api\/([a-z0-9-]+)$/.exec(url.pathname);
  if (!match) return null;
  const handlerPath = path.join(ROOT, 'api', match[1] + '.js');
  req.url = url.pathname + url.search;
  return handlerPath;
}

async function serveStatic(req, res, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.statusCode = 400;
    res.end('Bad request');
    return;
  }
  if (pathname.includes('\\') || pathname.split('/').includes('..')) {
    res.statusCode = 400;
    res.end('Bad request');
    return;
  }
  const name = pathname.slice(1);
  if (!PUBLIC_FILES.has(name)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  try {
    const body = await fs.readFile(path.join(ROOT, name));
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME_TYPES[path.extname(name)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Length', body.length);
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.statusCode = 404;
    res.end('Not found');
  }
}

function createServer() {
  const server = http.createServer(async (req, res) => {
    applySecurityHeaders(res);
    let url;
    try {
      url = new URL(req.url || '/', 'http://' + (req.headers.host || 'localhost'));
    } catch {
      res.statusCode = 400;
      res.end('Bad request');
      return;
    }

    if (url.pathname === '/') {
      url.pathname = '/ops-pilot.html';
    } else if (SHOWCASE_REDIRECTS.has(url.pathname)) {
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        res.statusCode = 405;
        res.end('Method not allowed');
        return;
      }
      res.statusCode = 302;
      res.setHeader('Location', '/ops-pilot.html');
      res.setHeader('Cache-Control', 'no-store');
      res.end();
      return;
    }

    if (url.pathname.startsWith('/api/')) {
      if (!PUBLIC_API_ROUTES.has(url.pathname)) {
        res.statusCode = 410;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify({ error: 'custom_agent_delivery_only' }));
        return;
      }
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        res.statusCode = 405;
        res.end('Method not allowed');
        return;
      }
      const handlerPath = resolveApiRequest(req, url);
      if (!handlerPath) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'not_found' }));
        return;
      }
      try {
        await fs.access(handlerPath);
      } catch {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'not_found' }));
        return;
      }
      try {
        const handler = require(handlerPath);
        if (typeof handler !== 'function') throw new Error('invalid_api_handler');
        await handler(req, res);
      } catch {
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify({ error: 'internal_server_error' }));
        } else if (!res.writableEnded) {
          res.end();
        }
      }
      return;
    }

    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      res.statusCode = 405;
      res.end('Method not allowed');
      return;
    }
    await serveStatic(req, res, url);
  });
  server.headersTimeout = 10000;
  server.requestTimeout = 30000;
  server.keepAliveTimeout = 5000;
  return server;
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, HOST, () => {
    process.stdout.write('OpsPilot public showcase listening on ' + HOST + ':' + PORT + '\\n');
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = { createServer, PUBLIC_FILES, REWRITES, SHOWCASE_REDIRECTS, PUBLIC_API_ROUTES };
