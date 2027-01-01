'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'ops-pilot.html'), 'utf8');
const server = fs.readFileSync(path.join(root, 'server/self-host.js'), 'utf8');
const runtimeTest = fs.readFileSync(path.join(root, 'tests/self-host-runtime-smoke.cjs'), 'utf8');
const health = fs.readFileSync(path.join(root, 'api/health.js'), 'utf8');
const docker = fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8');
const privacy = fs.readFileSync(path.join(root, 'privacy.html'), 'utf8');
const terms = fs.readFileSync(path.join(root, 'terms.html'), 'utf8');
for (const phrase of ['CUSTOM AI AGENT DEVELOPMENT', 'OpsPilot Agent', 'Marketing Agent', 'RevOps Agent', 'Handover', 'SYNTHETIC DEMO · NO LIVE SYSTEM', 'Prepare project brief']) assert.ok(html.includes(phrase), 'missing showcase content: ' + phrase);
assert.match(html, /name="viewport"/i);
assert.match(html, /max-width:760px/);
assert.match(html, /prefers-reduced-motion/);
assert.match(html, /aria-live="polite"/);
assert.match(html, /Nothing has been sent/);
assert.ok(html.includes('href="/terms.html">Terms of use</a>'), 'terms must be reachable from the public showcase');
assert.doesNotMatch(html, /supabase|gemini|nylas|gmail|ops-pilot-workspace/i);
assert.match(html, /id="briefForm"/);
assert.match(html, /id="prepareBrief"[^>]*type="button"/);
assert.equal((html.match(/<form\\b/g) || []).length, 0, 'brief controls must not be inside an HTML form');
assert.equal(html.includes('type="submit"'), false, 'brief controls must never submit to a server');
assert.match(html, /Brief prepared locally\. Nothing has been sent/);
assert.doesNotMatch(html, /href=["'](?:\/ops-pilot-workspace|\/studio|\/builder)/i);
assert.match(server, /const PUBLIC_API_ROUTES = new Set\(\['\/api\/health'\]\)/);
assert.match(server, /custom_agent_delivery_only/);
for (const pathName of ['/ops-pilot-workspace.html','/studio.html','/builder.html','/tenant-admin.html']) {
  assert.ok(server.includes("'" + pathName + "'"), 'legacy route must be explicitly retired: ' + pathName);
}
assert.match(runtimeTest, /public showcase deployment/);
assert.match(health, /status: 'ok'/);
assert.doesNotMatch(health, /NOVA_SUPABASE|GEMINI_API_KEY|NYLAS_API_KEY|getModelProviderConfig/);
assert.equal(health.includes("require('../server/api/core/model-provider')"), false);
assert.match(health, /publicLogin: false/);
assert.match(health, /modelInference: false/);
assert.match(docker, /COPY api\/health\.js/);
assert.doesNotMatch(docker, /COPY agents|COPY server\/api|ops-pilot-workspace\.html/);
assert.equal(privacy.toLowerCase().includes('<script'), false, 'privacy page must not load third-party scripts');
for (const forbiddenHost of ['vercel.app','supabase.co','generativelanguage.googleapis.com','api.nylas.com']) {
  assert.equal(privacy.includes(forbiddenHost), false, 'privacy page must not load or link to retired provider host ' + forbiddenHost);
}
assert.match(privacy, /not submitted/);
assert.match(terms, /does not provide public customer accounts/);
const releaseStatus = fs.readFileSync(path.join(root, 'docs/OPSPILOT_PUBLIC_RELEASE_STATUS.md'), 'utf8');
assert.match(releaseStatus, /not ready for paid customer (pitch|delivery)/i);
assert.match(releaseStatus, /local-only/i);
console.log('PASS OpsPilot Official public custom-agent showcase and no-login route checks');
