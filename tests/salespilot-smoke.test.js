const fs = require("node:fs");
const assert = require("node:assert/strict");

const html = fs.readFileSync("salespilot/index.html", "utf8");
const readme = fs.readFileSync("salespilot/README.md", "utf8");

for (const required of [
  "Lead pipeline",
  "Lead workspace",
  "Search leads",
  "Filter by stage",
  "Follow-up date",
  "Why this priority?",
  "PROTOTYPE · SAMPLE DATA ONLY"
]) {
  assert.ok(html.includes(required), `Missing SalesPilot UI element: ${required}`);
}

assert.match(html, /const leads\s*=\s*\[/, "Expected illustrative sample leads");
assert.match(html, /addEventListener\("click"/, "Lead selection should be interactive");
assert.match(html, /x\.stage\s*=\s*\$\("stage"\)\.value/, "Stage changes should be saveable");
assert.match(html, /x\.review\s*=\s*!x\.review/, "Review flag should be toggleable");
assert.match(readme, /browser-only prototype/i);
assert.match(readme, /No email, WhatsApp, calls/i);
assert.match(readme, /Do not describe this prototype as production-ready/i);

console.log("SalesPilot prototype smoke checks passed.");
