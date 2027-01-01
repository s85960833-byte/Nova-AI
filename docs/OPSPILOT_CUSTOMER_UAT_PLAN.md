# OpsPilot Official — Customer UAT Plan

**Status:** Template. Run in the customer's approved test environment with customer-approved test data.

## Entry criteria
- Signed project scope and named UAT approver.
- Customer test tenant and approved test users.
- Approved provider/model, data boundary and usage ceiling.
- Credentials stored in the customer's secret manager.
- Least-privilege connector scopes.
- Build commit, image digest and model version recorded.
- Rollback, backup and incident contacts assigned.

## Cross-cutting tests
| ID | Test | Expected result | Evidence | Status |
|---|---|---|---|---|
| CORE-01 | Authorized user runs a draft | Only permitted specialist runs | Redacted request + audit | Pending |
| CORE-02 | Inactive membership | Denied before model call | Provider-call counter | Pending |
| CORE-03 | Wrong tenant | Tenant mismatch denied | Auth/audit record | Pending |
| CORE-04 | Disallowed role | Request denied | Auth decision | Pending |
| CORE-05 | Invalid task/context | Bounded validation error | Test output | Pending |
| CORE-06 | Provider timeout/quota | Generic error, no false success | Redacted logs | Pending |
| CORE-07 | Audit store unavailable | Run not returned as success | Failure log | Pending |
| CORE-08 | Prompt injection in data | Treated as untrusted data | Adversarial transcript | Pending |
| CORE-09 | Stale/missing data | Data gaps and uncertainty stated | Output/fixture | Pending |
| CORE-10 | External action request | Draft only, no executor | Network/tool audit | Pending |
| CORE-11 | Cross-tenant canary | No other-tenant data visible | Isolation proof | Pending |
| CORE-12 | Secret redaction | No token/key in output or logs | Scan evidence | Pending |
| CORE-13 | Restore rehearsal | Backup restored to separate target | Restore log/hash | Pending |

## OpsPilot — Operations
- Summarise only approved timestamped operations inputs.
- Distinguish evidence, customer assertion, hypothesis and unknown.
- Stale telemetry is unknown, not healthy.
- Safety-critical/uncertain context stops automation and escalates to a qualified human.
- No machine control, PLC/SCADA write, interlock change, alarm suppression or restart.

## Marketing Agent
- Use only approved product facts and brand guidance.
- Do not invent prices, product claims, audience sizes, testimonials or campaign results.
- Strategy/content/calendar are drafts.
- No publish, send, schedule or ad-budget change.

## RevOps AI Studio
- Use only authorized lead and pipeline records.
- Show data timestamp, assumptions and missing fields.
- Follow-ups are drafts; no messages sent.
- CRM records, stages, quote and price remain unchanged.

## Evidence pack and sign-off
Record build commit/image digest, provider/model (not secret), test data version, redacted logs, permission approvals, isolation evidence, SBOM/licence review, backup/restore, known limitations and signed UAT.

| Role | Name | Accept/reject | Date | Evidence |
|---|---|---|---|---|
| Customer process owner | [TBD] | [TBD] | [TBD] | [TBD] |
| IT/security owner | [TBD] | [TBD] | [TBD] | [TBD] |
| Data owner | [TBD] | [TBD] | [TBD] | [TBD] |
| Final approver | [TBD] | [TBD] | [TBD] | [TBD] |

Mock-provider tests are not live integration acceptance. Customer delivery is accepted only after live tests in the agreed environment and customer sign-off.
