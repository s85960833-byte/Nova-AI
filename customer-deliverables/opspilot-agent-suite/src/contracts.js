'use strict';

const contracts = Object.freeze({
  opspilot: Object.freeze({
    id: 'opspilot',
    name: 'OpsPilot — Operations Agent',
    version: 1,
    description: 'Read-only operations analysis, incident triage, evidence summaries and human escalation drafts.',
    capabilities: ['operations_status_summaries','incident_triage','evidence_timeline_summaries','read_only_diagnostic_plans','technician_escalation_drafts','operations_reporting'],
    requiresApprovalFor: ['restart_service','change_configuration','modify_customer_data','send_notification','write_plc_or_scada','disable_alarm_or_interlock'],
    externalActionsEnabled: false,
    machineControlEnabled: false,
    humanReviewRequired: true
  }),
  marketing: Object.freeze({
    id: 'marketing',
    name: 'Marketing Agent',
    version: 1,
    description: 'Campaign planning, audience hypotheses, content drafts and aggregate performance interpretation.',
    capabilities: ['campaign_strategy_drafts','audience_hypotheses','content_calendars','creative_variants','aggregate_performance_summaries'],
    requiresApprovalFor: ['publish_campaign','send_marketing_message','change_ad_budget','modify_live_campaign'],
    externalActionsEnabled: false,
    humanReviewRequired: true
  }),
  revops: Object.freeze({
    id: 'revops',
    name: 'RevOps AI Studio',
    version: 1,
    description: 'Lead and pipeline analysis, follow-up drafts and revenue reporting support.',
    capabilities: ['lead_qualification_support','pipeline_health_analysis','follow_up_drafts','forecast_explanations','sales_process_reviews'],
    requiresApprovalFor: ['send_sales_message','update_crm_record','change_deal_stage','change_quote_or_price'],
    externalActionsEnabled: false,
    humanReviewRequired: true
  })
});

module.exports = { contracts };
