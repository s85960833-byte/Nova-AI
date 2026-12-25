'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = {'/':'text/html; charset=utf-8','/index.html':'text/html; charset=utf-8','/builder.html':'text/html; charset=utf-8','/studio.html':'text/html; charset=utf-8','/privacy.html':'text/html; charset=utf-8','/terms.html':'text/html; charset=utf-8','/404.html':'text/html; charset=utf-8','/favicon.svg':'image/svg+xml','/ops-pilot-demo.html':'text/html; charset=utf-8'};

async function main() {
  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
    if (!Object.hasOwn(mime, pathname) || !['index.html','builder.html','studio.html','privacy.html','terms.html','404.html','favicon.svg','ops-pilot-demo.html'].includes(relative)) {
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
    const pageErrors = [];
    const consoleErrors = [];
    const externalRequests = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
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
    assert.match(await page.locator('h1').innerText(), /Your Autonomous\\s*Operations Agent/);
    assert.equal(await page.locator('.op-hero-copy a[href="ops-pilot-demo.html"]').count(), 1, 'primary hero CTA must open the OpsPilot demo');
    assert.match(await page.locator('.op-hero-copy a[href="ops-pilot-demo.html"]').innerText(), /Try Live Demo/);
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi', 'language toggle must switch to Hindi');
    assert.match(await page.locator('h1').innerText(), /Your Autonomous\\s*Operations Agent/, 'OpsPilot hero title remains branded when language toggle changes');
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


    // OpsPilot demo: customer walkthrough is bilingual and local-only.
    const demoResponse = await page.goto(baseUrl + '/ops-pilot-demo.html', {waitUntil:'networkidle'});
    assert.equal(demoResponse.status(), 200, 'OpsPilot demo must return HTTP 200');
    assert.match(await page.title(), /OpsPilot.*Demo/);
    assert.match(await page.locator('.notice').innerText(), /Demo only, no live sending/i);
    assert.match(await page.locator('.notice').innerText(), /not connected to Gmail, Outlook/i);
    assert.equal(await page.locator('[data-tab]').count(), 3, 'demo must expose three walkthrough tabs');
    await page.locator('[data-tab="follow"]').click();
    await page.locator('#leadName').fill('QA Customer');
    await page.locator('#draft').click();
    assert.match(await page.locator('#draftOutput').innerText(), /QA Customer/);
    assert.match(await page.locator('#draftStatus').innerText(), /Nothing was sent/);
    await page.locator('[data-tab="insights"]').click();
    assert.equal(await page.locator('#tab-insights').isVisible(), true);
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi', 'demo must switch to Hindi');
    assert.match(await page.locator('h1').innerText(), /आपके रियल-एस्टेट/);
    assert.match(await page.locator('[data-tab="follow"]').innerText(), /फॉलो-अप सहायक/);
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'demo must switch back to English without reload');
    assert.match(await page.locator('h1').innerText(), /A clearer view/);
    assert.equal(await page.locator('#contact').getAttribute('href'), '/builder.html');
    const demoDesktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(demoDesktopOverflow, false, 'OpsPilot demo must not overflow on desktop');

    // Studio: the workspace must fail closed while backend configuration is absent.
    await page.route('**/api/health', route => route.fulfill({
      status:200, contentType:'application/json', body:JSON.stringify({status:'setup_required',readyForAuthenticatedRuns:false})
    }));
    const studioResponse = await page.goto(baseUrl + '/studio.html', {waitUntil:'networkidle'});
    assert.equal(studioResponse.status(), 200, 'studio workspace must return HTTP 200');
    assert.match(await page.title(), /OpsPilot Studio/);
    assert.match(await page.locator('#setup-notice').innerText(), /runtime is not configured yet/i);
    assert.equal(await page.locator('#auth-panel').isVisible(), false, 'auth must stay disabled before backend setup');
    assert.equal(await page.locator('#workspace').isVisible(), false, 'agent execution must stay disabled before backend setup');

    // Public policy pages: reachable, responsive, bilingual, and internally consistent.
    await page.goto(baseUrl + '/privacy.html', {waitUntil:'networkidle'});
    assert.match(await page.title(), /Privacy Notice/);
    assert.match(await page.locator('#summary').innerText(), /does not upload your draft/i);
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi');
    assert.match(await page.locator('#title').innerText(), /प्राइवेसी/);
    assert.equal(await page.locator('a[href="/"]').count(), 2, 'privacy page brand and Home links must return to the homepage');

    await page.goto(baseUrl + '/terms.html', {waitUntil:'networkidle'});
    assert.match(await page.title(), /Terms of Use/);
    assert.match(await page.locator('#summary').innerText(), /does not execute workflows/i);
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi');
    assert.match(await page.locator('#title').innerText(), /उपयोग की शर्तें/);

    await page.goto(baseUrl + '/404.html', {waitUntil:'networkidle'});
    assert.match(await page.locator('h1').innerText(), /404/);
    assert.equal(await page.locator('a[href="/"]').count(), 1);

    // Mobile layout: no horizontal overflow, nav opens/closes, preview remains accessible.
    const mobile = await context.newPage();
    await mobile.setViewportSize({width:375,height:812});
    await mobile.goto(baseUrl, {waitUntil:'networkidle'});
    const overflowHome = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflowHome, false, 'homepage must not overflow at 375px');
    assert.equal(await mobile.locator('a[href=\"builder.html\"]').count(), 4, 'all homepage builder links must lead to the local builder');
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

    assert.deepEqual(externalRequests, [], 'pages must not make unapproved external network requests in this prototype');
    assert.deepEqual(pageErrors, [], 'browser runtime must not throw uncaught errors');
    assert.deepEqual(consoleErrors, [], 'browser console must not report errors');
    console.log('PASS: desktop/mobile homepage, builder templates and exports, bilingual policy pages, branded 404, workspace setup gate, security smoke checks, and browser runtime.');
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
