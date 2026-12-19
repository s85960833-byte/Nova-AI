const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");

const html = read("index.html");
const js = read("app.js");
const css = read("styles.css");
const manifest = JSON.parse(read("manifest.webmanifest"));
const sw = read("sw.js");
const icon = read("icon.svg");

assert.match(html, /id="content"/, "main app mount exists");
assert.match(html, /id="modal"/, "modal mount exists");
assert.match(html, /app\.js/, "application script is linked");
assert.match(html, /rfq-agent\.js/, "RFQ agent parser module is linked");
assert.match(html, /styles\.css/, "stylesheet is linked");
assert.match(html, /manifest\.webmanifest/, "PWA manifest is linked");
assert.match(html, /DEMO DATA/, "demo-only label is visible");
assert.doesNotMatch(html, /\\\\n/, "HTML must not contain escaped newline artifacts");

for (const feature of [
  "function saveRfq", "function saveProduct", "function saveQuote",
  "function approveQuote", "function markSent", "function exportCsv",
  "function exportBackup", "function importBackup", "function validateBackup", "function exportQuoteCsv", "localStorage"
]) assert.ok(js.includes(feature), "missing core workflow: " + feature);

assert.match(js, /Awaiting Approval/, "approval state exists");
assert.match(js, /It has not been sent/, "approval does not auto-send");
assert.match(js, /beforeinstallprompt/, "install prompt is handled");
assert.match(js, /Only unapproved draft quotations can be edited/, "approved quotations are immutable");
assert.match(js, /A product with this name or SKU already exists/, "duplicate products are blocked");
assert.ok(js.includes("const csvCell = (v) =>"), "CSV fields use a shared safe encoder");
assert.ok(js.includes("raw.trimStart()"), "CSV formula-like values are neutralised");
assert.ok(js.includes('q.status==="Awaiting Approval"?'), "only unapproved drafts show the edit action");
assert.match(js, /Replace the RFQ Desk data in this browser/, "restore requires explicit confirmation");
assert.match(js, /data-action="export-quotes"/, "quotation CSV export is available");
assert.match(js, /window\.RFQAgent\.extractRfq\(text,db\.products\)/, "RFQ intake agent module is connected");
assert.match(js, /function analyzeRfq\(\)/, "RFQ agent analysis action is present");
assert.match(sw, /rfq-agent\.js/, "offline shell includes the RFQ agent module");
assert.match(sw, /nova-rfq-desk-shell-v4/, "offline cache version was incremented");
assert.match(js, /No exact catalogue item match\. No price has been added\./, "agent does not invent prices");
assert.match(html, /data-action="open-rfq-agent"/, "RFQ Agent entry point is visible");
assert.match(js, /The original pasted text is not saved automatically/, "agent minimises stored RFQ text");
assert.match(html, /id="import-backup-file"/, "backup restore input is present");
assert.match(html, /id="import-backup"/, "backup restore control is present");
assert.match(js, /const p=db\.products\.find\(x=>x\.name\.trim\(\)\.toLowerCase\(\)===String\(value\("product",r\.product\)\)\.trim\(\)\.toLowerCase\(\)\);/, "unknown products do not inherit another product rate");
assert.match(js, /const today = \(\) => \{ const d=new Date\(\);/, "date uses local timezone");
assert.match(js, /serviceWorker\.register/, "service worker is registered");
assert.ok(manifest.name && manifest.short_name, "manifest has app identity");
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length, "manifest declares icons");
assert.ok(icon.includes("<svg"), "app icon is a valid SVG source");
assert.match(sw, /addEventListener\(["']fetch["']/, "service worker handles fetch");
assert.match(css, /@media\(max-width:700px\)/, "mobile layout breakpoint exists");

console.log("RFQ Desk smoke tests passed.");
