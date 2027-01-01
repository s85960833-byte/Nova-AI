# OpsPilot Official — Customer Requirements Intake

**Status:** Template. Complete jointly before quotation or implementation. Never put secrets in this worksheet.

## 1. Customer and owners
- Customer legal/business name: [TBD]
- Business sponsor and process owner: [TBD]
- IT/security approver: [TBD]
- Data owner / privacy contact: [TBD]
- Final UAT approver: [TBD]
- Support / incident contact: [TBD]

## 2. Proposed specialist
- Operations / OpsPilot
- Marketing Agent
- RevOps AI Studio
- Other custom workflow: [TBD]

Selection is a proposal only; it does not prove the agent or integration already exists.

## 3. Business task
| Question | Customer answer |
|---|---|
| Current task and who performs it | [TBD] |
| Trigger and frequency | [TBD] |
| Approximate monthly volume | [TBD] |
| Pain point / measurable baseline | [TBD] |
| Desired output | [TBD] |
| Who reviews and approves output | [TBD] |
| What the agent must never do | [TBD] |

## 4. Data and systems
| Source/system | Minimum fields | Data owner | Sensitivity | Read/write | Test/prod |
|---|---|---|---|---|---|
| [TBD] | [TBD] | [TBD] | [TBD] | Read-only default | [TBD] |

Use synthetic data during initial development. Do not paste passwords, API keys, OAuth tokens, customer records or personal information here.

## 5. Roles and approvals
- Roles allowed to create drafts: [TBD]
- Named output reviewer: [TBD]
- External-action approver(s): [TBD]
- Dual approval required: [yes/no]
- Access revocation owner: [TBD]

## 6. Failure cases
Specify safe behavior for missing, stale, conflicting or malformed inputs; unauthorized users; provider outage/quota; uncertain output; and sensitive or safety-related decisions.

Default: fail closed, state uncertainty, preserve evidence, do not invent facts, do not claim an action happened, and escalate to the named human.

## 7. Deployment, data and cost
- Customer-owned hosting/account: [TBD]
- Approved model/provider and region: [TBD]
- Data retention/deletion: [TBD]
- Backup/recovery owner: [TBD]
- Monthly usage estimate and hard ceiling: [TBD]
- Support window and severity definitions: [TBD]

## 8. Acceptance criteria
| ID | Scenario | Expected result | Evidence | Approver | Status |
|---|---|---|---|---|---|
| UAT-01 | Normal workflow | [TBD] | [TBD] | [TBD] | Pending |
| UAT-02 | Missing input | Safe validation failure | [TBD] | [TBD] | Pending |
| UAT-03 | Stale/conflicting data | Uncertainty stated | [TBD] | [TBD] | Pending |
| UAT-04 | Unauthorized user | Denied before model call | [TBD] | [TBD] | Pending |
| UAT-05 | Provider outage | No false success | [TBD] | [TBD] | Pending |
| UAT-06 | Approval required | No action before approval | [TBD] | [TBD] | Pending |
| UAT-07 | Tenant boundary | Cross-tenant access denied | [TBD] | [TBD] | Pending |
| UAT-08 | Customer UAT | Signed acceptance | [TBD] | [TBD] | Pending |

Mock tests are not live integration tests.

## 9. Scope approval
Included workflows: [TBD]  
Excluded workflows: [TBD]  
Approved integrations/scopes: [TBD]  
Acceptance owner and deployment owner: [TBD]  
Proposal reference and approval date: [TBD]

An incomplete worksheet does not authorize implementation or external integration.
