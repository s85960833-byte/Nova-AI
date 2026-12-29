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
const mime = {'/':'text/html; charset=utf-8','/index.html':'text/html; charset=utf-8','/builder.html':'text/html; charset=utf-8','/studio.html':'text/html; charset=utf-8','/ops-pilot.html':'text/html; charset=utf-8','/ops-pilot-workspace.html':'text/html; charset=utf-8','/ops-pilot-demo.html':'text/html; charset=utf-8','/tenant-admin.html':'text/html; charset=utf-8','/device-vault.js':'application/javascript; charset=utf-8','/device-local-workspace.js':'application/javascript; charset=utf-8'};

async function main() {
  await runLocalWorkspaceUnitTests();
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!Object.hasOwn(mime, pathname) || !['index.html','builder.html','studio.html','ops-pilot.html','ops-pilot-workspace.html','ops-pilot-demo.html','tenant-admin.html','device-vault.js','device-local-workspace.js'].includes(relative)) {
      res.writeHead(404); res.end('Not found'); return;
    }
    try {
      const body = await fs.readFile(path.join(root, relative));
      res.writeHead(200, {'content-type': mime[pathname], 'cache-control':'no-store'});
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
    await page.route('**/_vercel/insights/script.js', route => route.fulfill({status:200,contentType:'application/javascript',body:'/* Vercel Analytics test stub */'}));
    let healthResponse = {status:'setup_required',readyForAuthenticatedRuns:false};
    await page.route('**/api/health', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify(healthResponse)
    }));
    const pageErrors = [];
    const consoleErrors = [];
    const failedHttpResponses = [];
    const externalRequests = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('response', response => { if (response.status() >= 400) failedHttpResponses.push({status:response.status(),url:response.url()}); });
    page.on('request', request => {
      if (request.url().startsWith('http') && !request.url().startsWith(baseUrl)) externalRequests.push(request.url());
    });

    // Landing page: metadata, English/Hindi switch, and CTA navigation.
    const home = await page.goto(baseUrl, {waitUntil:'networkidle'});
    assert.equal(home.status(), 200, 'homepage must return HTTP 200');
    assert.match(await page.title(), /OpsPilot/);
    assert.equal(await page.locator('#opspilot-intro').isVisible(), true, 'first visit must show the cinematic intro');
    assert.equal(await page.locator('.op-intro-name').innerText(), 'opspilot.official', 'intro must show the exact OpsPilot brand');
    await page.locator('#op-intro-skip').click();
    await page.locator('#opspilot-intro').waitFor({state:'detached'});
    assert.match(await page.locator('h1').innerText(), /Your Autonomous\s*Operations Agent/);
    assert.equal(await page.locator('.op-hero-copy a[href="ops-pilot-demo.html"]').count(), 1, 'primary hero CTA must open the OpsPilot demo');
    assert.match(await page.locator('.op-hero-copy a[href="ops-pilot-demo.html"]').innerText(), /Try Live Demo/);
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi', 'language toggle must switch to Hindi');
    assert.match(await page.locator('h1').innerText(), /Your Autonomous\s*Operations Agent/, 'OpsPilot hero title remains branded when language toggle changes');
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'language toggle must switch back to English');
    await page.locator('.op-hero-copy a[href="ops-pilot-demo.html"]').click();
    assert.match(new URL(page.url()).pathname, /ops-pilot-demo\.html$/);
    assert.match(await page.locator('h1').innerText(), /A clearer view/);
    await page.goto(baseUrl + '/builder.html', {waitUntil:'networkidle'});
    assert.match(await page.locator('h1').innerText(), /Shape an agent/);
    await page.locator('#builder-lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi', 'builder language toggle must switch to Hindi');
    assert.match(await page.locator('h1').innerText(), /अपने एजेंट/);
    await page.locator('#builder-lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'builder language toggle must switch back to English');

    // Builder: select a template, validate input, generate preview, and export JSON.
    await page.getByRole('button', {name:/Sales assistant/}).click();
    assert.equal(await page.locator('[data-template="sales"]').getAttribute('aria-pressed'), 'true');
    await page.getByLabel('Agent name').fill('OpsPilot QA Sales Agent');
    await page.getByLabel('What should this agent help with?').fill('Review a sample enquiry and prepare a follow-up draft for human approval.');
    await page.getByLabel('Who will use the result?').fill('Internal QA team');
    await page.getByLabel('What must the agent never do?').fill('Never send an external message without approval.');
    await page.getByRole('button', {name:'Generate workflow preview'}).click();
    await page.getByRole('heading', {name:'OpsPilot QA Sales Agent'}).waitFor();
    assert.equal(await page.locator('#preview-content .step').count(), 5, 'sales template must show five reviewable steps');
    assert.match(await page.locator('#preview-content').innerText(), /Never send an external message without approval/);
    assert.equal(await page.locator('#copy-button').isEnabled(), true);
    assert.equal(await page.locator('#download-button').isEnabled(), true);

    const taskBeforeLanguageSwitch = await page.getByLabel('What should this agent help with?').inputValue();
    await page.locator('#builder-lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi');
    assert.match(await page.locator('#preview-content').innerText(), /सेल्स सहायक/);
    assert.match(await page.locator('#preview-content').innerText(), /पूछताछ देखें/);
    assert.equal(await page.getByLabel('यह एजेंट किस काम में मदद करे?').inputValue(), taskBeforeLanguageSwitch, 'language switch must preserve entered task');
    await page.locator('#builder-lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.match(await page.locator('#preview-content').innerText(), /Sales assistant/);
    assert.match(await page.locator('#preview-content').innerText(), /Review the enquiry/);

    await page.locator('#copy-button').click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const copiedSpec = JSON.parse(copied);
    assert.equal(copiedSpec.name, 'OpsPilot QA Sales Agent');
    assert.equal(copiedSpec.execution.enabled, false);
    assert.equal(copiedSpec.execution.requiresHumanApproval, true);

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#download-button').click();
    const download = await downloadPromise;
    const downloadedPath = await download.path();
    assert.ok(downloadedPath, 'JSON download must produce a file');
    const downloadedSpec = JSON.parse(await fs.readFile(downloadedPath, 'utf8'));
    assert.equal(downloadedSpec.status, 'draft_specification_only_not_an_executable_agent');
    assert.equal(downloadedSpec.steps.length, 5);

    const harmlessMarkup = '<img src=x onerror=alert(1)> user-supplied text';
    await page.getByLabel('What should this agent help with?').fill(harmlessMarkup);
    await page.getByRole('button', {name:'Generate workflow preview'}).click();
    assert.match(await page.locator('#preview-content').innerText(), /<img src=x onerror=alert\(1\)> user-supplied text/);
    assert.equal(await page.locator('#preview-content img').count(), 0, 'user-provided markup must render as text, not executable HTML');

    await page.getByRole('button', {name:'Reset'}).click();
    assert.equal(await page.locator('#copy-button').isDisabled(), true, 'reset must disable export until another preview is generated');
    assert.equal(await page.locator('#download-button').isDisabled(), true);

    for (const templateId of ['support','sales','research','operations','content','custom']) {
      await page.locator('[data-template="' + templateId + '"]').click();
      await page.getByLabel('Agent name').fill('QA ' + templateId + ' Agent');
      await page.getByRole('button', {name:'Generate workflow preview'}).click();
      assert.equal(await page.locator('#preview-content .step').count(), 5, templateId + ' template must generate five workflow steps');
      assert.match(await page.locator('#preview-content h3').innerText(), new RegExp('QA ' + templateId + ' Agent'));
    }


    // The public OpsPilot agent route must open the no-login fictional-data demo directly.
    const publicAgentResponse = await page.goto(baseUrl + '/ops-pilot.html', {waitUntil:'networkidle'});
    assert.equal(publicAgentResponse.status(), 200, 'public OpsPilot agent route must return HTTP 200');
    assert.match(new URL(page.url()).pathname, /ops-pilot-demo\.html$/);
    assert.match(await page.locator('h1').innerText(), /A clearer view/);
    assert.match(await page.locator('body').innerText(), /fictional sample data only/i);

    // Studio: the workspace must fail closed while backend configuration is absent.
    healthResponse = {status:'setup_required',readyForAuthenticatedRuns:false};
    const studioResponse = await page.goto(baseUrl + '/studio.html', {waitUntil:'networkidle'});
    assert.equal(studioResponse.status(), 200, 'studio workspace must return HTTP 200');
    assert.match(await page.title(), /NOVA Studio/);
    assert.match(await page.locator('#setup-notice').innerText(), /runtime is not configured yet/i);
    assert.equal(await page.locator('#auth-panel').isVisible(), false, 'auth must stay disabled before backend setup');
    assert.equal(await page.locator('#workspace').isVisible(), false, 'agent execution must stay disabled before backend setup');

    // Device-local business-data encryption does not depend on a server-side
    // encryption key. Account sign-in may be available, but workspace data
    // and specialist runs remain locked until the user unlocks the device vault.
    healthResponse = {status:'configured',readyForAccountFeatures:true,readyForAuthenticatedRuns:false,readyForSpecialistRuns:false,checks:{specialistDataEncryptionConfigured:false}};
    await page.unroute('**/api/auth');
    await page.route('**/api/auth', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify({authenticated:false})
    }));
    const opsHealthCheck = page.waitForResponse(response => response.url().endsWith('/api/health'));
    const opsSetupResponse = await page.goto(baseUrl + '/ops-pilot-workspace.html', {waitUntil:'networkidle'});
    assert.equal(opsSetupResponse.status(), 200, 'Ops Pilot setup page must return HTTP 200');
    const opsHealthPayload = await (await opsHealthCheck).json();
    assert.equal(opsHealthPayload.readyForAccountFeatures, true, 'device-local mode must still allow Supabase account authentication');
    await page.locator('#auth').waitFor({state:'visible'});
    assert.equal(await page.locator('#notice').isVisible(), true,
      'a configured account service with an unavailable specialist runtime must show a readiness notice');
    assert.match(await page.locator('#notice').innerText(), /Specialist runs are unavailable/,
      'the readiness notice must explain the missing specialist configuration');
    assert.doesNotMatch(await page.locator('#notice').innerText(), /Checking service configuration/i,
      'the initial checking message must never remain after health verification');
    assert.equal(await page.locator('#workspace').isVisible(), false, 'specialist workspace must stay closed before account sign-in and local vault unlock');
    assert.equal(await page.locator('#auth').isVisible(), true, 'account sign-in should work even when server-side content encryption is absent');

    // Account creation must remain available when Supabase auth is configured,
    // even if model/encryption readiness has not yet enabled specialist runs.
    healthResponse = {status:'degraded_model_configuration_pending',readyForAccountFeatures:true,readyForSpecialistRuns:false};
    await page.route('**/api/auth', async route => {
      if (route.request().method() === 'GET') {
        // Session introspection returns a normal unauthenticated state in this
        // browser fixture; reserve HTTP errors for genuinely failed requests.
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:false})});
      }
      const body = route.request().postDataJSON();
      assert.equal(body.action,'request_magic_link');
      assert.equal(body.email,'new-user@example.test');
      assert.equal(Object.hasOwn(body,'password'),false,'passwordless sign-in must never ask for or submit a password');
      return route.fulfill({status:202,contentType:'application/json',body:JSON.stringify({sent:true,message:'check_email_for_sign_in_link'})});
    });
    await page.goto(baseUrl + '/ops-pilot-workspace.html', {waitUntil:'networkidle'});
    assert.equal(await page.locator('#auth').isVisible(), true, 'email sign-in must be available when account auth is configured');
    assert.equal(await page.locator('#password').count(), 0, 'passwordless sign-in must not render a password field');
    await page.locator('#email').fill('new-user@example.test');
    const signupResponse = page.waitForResponse(response => response.url().includes('/api/auth') && response.request().method() === 'POST');
    await page.locator('#send-link').click();
    await signupResponse;
    await page.waitForFunction(() => document.getElementById('auth-status').textContent.includes('60-second countdown'));
    assert.match(await page.locator('#auth-status').innerText(), /60-second countdown/);
    assert.equal(await page.locator('#workspace').isVisible(), false, 'workspace must stay closed until the email link is verified');
    assert.equal(await page.locator('#send-link').isDisabled(), true, 'resend must be throttled after a successful email request');
    assert.ok((await page.locator('#send-link').innerText()).startsWith('Resend in '), 'resend cooldown must be visible to the user');

    
    // Simulate verified email sign-in, then exercise a device-local OpsPilot workspace.
    await page.unroute('**/api/auth');
    let verifiedMagicLink = false;
    let activeUser = {id:'qa-owner-user',email:'owner@example.test'};
    const remoteBusinessRequests = [];
    await page.route('**/api/auth', async route => {
      if (route.request().method() === 'GET') {
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:true,user:activeUser})});
      }
      const body = route.request().postDataJSON();
      if (body.action === 'logout') {
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:false})});
      }
      assert.equal(body.action,'verify_magic_link_session');
      assert.equal(body.access_token,'qa-access-token');
      assert.equal(body.refresh_token,'qa-refresh-token');
      verifiedMagicLink = true;
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:true,user:activeUser})});
    });
    await page.route('**/api/tenants', route => {
      remoteBusinessRequests.push('/api/tenants');
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({tenants:[]})});
    });
    for (const endpoint of ['/api/approvals','/api/audit-events','/api/ops-incidents','/api/ops-incident-events']) {
      await page.route('**'+endpoint+'**', route => {
        remoteBusinessRequests.push(endpoint);
        return route.fulfill({status:410,contentType:'application/json',body:JSON.stringify({error:'device_local_only'})});
      });
    }
    const magicVerification = page.waitForResponse(response =>
      response.url().includes('/api/auth') &&
      response.request().method() === 'POST' &&
      response.request().postDataJSON().action === 'verify_magic_link_session'
    );
    await page.goto(baseUrl + '/ops-pilot-workspace.html?qa=magic-link-callback#access_token=qa-access-token&refresh_token=qa-refresh-token&token_type=bearer', {waitUntil:'networkidle'});
    const verifiedResponse = await magicVerification;
    assert.equal(verifiedResponse.status(),200,'server must accept the valid magic-link session');
    await page.waitForFunction(() => {
      const button = document.getElementById('logout');
      return button && !button.classList.contains('hidden');
    });
    assert.equal(verifiedMagicLink,true,'email callback must submit tokens for server-side verification');
    assert.equal(await page.locator('#auth').isVisible(),false,'verified session must hide sign-in form');
    assert.equal(await page.locator('#logout').isVisible(),true,'verified session must expose logout');
    assert.equal(await page.locator('#workspace').isVisible(),true,'verified session can open the workspace shell before the local vault is unlocked');
    assert.equal(await page.locator('#workspace-setup').isVisible(),true,'a signed-in account with no local workspace sees local workspace creation');
    assert.equal(await page.locator('#device-vault-panel').isVisible(),true,'the encrypted vault can be unlocked before a local workspace exists');

    // All OpsPilot business records are stored through the encrypted device vault.
    let specialistRuns = [];
    healthResponse = {status:'configured',readyForAccountFeatures:true,readyForAuthenticatedRuns:true,readyForSpecialistRuns:true};
    await page.route('**/api/specialist-run', async route => {
      const requestBody = route.request().postDataJSON();
      assert.equal(Object.hasOwn(requestBody,'tenant_id'),false,'local workspace IDs must not be sent to the inference server');
      const run = {
        id:'00000000-0000-4000-8000-000000000011',
        agent_id:requestBody.agent_id,
        input:requestBody.input,
        output:'QA draft: review the supplied information before taking action.',
        created_at:new Date().toISOString()
      };
      specialistRuns.unshift(run);
      await route.fulfill({
        status:200, contentType:'application/json',
        body:JSON.stringify({run,specialist:{id:requestBody.agent_id,name:requestBody.agent_id},humanReviewRequired:true,externalActionsPerformed:false})
      });
    });
    await page.locator('#device-vault-passphrase').fill('browser-smoke-device-vault-passphrase');
    await page.locator('#device-vault-open').click();
    await page.getByText(/Device vault created on this device/).waitFor();
    await page.locator('#workspace-name').fill('QA Local Factory');
    await page.locator('#workspace-create').click();
    await page.locator('#workspace-select').waitFor();
    await page.waitForFunction(() => {
      const select=document.getElementById('workspace-select');
      return select && select.options.length===1 && select.value;
    });
    assert.equal(await page.locator('#workspace-select option').count(),1,'the new device-local workspace must be selected');
    const localWorkspaceId = await page.locator('#workspace-select').inputValue();
    assert.match(localWorkspaceId,/^[0-9a-f-]{36}$/i,'local workspace identifier must be UUID-shaped');
    await page.locator('#workspace-manager-email').fill('manager@example.test');
    await page.locator('#workspace-assign-manager').click();
    await page.waitForFunction(() => document.getElementById('workspace-manager-email').value === 'manager@example.test');

    await page.locator('#incident-tenant').selectOption(localWorkspaceId);
    await page.locator('#incident-asset').fill('QA-ASSET-01');
    await page.locator('#incident-title').fill('QA cooling alert');
    await page.locator('#incident-summary').fill('A sample operator report for browser verification.');
    await page.locator('#incident-severity').selectOption('P1');
    await page.locator('#incident-consent').check();
    await page.locator('#incident-create').click();
    await page.getByText('QA cooling alert').waitFor();
    await page.getByText('Incident created').waitFor();
    assert.match(await page.locator('#incident-status').innerText(), /1 incident/);

    await page.locator('#approval-agent').selectOption('marketing');
    await page.locator('#approval-action').selectOption('publish_campaign');
    await page.locator('#approval-payload').fill('QA campaign proposal. No campaign will be published.');
    await page.locator('#approval-create').click();
    await page.getByText(/marketing · publish_campaign · pending/).waitFor();
    assert.match(await page.locator('#controls-output').innerText(), /No action executed/,
      'the locally saved approval proposal must be displayed as a non-executing record');
    const ownerApprove = page.locator('#controls-output .incident-actions button').filter({hasText:'Approve'});
    await ownerApprove.click();
    await page.getByText(/Owner: approved · Manager: pending/).waitFor();

    await page.locator('[data-agent="marketing"]').click();
    assert.equal(await page.locator('#agent-title').innerText(), 'Marketing Agent');
    await page.locator('[data-agent="revops"]').click();
    assert.equal(await page.locator('#agent-title').innerText(), 'RevOps AI Studio');
    await page.locator('[data-agent="opspilot"]').click();
    await page.locator('#inference-consent').check();
    assert.equal(await page.locator('#run').isEnabled(), true, 'run requires an unlocked local device vault');
    await page.locator('#task').fill('Summarize this harmless sample inbox item.');
    await page.locator('#context').fill('Automated browser test');
    await page.locator('#run').click();
    await page.locator('#output:not(.hidden)').waitFor();
    assert.match(await page.locator('#output').innerText(), /QA draft/);
    assert.match(await page.locator('#run-status').innerText(), /Analysis prepared/);
    await page.getByText(/Run history encrypted and saved on this device only/).waitFor();
    const localDesktopRuns = await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('opspilot-device-vault-v1', 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const rows = await new Promise((resolve, reject) => {
        const tx = db.transaction('records', 'readonly');
        const request = tx.objectStore('records').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      db.close();
      return rows;
    });
    assert.ok(localDesktopRuns.length >= 8, 'workspace, incident, audit, approval and specialist records must persist locally');
    assert.equal(JSON.stringify(localDesktopRuns).includes('Summarize this harmless sample inbox item.'), false,
      'IndexedDB must contain encrypted run content, not plaintext prompt');
    assert.equal(JSON.stringify(localDesktopRuns).includes('QA cooling alert'), false,
      'IndexedDB must contain encrypted incident content, not plaintext title');
    assert.equal(JSON.stringify(localDesktopRuns).includes('QA campaign proposal'), false,
      'IndexedDB must contain encrypted approval content, not plaintext proposal');
    await page.locator('#device-vault-export').click();
    const downloadedBackup = await page.waitForEvent('download');
    assert.match(downloadedBackup.suggestedFilename(), /opspilot-device-vault-backup\.json$/);
    const downloadedBackupPath = await downloadedBackup.path();
    assert.ok(downloadedBackupPath, 'encrypted device backup must be available for restore testing');

    // Exercise a real IndexedDB restore in Chromium, not only the in-memory
    // vault adapter. Remove this test browser's vault, then import the exported
    // encrypted file with its passphrase and verify the workspace is recovered.
    await page.locator('#device-vault-lock').click();
    await page.getByText(/Device vault locked/).waitFor();
    await page.evaluate(async () => window.OpsPilotDeviceVault.deleteVault());
    await page.reload({waitUntil:'networkidle'});
    await page.waitForFunction(() => {
      const signOut = document.getElementById('logout');
      const auth = document.getElementById('auth');
      return signOut && !signOut.classList.contains('hidden') && auth && auth.classList.contains('hidden');
    });
    await page.locator('#device-vault-passphrase').fill('browser-smoke-device-vault-passphrase');
    await page.locator('#device-vault-file').setInputFiles(downloadedBackupPath);
    await page.getByText(/Encrypted backup restored to this device/).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('#workspace-select option').length === 1);
    const restoredRows = await page.evaluate(async () => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('opspilot-device-vault-v1', 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const rows = await new Promise((resolve, reject) => {
        const tx = db.transaction('records', 'readonly');
        const request = tx.objectStore('records').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      db.close();
      return rows;
    });
    assert.ok(restoredRows.length >= 8, 'browser restore must recover local workspace, incident, approval, audit and run records');
    assert.equal(JSON.stringify(restoredRows).includes('Summarize this harmless sample inbox item.'), false,
      'restored IndexedDB records must remain encrypted at rest');

    // A different verified account unlocks the same vault and completes the second sign-off.
    activeUser = {id:'qa-manager-user',email:'manager@example.test'};
    const managerReload = page.waitForNavigation({waitUntil:'networkidle'});
    await page.locator('#logout').click();
    await managerReload;
    await page.waitForFunction(() => {
      const button = document.getElementById('logout');
      const auth = document.getElementById('auth');
      return button && !button.classList.contains('hidden') && auth && auth.classList.contains('hidden');
    });
    assert.equal(await page.locator('#device-vault-panel').isVisible(),true);
    await page.locator('#device-vault-passphrase').fill('browser-smoke-device-vault-passphrase');
    await page.locator('#device-vault-open').click();
    await page.waitForFunction(() => {
      const status = document.getElementById('device-vault-status')?.textContent || '';
      return /Device vault unlocked|Could not open the device vault|incorrect|blocked|unavailable/i.test(status);
    });
    assert.match(await page.locator('#device-vault-status').innerText(), /Device vault unlocked/,
      'manager account must unlock the existing encrypted device vault; actual status: '+await page.locator('#device-vault-status').innerText());
    await page.locator('#refresh-approvals').click();
    await page.getByText(/marketing · publish_campaign · pending/).waitFor();
    const managerApprove = page.locator('#controls-output .incident-actions button').filter({hasText:'Approve'});
    await managerApprove.click();
    await page.getByText(/marketing · publish_campaign · approved/).waitFor();
    await page.getByText(/Owner: approved · Manager: approved/).waitFor();
    await page.locator('#refresh-audit').click();
    await page.getByText('approval.signoff_recorded').first().waitFor();
    const opsDesktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(opsDesktopOverflow, false, 'Ops Pilot desktop workspace must not overflow');
    await page.setViewportSize({width:390,height:844});
    const opsMobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(opsMobileOverflow, false, 'Ops Pilot incident console must not overflow on mobile');
    assert.equal(await page.locator('#incident-console').isVisible(), true, 'incident console must remain visible on mobile');
    assert.deepEqual(remoteBusinessRequests, [], 'workspace business records must never call remote tenant, approval, audit or incident APIs');
    const opsErrors = [...pageErrors, ...consoleErrors];
    assert.deepEqual(opsErrors, [], 'Ops Pilot workspace must not produce browser or console errors; failed HTTP responses: '+JSON.stringify(failedHttpResponses));

    // OpsPilot public demo: tabs, local-only sample generator, language toggle, and disclosures.
    const demoResponse = await page.goto(baseUrl + '/ops-pilot-demo.html', {waitUntil:'networkidle'});
    assert.equal(demoResponse.status(), 200, 'OpsPilot demo must return HTTP 200');
    assert.match(await page.title(), /OpsPilot.*Demo/);
    assert.match(await page.locator('.notice').first().innerText(), /fictional sample data only/i);
    assert.equal(await page.locator('[data-tab]').count(), 3, 'demo must expose three walkthrough tabs');
    await page.locator('[data-tab="follow"]').click();
    await page.locator('#leadName').fill('QA Customer');
    await page.locator('#draft').click();
    assert.match(await page.locator('#draftOutput').innerText(), /QA Customer/);
    assert.match(await page.locator('#draftStatus').innerText(), /Nothing was sent/);
    await page.locator('[data-tab="insights"]').click();
    assert.equal(await page.locator('#tab-insights').isVisible(), true);
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi', 'demo language must switch to Hindi');
    assert.match(await page.locator('h1').innerText(), /आपके रियल-एस्टेट/);
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'demo language must switch back to English without reload');
    assert.match(await page.locator('h1').innerText(), /A clearer view/);
    const demoDesktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(demoDesktopOverflow, false, 'demo must not overflow on desktop');

    // The retired cloud tenant-admin page must direct users to local-only workspace management.
    const legacyAdminCalls = [];
    await page.route('**/api/tenants**', route => {
      legacyAdminCalls.push('/api/tenants');
      return route.fulfill({status:410,contentType:'application/json',body:JSON.stringify({error:'device_local_storage_required'})});
    });
    await page.route('**/api/tenant-invitations**', route => {
      legacyAdminCalls.push('/api/tenant-invitations');
      return route.fulfill({status:410,contentType:'application/json',body:JSON.stringify({error:'device_local_storage_required'})});
    });
    const adminResponse = await page.goto(baseUrl + '/tenant-admin.html', {waitUntil:'networkidle'});
    assert.equal(adminResponse.status(), 200, 'legacy company access route must return HTTP 200 with the migration notice');
    await page.locator('#local-only-notice').waitFor({state:'visible'});
    assert.match(await page.locator('#local-only-notice').innerText(), /device-local/i);
    assert.equal(await page.locator('#loginPane').isVisible(), false, 'retired cloud tenant login must stay hidden');
    assert.equal(await page.locator('#appPane').isVisible(), false, 'retired cloud membership admin must stay hidden');
    assert.equal(await page.locator('#local-only-notice a[href="/ops-pilot-workspace.html"]').count(), 1,
      'legacy page must link to the current OpsPilot device-local workspace');
    assert.deepEqual(legacyAdminCalls, [], 'retired tenant-admin page must not call cloud tenant/invitation APIs');
    const adminDesktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(adminDesktopOverflow, false, 'device-local migration notice must not overflow desktop');

    await page.setViewportSize({width:375,height:812});
    const adminMobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(adminMobileOverflow, false, 'device-local migration notice must not overflow mobile');
    await page.setViewportSize({width:1365,height:900});

    // Mobile layout: no horizontal overflow, nav opens/closes, preview remains accessible.
    const mobile = await context.newPage();
    await mobile.route('**/_vercel/insights/script.js', route => route.fulfill({status:200,contentType:'application/javascript',body:'/* Vercel Analytics test stub */'}));
    await mobile.setViewportSize({width:375,height:812});
    await mobile.goto(baseUrl, {waitUntil:'networkidle'});
    const overflowHome = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflowHome, false, 'homepage must not overflow at 375px');
    assert.equal(await mobile.locator('a[href=\"builder.html\"]').count(), 3, 'all homepage builder links must lead to the local builder');
    await mobile.locator('#menuToggle').click();
    assert.match(await mobile.locator('#navlinks').getAttribute('class'), /open/);
    await mobile.locator('#navlinks a[href="#solutions"]').click();
    assert.doesNotMatch(await mobile.locator('#navlinks').getAttribute('class'), /open/);

    await mobile.goto(baseUrl + '/ops-pilot-demo.html', {waitUntil:'networkidle'});
    const overflowDemo = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflowDemo, false, 'OpsPilot demo must not overflow at 375px');
    await mobile.locator('[data-tab="follow"]').click();
    await mobile.locator('#leadName').fill('Mobile QA');
    await mobile.locator('#draft').click();
    assert.match(await mobile.locator('#draftOutput').innerText(), /Mobile QA/);
    await mobile.locator('#lang').click();
    assert.equal(await mobile.locator('html').getAttribute('lang'), 'hi');
    await mobile.locator('#lang').click();
    assert.equal(await mobile.locator('html').getAttribute('lang'), 'en');

    await mobile.goto(baseUrl + '/builder.html', {waitUntil:'networkidle'});
    await mobile.locator('#builder-lang').click();
    assert.equal(await mobile.locator('html').getAttribute('lang'), 'hi', 'mobile builder must switch to Hindi');
    assert.match(await mobile.locator('h1').innerText(), /अपने एजेंट/);
    const overflowBuilder = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflowBuilder, false, 'builder must not overflow at 375px');
    assert.equal(await mobile.locator('#builder-form button[type="submit"]').isVisible(), true);
    assert.equal(await mobile.locator('#preview-content').isVisible(), true);

    await mobile.route('**/api/health', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify({status:'setup_required',readyForAuthenticatedRuns:false})
    }));
    await mobile.goto(baseUrl + '/studio.html', {waitUntil:'networkidle'});
    const overflowStudio = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflowStudio, false, 'studio must not overflow at 375px');
    assert.equal(await mobile.locator('#auth-panel').isVisible(), false);
    assert.match(await mobile.locator('#setup-notice').innerText(), /runtime is not configured yet/i);
    await mobile.route('**/api/health', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify({status:'configured',readyForAccountFeatures:true,readyForAuthenticatedRuns:false,readyForSpecialistRuns:false})
    }));
    await mobile.route('**/api/auth', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify({authenticated:true,user:{id:'qa-mobile-user',email:'mobile@example.test'}})
    }));
    const mobileBusinessRequests = [];
    await mobile.route(/\/api\/(tenants|tenant-invitations|approvals|ops-incidents|audit-events|ops-incident-events|specialist-runs)(\?|$)/, route => {
      mobileBusinessRequests.push(new URL(route.request().url()).pathname);
      return route.fulfill({status:410,contentType:'application/json',body:JSON.stringify({error:'device_local_storage_required'})});
    });
    await mobile.route('**/api/specialist-run', route => route.fulfill({
      status:200, contentType:'application/json',
      body:JSON.stringify({run:{agent_id:'marketing',input:'Mobile QA',output:'Mobile QA draft',created_at:new Date().toISOString()},humanReviewRequired:true,externalActionsPerformed:false})
    }));
    await mobile.goto(baseUrl + '/ops-pilot-workspace.html', {waitUntil:'networkidle'});
    await mobile.locator('#workspace').waitFor({state:'visible'});
    const overflowOpsPilot = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflowOpsPilot, false, 'Ops Pilot workspace must not overflow at 375px');
    assert.equal(await mobile.locator('.agent').count(), 3, 'mobile workspace must show all three specialists');
    await mobile.locator('#device-vault-passphrase').fill('browser-smoke-device-vault-passphrase');
    assert.equal(await mobile.evaluate(() => typeof window.OpsPilotDeviceVault), 'object',
      'mobile workspace must load the encrypted device vault module');
    await mobile.locator('#device-vault-open').click();
    await mobile.waitForFunction(() => {
      const status = document.querySelector('#device-vault-status');
      return status && !status.textContent.startsWith('Opening the encrypted device vault');
    }, {timeout:10000});
    const mobileVaultStatus = await mobile.locator('#device-vault-status').innerText();
    assert.match(mobileVaultStatus, /Device vault created on this device|Device vault unlocked/,
      'mobile vault must open successfully; current status: '+mobileVaultStatus);
    await mobile.locator('#workspace-name').fill('Mobile QA Company');
    await mobile.locator('#workspace-create').click();
    await mobile.waitForFunction(() => {
      const select=document.getElementById('workspace-select');
      return select && select.options.length===1 && !!select.value;
    });
    assert.equal(await mobile.locator('#workspace-select option').count(),1,'mobile workspace must be stored in the local vault');
    await mobile.locator('[data-agent="marketing"]').click();
    assert.equal(await mobile.locator('#agent-title').innerText(), 'Marketing Agent');
    await mobile.locator('#inference-consent').check();
    await mobile.locator('#task').fill('Prepare a harmless sample campaign outline.');
    await mobile.locator('#run').click();
    await mobile.locator('#output:not(.hidden)').waitFor();
    assert.match(await mobile.locator('#output').innerText(), /Mobile QA draft/);
    await mobile.getByText(/Run history encrypted and saved on this device only/).waitFor();
    await mobile.locator('#device-vault-export').click();
    const mobileBackup = await mobile.waitForEvent('download');
    assert.match(mobileBackup.suggestedFilename(), /opspilot-device-vault-backup\.json$/);


    assert.deepEqual(mobileBusinessRequests, [], 'mobile workspace must not call legacy cloud business-record APIs');
    assert.deepEqual(externalRequests, [], 'pages must not make unapproved external network requests in this prototype');
    assert.deepEqual(pageErrors, [], 'browser runtime must not throw uncaught errors');
    assert.deepEqual(consoleErrors, [], 'browser console must not report errors');
    console.log('PASS: desktop and mobile landing, builder, workspace setup gate, template runs, exports, security smoke checks, and browser runtime.');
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
