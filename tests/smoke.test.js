const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = path.resolve(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

const html = read("index.html");
const js = read("app.js");
const css = read("styles.css");
const manifest = JSON.parse(read("manifest.webmanifest"));
const sw = read("sw.js");

assert.match(html, /id="content"/, "main app mount exists");
assert.match(html, /id="modal"/, "modal mount exists");
assert.match(html, /app\.js/, "application script is linked");
assert.match(html, /styles\.css/, "stylesheet is linked");
assert.match(html, /manifest\.webmanifest/, "PWA manifest is linked");

for (const feature of [
  "function saveRfq",
  "function saveProduct",
  "function saveQuote",
  "function approveQuote",
  "function markSent",
  "function exportCsv",
  "function exportBackup",
  "localStorage"
]) {
  assert.ok(js.includes(feature), "missing core workflow: " + feature);
}

assert.match(js, /Awaiting Approval/, "quotation approval state exists");
assert.match(js, /has not been sent|It has not been sent/, "approval does not auto-send");
assert.match(js, /Browser-local demo|DEMO DATA/, "demo-only boundary is visible");
assert.ok(manifest.name && manifest.short_name, "PWA manifest has app identity");
assert.ok(Array.isArray(manifest.icons), "PWA manifest has an icons array");
assert.match(sw, /addEventListener\(["']fetch["']/, "service worker handles fetch");
assert.match(css, /@media\(max-width:700px\)/, "mobile layout breakpoint exists");

console.log("RFQ Desk smoke tests passed.");
