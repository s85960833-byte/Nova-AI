const test = require("node:test");
const assert = require("node:assert/strict");
const { scoreLead, validUuid, cleanText, STAGES, SOURCES } = require("../api/_lib");

test("priority score stays within bounds and explains each signal", () => {
  const result = scoreLead({
    timeline_days: 14, budget_min: 5000000, budget_max: 7000000,
    email: "lead@example.com", property_type: "3 BHK",
    project_name: "Lakeview", source: "website"
  });
  assert.equal(result.priority_score, 90);
  assert.ok(result.priority_score >= 0 && result.priority_score <= 100);
  assert.ok(result.score_reasons.length >= 5);
  assert.ok(result.score_reasons.every(item => typeof item.description === "string"));
});

test("score does not treat missing optional details as supplied", () => {
  const result = scoreLead({ project_name: "Demo", source: "manual" });
  assert.equal(result.priority_score, 30);
  assert.equal(result.score_reasons.length, 1);
});

test("a null buying timeline does not create an immediate-intent signal", () => {
  const result = scoreLead({ project_name: "Demo", source: "manual", timeline_days: null });
  assert.equal(result.priority_score, 30);
  assert.equal(result.score_reasons.some(reason => reason.signal === "timeline"), false);
});

test("UUID validation rejects malformed identifiers", () => {
  assert.equal(validUuid("b41e1e2d-7f5c-4d47-8d12-987c6f0a1234"), true);
  assert.equal(validUuid("not-a-uuid"), false);
  assert.equal(validUuid(""), false);
});

test("text validation trims, bounds, and enforces required values", () => {
  assert.equal(cleanText("  Aarav  ", 30, true), "Aarav");
  assert.equal(cleanText(" ", 30, true), null);
  assert.equal(cleanText("x".repeat(31), 30), null);
});

test("pipeline values are restricted to declared states", () => {
  assert.equal(STAGES.has("qualified"), true);
  assert.equal(STAGES.has("unknown"), false);
  assert.equal(SOURCES.has("instagram"), true);
  assert.equal(SOURCES.has("made_up"), false);
});
