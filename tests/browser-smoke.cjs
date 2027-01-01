'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const { webcrypto } = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const localWorkspace = require('../device-local-workspace.js');

async function runLocalWorkspaceUnitTests() {
  let sequence = 0;
  const rows = new Map();
  const vault = {
    isUnlocked: () => true,
    async list(type) {
      return [...rows.values()].filter(row => !type || row.type === type);
    },
    async save(type, value) {
      const id = 'row-' + (++sequence);
      const row = { id, type, value: structuredClone(value) };
      rows.set(id, row);
      return { id, type };
    },
    async update(id, type, value) {
      const row = rows.get(id);
      assert.ok(row && row.type === type, 'updates must target an existing local record');
      rows.set(id, { id, type, value: structuredClone(value) });
      return { id, type };
    }
  };
  const owner = { id:'qa-owner-id', email:'owner@local.test' };
  const manager = { id:'qa-manager-id', email:'manager@local.test' };
  const stranger = { id:'qa-stranger-id', email:'stranger@local.test' };

  const ws = await localWorkspace.createWorkspace(vault, 'QA Factory', owner);
  assert.equal(ws.storage, 'encrypted_device_vault');
  await localWorkspace.assignManager(vault, ws.id, manager.email, owner);
  assert.equal((await localWorkspace.listWorkspaces(vault, manager)).length, 1);
  assert.equal((await localWorkspace.listWorkspaces(vault, stranger)).length, 0);
  await assert.rejects(() => localWorkspace.listIncidents(vault, ws.id, stranger), /local_workspace_role_required/);
  await assert.rejects(() => localWorkspace.assignManager(vault, ws.id, owner.email, owner), /manager_must_be_distinct_from_owner/);

  const incident = await localWorkspace.createIncident(vault, ws.id, {
    assetId:'press-01', title:'QA incident', summary:'Synthetic test incident only',
    severity:'P1', customerConsent:true
  }, owner);
  assert.equal(incident.status, 'awaiting_human');
  assert.equal(incident.automation, 'stop_and_escalate');
  await assert.rejects(() => localWorkspace.transitionIncident(vault, ws.id, incident.id, 'resolved', {
    evidenceReviewed:true, evidenceRef:'qa-evidence', verifiedAt:new Date().toISOString()
  }, manager), /human_confirmation_required/);
  const resolved = await localWorkspace.transitionIncident(vault, ws.id, incident.id, 'resolved', {
    evidenceReviewed:true, evidenceRef:'qa-evidence', verifiedAt:new Date().toISOString(), humanConfirmed:true
  }, manager);
  assert.equal(resolved.status, 'resolved');

  const approval = await localWorkspace.createApproval(vault, ws.id, {
    agent_id:'marketing', action:'publish_campaign', payload:'Synthetic QA campaign approval'
  }, owner);
  const ownerSigned = await localWorkspace.signoffApproval(vault, ws.id, approval.id, 'approved', owner);
  assert.equal(ownerSigned.status, 'pending', 'one role must not complete dual-control approval');
  await assert.rejects(() => localWorkspace.signoffApproval(vault, ws.id, approval.id, 'approved', owner), /approval_role_already_signed/);
  const fullySigned = await localWorkspace.signoffApproval(vault, ws.id, approval.id, 'approved', manager);
  assert.equal(fullySigned.status, 'approved');
  assert.equal(fullySigned.signoffs.length, 2);
  assert.equal((await localWorkspace.listAudit(vault, ws.id, owner)).length >= 6, true);
  assert.equal((await localWorkspace.listIncidents(vault, ws.id, manager))[0].status, 'resolved');
  assert.equal((await localWorkspace.listApprovals(vault, ws.id, manager))[0].status, 'approved');
}

const root = path.resolve(__dirname, '..');
const mime = {'ops-pilot.html':'text/html; charset=utf-8','ops-pilot-factory-demo.html':'text/html; charset=utf-8','ops-pilot-demo-agent.js':'application/javascript; charset=utf-8'};
const retiredRoutes = new Set(['/index.html','/builder.html','/studio.html','/ops-pilot-workspace.html','/ops-pilot-demo.html','/tenant-admin.html']);

async function main() {
  await runLocalWorkspaceUnitTests();
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (retiredRoutes.has(pathname)) {
      res.writeHead(302, {'location':'/ops-pilot.html','cache-control':'no-store'});
      res.end();
      return;
    }
    const relative = pathname === '/' ? 'ops-pilot.html' : pathname.slice(1);
    if (!Object.hasOwn(mime, relative)) {
      res.writeHead(404); res.end('Not found'); return;
    }
    try {
      const body = await fs.readFile(path.join(root, relative));
      res.writeHead(200, {'content-type': mime[relative], 'cache-control':'no-store'});
      res.end(body);
    } catch {
      res.writeHead(500); res.end('Unable to load test fixture');
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  let browser;

  try {
    browser = await chromium.launch({headless:true});
    const context = await browser.newContext({viewport:{width:1365,height:900},acceptDownloads:true});
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    const page = await context.newPage();
    let healthResponse = {status:'setup_required',readyForAuthenticatedRuns:false};
    await page.route('**/api/health', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify(healthResponse)
    }));
    const pageErrors = [];
    const consoleErrors = [];
    const failedHttpResponses = [];
    const externalRequests = [];
    const publicApiRequests = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('response', response => { if (response.status() >= 400) failedHttpResponses.push({status:response.status(),url:response.url()}); });
    page.on('request', request => {
      if (request.url().startsWith('http') && !request.url().startsWith(baseUrl)) externalRequests.push(request.url());
      if (request.url().startsWith(baseUrl) && new URL(request.url()).pathname.startsWith('/api/')) publicApiRequests.push(new URL(request.url()).pathname);
    });

    // Public showcase: responsive custom-agent service page with local-only inquiry builder.
    const home = await page.goto(baseUrl, {waitUntil:'networkidle'});
    assert.equal(home.status(), 200, 'homepage must return HTTP 200');
    assert.match(await page.title(), /OpsPilot Official.*Custom AI Agents/);
    assert.match(await page.locator('h1').innerText(), /AI agents built around your business/);
    assert.equal(await page.locator('.card').count(), 3, 'showcase must describe the three custom-agent specialisations');
    assert.match(await page.locator('body').innerText(), /CUSTOM AI AGENT DEVELOPMENT/);
    assert.match(await page.locator('body').innerText(), /Marketing Agent/);
    assert.match(await page.locator('body').innerText(), /RevOps Agent/);
    assert.equal(await page.locator('input[type="password"]').count(), 0, 'public showcase must not expose a password/login form');
    assert.equal(await page.locator('input[type="email"]').count(), 0, 'public showcase must not collect account credentials');
    assert.equal(await page.locator('form').count(), 0, 'local brief controls must never use a submitting HTML form');
    assert.equal(await page.locator('button[type="submit"]').count(), 0, 'public showcase must not submit text to a server');


    await page.locator('#company').fill('QA Manufacturing');
    await page.locator('#task').fill('Prepare a weekly campaign summary from approved sample data.');
    await page.locator('#agentType').selectOption({label:'Marketing Agent'});
    await page.getByRole('button', {name:'Prepare project brief'}).click();
    await page.locator('#briefOutput').waitFor({state:'visible'});
    assert.match(await page.locator('#briefOutput').inputValue(), /QA Manufacturing/);
    assert.match(await page.locator('#briefOutput').inputValue(), /Marketing Agent/);
    assert.match(await page.locator('#briefStatus').innerText(), /Nothing has been sent/);
    await page.locator('#copyBrief').click();
    const copiedBrief = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(copiedBrief, /Prepare a weekly campaign summary/);

    const showcaseResponse = await page.goto(baseUrl + '/ops-pilot.html', {waitUntil:'networkidle'});
    assert.equal(showcaseResponse.status(), 200, 'canonical OpsPilot showcase route must return HTTP 200');
    assert.match(new URL(page.url()).pathname, /ops-pilot\.html$/);
    assert.match(await page.locator('h1').innerText(), /AI agents built around your business/);

    // All former builder, demo, login and customer-workspace URLs must resolve to the public showcase.
    for (const route of ['/index.html','/builder.html','/studio.html','/ops-pilot-workspace.html','/ops-pilot-demo.html','/tenant-admin.html']) {
      const response = await page.goto(baseUrl + route, {waitUntil:'networkidle'});
      assert.equal(response.status(), 200, route + ' must finish on the public showcase');
      assert.match(new URL(page.url()).pathname, /ops-pilot\.html$/);
      assert.equal(await page.locator('input[type="password"]').count(), 0, route + ' must not expose a login form');
    }

    // The public site no longer exposes NOVA Studio or OpsPilot customer workspaces.
    for (const route of ['/studio.html','/ops-pilot-workspace.html','/tenant-admin.html']) {
      const response = await page.goto(baseUrl + route, {waitUntil:'networkidle'});
      assert.equal(response.status(), 200);
      assert.match(new URL(page.url()).pathname, /ops-pilot\.html$/);
    }

    // No placeholder/legacy demo should be mistaken for the owner's supplied demo agent.
    const retiredDemo = await page.goto(baseUrl + '/ops-pilot-demo.html', {waitUntil:'networkidle'});
    assert.equal(retiredDemo.status(), 200);
    assert.match(new URL(page.url()).pathname, /ops-pilot\.html$/);

    // Public synthetic factory demo: browser-only deterministic scenarios, no model/API/external action.
    const factoryDemoResponse = await page.goto(baseUrl + '/ops-pilot-factory-demo.html', {waitUntil:'networkidle'});
    assert.equal(factoryDemoResponse.status(), 200);
    assert.match(new URL(page.url()).pathname, /ops-pilot-factory-demo\.html$/);
    assert.match(await page.title(), /Synthetic Factory Demo/);
    assert.match(await page.locator('body').innerText(), /SIMULATION ONLY/);
    await page.locator('#scenario').selectOption('critical');
    await page.getByRole('button', {name:'Simulate next event'}).click();
    assert.match(await page.locator('#incidents').innerText(), /Safety-zone alert received/);
    await page.locator('#question').fill('Is there a safety concern?');
    await page.getByRole('button', {name:'Ask OpsPilot'}).click();
    assert.match(await page.locator('#answer').innerText(), /P0 safety signal exists/);
    await page.getByRole('button', {name:'Prepare manager escalation'}).click();
    assert.match(await page.locator('#answer').innerText(), /SIMULATED ESCALATION DRAFT/);
    assert.match(await page.locator('#manager-status').innerText(), /Nothing was sent/);
    assert.equal(await page.locator('#metric-escalations').innerText(), '1');


    // Mobile layout: no horizontal overflow, nav opens/closes, preview remains accessible.
    const mobile = await context.newPage();
    await mobile.setViewportSize({width:375,height:812});
    await mobile.goto(baseUrl, {waitUntil:'networkidle'});
    assert.match(await mobile.locator('h1').innerText(), /AI agents built around your business/);
    const overflowHome = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflowHome, false, 'public showcase must not overflow at 375px');
    assert.equal(await mobile.locator('.card').count(), 3, 'mobile showcase must display all agent categories');
    assert.equal(await mobile.locator('input[type="password"]').count(), 0, 'mobile showcase must not expose login');

    await mobile.locator('#company').fill('Mobile QA Company');
    await mobile.locator('#task').fill('Draft a harmless customer research summary.');
    await mobile.locator('#agentType').selectOption({label:'Operations Agent'});
    await mobile.getByRole('button', {name:'Prepare project brief'}).click();
    assert.match(await mobile.locator('#briefOutput').inputValue(), /Mobile QA Company/);
    assert.match(await mobile.locator('#briefStatus').innerText(), /Nothing has been sent/);

    for (const route of ['/index.html','/builder.html','/studio.html','/ops-pilot-workspace.html','/ops-pilot-demo.html','/tenant-admin.html']) {
      const response = await mobile.goto(baseUrl + route, {waitUntil:'networkidle'});
      assert.equal(response.status(), 200, 'mobile legacy route must resolve to showcase: ' + route);
      assert.match(new URL(mobile.url()).pathname, /ops-pilot\.html$/);
      assert.equal(await mobile.locator('input[type="password"]').count(), 0);
    }

    const mobileDemo = await mobile.goto(baseUrl + '/ops-pilot-factory-demo.html', {waitUntil:'networkidle'});
    assert.equal(mobileDemo.status(), 200, 'synthetic demo must load on mobile');
    assert.match(new URL(mobile.url()).pathname, /ops-pilot-factory-demo\.html$/);
    assert.match(await mobile.locator('body').innerText(), /SIMULATION ONLY/);
    const overflowDemo = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflowDemo, false, 'synthetic demo must not overflow at 375px');

    assert.deepEqual(publicApiRequests, [], 'showcase must make no API calls, including passive page-load inference');
    assert.deepEqual(externalRequests, [], 'public showcase must not load unapproved third-party resources');
    assert.deepEqual(pageErrors, [], 'browser runtime must not throw uncaught errors');
    assert.deepEqual(consoleErrors, [], 'browser console must not report errors');
    console.log('PASS: desktop/mobile custom-agent showcase, local-only project brief, retired login/workspace routes, no public API requests, and browser runtime.');
    await context.close();
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
