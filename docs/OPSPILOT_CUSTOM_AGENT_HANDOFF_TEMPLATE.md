# OpsPilot Official — Customer Agent Handover Template

Use this checklist for each separately commissioned customer agent. Complete the customer-specific copy before delivery. This is an engineering handover checklist, not a legal contract or proof of production readiness.

## 1. Customer requirement record

- Customer / project: [customer-approved name]
- Agent name and version: [name / version]
- Business owner: [role / contact]
- Intended users: [roles]
- Problem to solve: [specific task]
- In-scope workflows: [numbered workflows]
- Explicitly out of scope: [excluded tasks]
- Expected inputs: [approved data sources and formats]
- Expected outputs: [format, length, recipients]
- Human review / approval points: [where and who]
- Success criteria: [observable acceptance conditions]

## 2. Data and integration boundaries

For each input or integration, record:
- Data owner and customer authorization.
- Data classification and whether personal/confidential information is included.
- Minimum fields required.
- Provider / connector and account owner.
- Where data is sent, retained, and logged.
- Retention and deletion process.
- Rate limits, costs, and provider terms.
- What happens when the source or provider is unavailable.

Do not add an integration, scrape a mailbox, or transmit customer data until the customer has explicitly authorized the specific scope.

## 3. Security and permissions

- [ ] No customer API keys, passwords, tokens, mailbox content, or private records are committed to Git.
- [ ] Real credentials are entered by the customer in a secure secret manager or deployment environment.
- [ ] .env.example contains placeholders only.
- [ ] Least-privilege access is used for every connector.
- [ ] Customer data is separated from other customers' projects.
- [ ] Sensitive actions are disabled by default.
- [ ] Approval requirements are implemented and tested.
- [ ] Logs exclude secrets and unnecessary personal data.
- [ ] Failure behavior is fail-closed.
- [ ] Dependency and licence inventory is attached.

## 4. Acceptance tests

List each agreed test and record its outcome.

| Test | Expected result | Evidence / run reference | Status |
|---|---|---|---|
| Normal input | [expected] | [test / screenshot] | [pass/fail] |
| Missing or malformed input | Safe validation error | [test / log] | [pass/fail] |
| Provider unavailable | No false success; safe error | [test / log] | [pass/fail] |
| Large input/output | Bounded and handled safely | [test / log] | [pass/fail] |
| Unauthorized user | Request rejected | [test / log] | [pass/fail] |
| Human approval | Action waits for approval | [test / log] | [pass/fail] |
| External action | Only approved and tested action may execute | [test / log] | [pass/fail] |

Do not describe mocked-provider tests as live provider acceptance. Clearly identify which tests use synthetic data and which were run in the customer's own environment.

## 5. Source-code package

The customer delivery should include:
- Complete source code and the exact version / commit reference.
- Starting point, when suitable: `customer-deliverables/opspilot-agent-suite/` (mock-provider engineering prototype only; it requires customer-host authorization and durable audit callbacks; fork and tailor it; do not treat mock tests as live customer acceptance).
- Requirements intake: `docs/OPSPILOT_CUSTOMER_REQUIREMENTS_INTAKE.md`.
- Integration permissions: `docs/OPSPILOT_CUSTOMER_INTEGRATION_PERMISSION_MATRIX.md`.
- Customer UAT: `docs/OPSPILOT_CUSTOMER_UAT_PLAN.md`.
- Deployment/rollback runbook: `docs/OPSPILOT_CUSTOMER_DEPLOYMENT_AND_ROLLBACK_RUNBOOK.md`.
- Customer agreement: use only a legally reviewed version of `docs/OPSPILOT_CUSTOMER_DEVELOPMENT_AGREEMENT_DRAFT.md`.
- README.md with prerequisites and setup instructions.
- package.json or equivalent dependency manifest.
- .env.example with placeholders only.
- Automated tests and recorded test evidence.
- Dependency and licence inventory / SBOM where applicable.
- Configuration and integration setup guides.
- Deployment and rollback instructions.
- Backup / restore notes if the agent stores customer data.
- Known limitations, unsupported cases, and incident contact process.

Do not include repository history or secrets unless specifically reviewed and approved for handover.

## 6. Customer-owned deployment

- Deployment owner: [customer]
- Hosting / runtime: [customer-approved platform]
- Model/provider account owner: [customer]
- Secret storage: [customer-approved secret manager]
- Monthly operating costs: [provider and hosting estimates, confirmed by customer]
- Monitoring / alert owner: [role]
- Backup / recovery owner: [role]
- Support boundary: [scope and channel]

Provider/API usage is not free merely because the source code is delivered. Document who pays for model, email, storage, hosting, and connector usage.

## 7. Handover sign-off

- [ ] Customer-specific scope completed.
- [ ] Acceptance tests passed or exceptions listed.
- [ ] Source and documentation checked.
- [ ] Secrets excluded from the package.
- [ ] Customer has received and verified the package.
- [ ] Customer has successfully deployed or run the agent in its own environment.
- [ ] Known limitations accepted and documented.

Customer technical recipient: [name / role]
Delivered version / commit: [reference]
Handover date: [date]
Open issues / exceptions: [list]

A project is not marked complete if the source is merely generated or mocked tests pass; the agreed customer acceptance and handover steps must also be evidenced.
