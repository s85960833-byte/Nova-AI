const test = require("node:test");
const assert = require("node:assert/strict");
const { recommendLeadAction } = require("../recommendations");

const NOW = Date.parse("2026-12-22T12:00:00.000Z");
const completeLead = {
  stage: "qualified",
  email: "buyer@example.com",
  property_type: "2 BHK",
  budget_min: 5000000,
  budget_max: 7000000,
  timeline_days: 45
};

test("overdue follow-ups take priority over generic stage guidance", () => {
  const result = recommendLeadAction(completeLead, [
    { status: "open", due_at: "2026-12-21T10:00:00.000Z", title: "Confirm visit" }
  ], NOW);
  assert.equal(result.title, "Review the overdue follow-up");
});

test("an upcoming open follow-up is not duplicated", () => {
  const result = recommendLeadAction(completeLead, [
    { status: "open", due_at: "2026-12-23T10:00:00.000Z", title: "Confirm visit" }
  ], NOW);
  assert.equal(result.title, "Complete the scheduled follow-up");
});

test("closed follow-ups do not block lead guidance", () => {
  const result = recommendLeadAction(completeLead, [
    { status: "completed", due_at: "2026-12-21T10:00:00.000Z", title: "Old task" }
  ], NOW);
  assert.equal(result.title, "Suggest suitable properties and discuss a site visit");
});

test("missing contact details are highlighted before outreach", () => {
  const result = recommendLeadAction({ ...completeLead, email: "", phone: null }, [], NOW);
  assert.equal(result.title, "Record a verified contact method");
});

test("missing requirement, budget and timeline are surfaced explicitly", () => {
  assert.equal(
    recommendLeadAction({ ...completeLead, property_type: null }, [], NOW).title,
    "Confirm the property requirement"
  );
  assert.equal(
    recommendLeadAction({ ...completeLead, budget_min: null, budget_max: null }, [], NOW).title,
    "Confirm the budget range"
  );
  assert.equal(
    recommendLeadAction({ ...completeLead, timeline_days: null }, [], NOW).title,
    "Confirm the buying timeline"
  );
});

test("pipeline stages get distinct, non-automated next steps", () => {
  assert.equal(recommendLeadAction({ ...completeLead, stage: "new" }, [], NOW).title,
    "Review the enquiry and plan first contact");
  assert.equal(recommendLeadAction({ ...completeLead, stage: "contacted" }, [], NOW).title,
    "Qualify the buyer's requirements");
  assert.equal(recommendLeadAction({ ...completeLead, stage: "negotiation" }, [], NOW).title,
    "Prepare a human-reviewed offer");
});

test("won and lost leads receive closure guidance rather than outreach", () => {
  assert.equal(recommendLeadAction({ ...completeLead, stage: "won" }, [], NOW).title,
    "Prepare the handover checklist");
  assert.equal(recommendLeadAction({ ...completeLead, stage: "lost" }, [], NOW).title,
    "Record the closure reason");
});

test("malformed or absent data returns a safe fallback", () => {
  const result = recommendLeadAction(null, null, NOW);
  assert.equal(typeof result.title, "string");
  assert.equal(typeof result.reason, "string");
});
