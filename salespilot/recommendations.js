/* Transparent, local next-step guidance. No external model and no customer contact. */
(function attach(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.SalesPilotRecommendations = api;
})(typeof globalThis !== "undefined" ? globalThis : null, function buildRecommendations() {
  "use strict";

  function recommendLeadAction(lead, followups, now) {
    const item = lead && typeof lead === "object" ? lead : {};
    const tasks = Array.isArray(followups) ? followups : [];
    const currentTime = Number.isFinite(now) ? now : Date.now();
    const stage = typeof item.stage === "string" ? item.stage : "new";

    if (stage === "won") {
      return {
        title: "Prepare the handover checklist",
        reason: "This lead is marked won. Confirm that the team has recorded the agreed handover requirements."
      };
    }
    if (stage === "lost") {
      return {
        title: "Record the closure reason",
        reason: "This lead is marked lost. Keep the recorded reason factual and close any remaining open follow-ups."
      };
    }

    const openTasks = tasks.filter(task => task && task.status === "open" && typeof task.due_at === "string");
    const overdue = openTasks
      .filter(task => Number.isFinite(Date.parse(task.due_at)) && Date.parse(task.due_at) < currentTime)
      .sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at))[0];

    if (overdue) {
      return {
        title: "Review the overdue follow-up",
        reason: "An open follow-up is past its due time. Complete it or update the next agreed date."
      };
    }
    if (openTasks.length) {
      return {
        title: "Complete the scheduled follow-up",
        reason: "An open follow-up is already scheduled. Keep the team's next agreed step up to date."
      };
    }

    if (!item.email && !item.phone) {
      return {
        title: "Record a verified contact method",
        reason: "No email address or phone number is recorded. Confirm the correct contact details before planning outreach."
      };
    }
    if (!item.property_type) {
      return {
        title: "Confirm the property requirement",
        reason: "The buyer's property type or configuration is missing. Record it before suggesting options."
      };
    }
    if (item.budget_min == null && item.budget_max == null) {
      return {
        title: "Confirm the budget range",
        reason: "No budget range is recorded. Ask the sales team to verify the buyer's stated range."
      };
    }
    if (item.timeline_days == null) {
      return {
        title: "Confirm the buying timeline",
        reason: "No buying timeline is recorded. Confirm when the buyer expects to make a decision."
      };
    }

    const actions = {
      new: {
        title: "Review the enquiry and plan first contact",
        reason: "This lead is new. Check the recorded details and agree an appropriate first-contact plan."
      },
      contacted: {
        title: "Qualify the buyer's requirements",
        reason: "Confirm the key preferences, decision timeline and any remaining questions in the team's notes."
      },
      qualified: {
        title: "Suggest suitable properties and discuss a site visit",
        reason: "The enquiry is qualified. Compare the recorded requirement with available options before proposing a visit."
      },
      visit_planned: {
        title: "Confirm the site-visit details",
        reason: "A visit is planned. Verify the agreed date, location and team owner, then record the outcome."
      },
      negotiation: {
        title: "Prepare a human-reviewed offer",
        reason: "The lead is in negotiation. Check approved pricing, terms and open questions before sharing any offer."
      }
    };

    return actions[stage] || {
      title: "Review the lead and choose the next step",
      reason: "Check the latest notes and pipeline stage before scheduling a follow-up."
    };
  }

  return { recommendLeadAction };
});
