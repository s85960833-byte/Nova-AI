# OpsPilot Official — Customer Proposal & INR Pricing Worksheet

Use this template for a separately commissioned, customer-specific AI agent. Replace bracketed fields before sending. This is not a legal contract, final quotation, tax invoice, or a promise that an untested integration is available.

## 1. Proposal details

- Proposal reference: [OPS-PROP-YYYY-NNN]
- Prepared on / valid until: [date] / [date]
- Prepared for: [customer legal/business name]
- Customer contact and role: [name / role]
- Prepared by: OpsPilot Official
- Proposed agent: [Operations / Marketing / Revenue Operations / custom]
- Proposal version: [version]

## 2. Executive summary

[Describe the business problem, proposed agent workflow, and measurable intended outcome. Do not claim an autonomous action or integration that is not included and tested.]

## 3. Current workflow and problem

- Current process: [how the task is done today]
- Main friction or delay: [observable problem]
- Frequency and approximate volume: [customer-provided estimate]
- Users and decision owners: [roles]
- Desired outcome: [measurable result]
- Baseline / measurement method: [how the result will be evaluated]

## 4. Proposed scope

### Included workflows

1. [Workflow 1 — trigger, inputs, processing, output, human review]
2. [Workflow 2]
3. [Workflow 3]

### Excluded from this proposal

- [Explicitly excluded task or integration]
- Any unapproved sending, publishing, purchasing, deletion, or other external action.
- Any integration not scoped, authorized, implemented, and tested.
- Unsupported accuracy, uptime, savings, or business-result guarantees.

## 5. Deliverables

- Customer-specific source code and version / commit reference.
- Setup guide and deployment instructions.
- .env.example with placeholders only.
- Agreed automated tests and acceptance evidence.
- Integration/configuration guide for approved connectors.
- Dependency and licence inventory / SBOM where applicable.
- Operator guide, known limitations, and support boundary.
- Customer-owned deployment or handover session, as scoped.

Excluded items: [details].

## 6. Data, access, and integration plan

| Source / system | Data required | Customer owner | Permission / scope | Environment | Estimated usage cost |
|---|---|---|---|---|---|
| [system] | [minimum fields] | [role] | [approved scope] | [test/production] | [INR / month] |

- Customer authorizes each specific source and integration in writing.
- Customer supplies credentials through an approved secret manager or deployment environment, not in source code or chat.
- Synthetic data is used during initial development unless another approach is explicitly authorized.
- Data retention, deletion, and logging rules: [agreed policy].

## 7. Human review and safety controls

- Actions the agent may prepare: [list]
- Actions requiring human approval: [list]
- Actions prohibited by this scope: [list]
- Approval owner(s): [roles]
- Audit and error-handling approach: [details]

No external action should be enabled until the exact action, permission scope, test cases, and approval owner are agreed.

## 8. Acceptance criteria

| Acceptance case | Expected result | Evidence | Owner | Status |
|---|---|---|---|---|
| Normal workflow | [specific expected output] | [test reference] | [role] | [pending] |
| Invalid / missing input | Safe validation failure | [test reference] | [role] | [pending] |
| Provider unavailable | No false success; recoverable error | [test reference] | [role] | [pending] |
| Unauthorized access | Request rejected | [test reference] | [role] | [pending] |
| Human approval | Action waits for named approver | [test reference] | [role] | [pending] |
| Customer UAT | Customer confirms criteria | [sign-off] | [role] | [pending] |

Mock-provider tests must be labelled as mocks. A test is not a live integration test unless run with customer-authorized credentials in the agreed environment.

## 9. Commercial worksheet (INR)

Enter amounts only after confirming the scope. Keep one-time development charges separate from recurring provider and hosting costs.

| One-time item | Amount (INR) |
|---|---:|
| Discovery and solution design | [₹] |
| Agent implementation | [₹] |
| Approved integrations | [₹] |
| Testing and security hardening | [₹] |
| Deployment and handover | [₹] |
| Training / knowledge transfer | [₹] |
| Other agreed item | [₹] |
| Subtotal before applicable taxes | [₹] |
| Applicable taxes | [₹ / as applicable] |
| Total one-time project amount | [₹] |

### Recurring costs — separate from project fees

| Cost item | Account owner / payer | Estimated amount (INR / month) | Billing basis |
|---|---|---:|---|
| Model / API usage | [customer/provider] | [₹] | [usage-based/fixed] |
| Hosting / runtime | [customer/provider] | [₹] | [plan/usage] |
| Email / CRM / other connectors | [customer/provider] | [₹] | [plan/usage] |
| Monitoring / storage / backup | [customer/provider] | [₹] | [plan/usage] |
| Maintenance / support (if selected) | [OpsPilot/customer] | [₹] | [monthly/annual] |

Provider prices and consumption vary. Treat these as estimates until verified with the named provider and the customer's expected usage.

## 10. Payment and change control

- Advance / booking amount: [amount or % and due date]
- Milestone 1: [deliverable, amount or %, due date]
- Milestone 2: [deliverable, amount or %, due date]
- Final handover milestone: [deliverable, amount or %, due date]
- Payment method and invoice details: [approved details]
- Scope changes: [written change request and price/timeline approval process]
- Cancellation / refund terms: [insert only after legal review]

Do not begin chargeable work until the customer has approved the final scope and the agreed payment trigger is met.

## 11. Schedule and responsibilities

- Target start: [date / after prerequisites]
- Discovery: [duration]
- Build: [duration]
- Customer review / UAT: [duration]
- Handover: [date / acceptance condition]

Customer responsibilities:
- Nominate a business owner and technical contact.
- Supply test cases, sample data, and written integration permissions.
- Own and fund third-party provider accounts unless explicitly agreed otherwise.
- Review outputs and provide acceptance feedback within [agreed period].

## 12. Support and maintenance

- Included defect-support period: [period and scope]
- Support channel: [approved business contact]
- Support hours / response target: [agreed target]
- Ongoing maintenance plan: [included/excluded and fee]
- Out-of-scope changes: [change request process]

Do not promise 24/7 support, an SLA, or a response time unless it is specifically priced, staffed, and contractually approved.

## 13. Assumptions, risks, and limitations

[List dependencies on customer systems, data quality, provider availability, model limitations, expected usage, security assumptions, and unresolved risks. State which deliverables depend on customer access or approval.]

## 14. Approval to proceed

This proposal is accepted for detailed contracting and project kickoff only after the parties complete and sign the appropriate customer agreement.

- Customer approver: [name / role]
- Signature / approval record: [reference]
- Date: [date]
- OpsPilot representative: [name / role]
- Signature / approval record: [reference]
- Date: [date]

## Pre-send review

- [ ] All placeholders completed or removed.
- [ ] Scope and exclusions are explicit.
- [ ] Integrations and permissions are customer-approved.
- [ ] Acceptance criteria are measurable.
- [ ] One-time and recurring costs are separated.
- [ ] Taxes, payment, cancellation, and IP terms have been reviewed.
- [ ] No unsupported capability, savings, accuracy, uptime, or delivery guarantee is stated.
- [ ] Qualified legal review completed where required.
