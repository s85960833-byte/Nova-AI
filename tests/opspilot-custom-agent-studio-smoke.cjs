'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'ops-pilot.html'), 'utf8');
const server = fs.readFileSync(path.join(root, 'server/self-host.js'), 'utf8');
const runtimeTest = fs.readFileSync(path.join(root, 'tests/self-host-runtime-smoke.cjs'), 'utf8');
for (const phrase of ['CUSTOM AI AGENT DEVELOPMENT', 'OpsPilot Agent', 'Marketing Agent', 'RevOps Agent', 'Handover', 'SAMPLE ONLY', 'Prepare project brief']) assert.ok(html.includes(phrase), 'missing showcase content: ' + phrase);
assert.match(html, /name="viewport"/i);
assert.match(html, /max-width:760px/);
assert.match(html, /prefers-reduced-motion/);
assert.match(html, /aria-live="polite"/);
assert.match(html, /Nothing has been sent/);
assert.doesNotMatch(html, /supabase|gemini|nylas|gmail|ops-pilot-workspace/i);
assert.match(html, /id="briefForm"/);
assert.match(html, /Brief prepared locally\. Nothing has been sent/);
assert.doesNotMatch(html, /href=["'](?:\/ops-pilot-workspace|\/studio|\/builder)/i);
assert.match(server, /const PUBLIC_API_ROUTES = new Set\(\['\/api\/health'\]\)/);
assert.match(server, /custom_agent_delivery_only/);
for (const pathName of ['/ops-pilot-workspace.html','/studio.html','/builder.html','/tenant-admin.html']) {
  assert.ok(server.includes("'" + pathName + "'"), 'legacy route must be explicitly retired: ' + pathName);
}
assert.match(runtimeTest, /public showcase deployment/);
console.log('PASS OpsPilot Official public custom-agent showcase and no-login route checks');
