'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const previewHost = 'nova-agent-studio-git-feature-opspilot-ge-1c60c5-shreyansh-a9b6.vercel.app';
const publicPages = ['index.html', 'builder.html', 'ops-pilot-demo.html'];

for (const page of publicPages) {
  const source = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
  const gateStart = "if (window.location.hostname === '" + previewHost + "') {";
  const gateIndex = source.indexOf(gateStart);
  assert.notEqual(gateIndex, -1, page + ': analytics must be gated to the canonical Preview hostname');
  const gateEnd = source.indexOf('\n  }', gateIndex);
  assert.notEqual(gateEnd, -1, page + ': Preview gate must close');
  const gatedBlock = source.slice(gateIndex, gateEnd);
  assert.match(gatedBlock, /window\\.va\\s*=/, page + ': analytics queue must be inside the Preview gate');
  assert.ok(gatedBlock.includes("/_vercel/insights/script.js"), page + ': analytics loader must be inside the Preview gate');
  assert.equal((source.match(/_vercel\\/insights\\/script\\.js/g) || []).length, 1, page + ': exactly one analytics loader is expected');
}

process.stdout.write('PASS public Web Analytics loads only on the canonical feature Preview host.\\n');