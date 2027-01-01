# OpsPilot Official — Customer Deployment and Rollback Runbook

**Status:** Template. Adapt and approve for each customer's hosting environment.

## Ownership boundary
- Customer owns hosting, provider accounts, domain, billing, data and credentials.
- Each customer receives an isolated repository/build, service, secret set, data store and audit boundary.
- The public OpsPilot showcase Render service is not a customer runtime.
- Customer secrets must never be added to the public showcase service.

## Pre-deployment
- Signed scope, integration permission matrix and UAT criteria.
- Approved provider/model, privacy/retention terms and usage ceiling.
- Immutable commit and exact image digest.
- Docker build/runtime smoke test and SPDX SBOM for the exact image.
- Package notices/licence obligations reviewed.
- Customer secret manager configured.
- Least-privilege scopes; no write permissions by default.
- Authentication, roles, tenant isolation, audit persistence, limits and monitoring verified.
- Backup/restore rehearsal in a non-production target.
- Support, incident and rollback owners named.

## Secret handling
Never commit populated environment files. Store keys in the customer's secret manager. Rotate on delivery, personnel change or suspected exposure. Do not log secrets, bearer tokens, customer message bodies, prompt payloads or full outputs.

## Deployment procedure
1. Verify signed scope, approved commit, image digest and target.
2. Back up current customer configuration and persisted data.
3. Confirm maintenance window and operator.
4. Deploy immutable release artifact.
5. Run health and authenticated smoke tests.
6. Run one approved synthetic/test task per enabled specialist.
7. Verify audit persistence, permission denial and tenant boundary.
8. Verify monitoring, usage ceiling and error alerts.
9. Customer owner signs deployment record.

## Rollback procedure
1. Stop new agent runs using customer-approved traffic control.
2. Preserve redacted logs, deployment ID and incident timeline.
3. Re-deploy the last customer-approved immutable artifact.
4. Restore persisted data only from a customer-approved tested restore point.
5. Verify health, authentication, tenant boundary and no unintended action.
6. Re-open traffic only after incident owner approval.
7. Record cause and corrective action.

This procedure is not proof rollback has been tested. Perform and record a staging rollback rehearsal per customer.

## Monitoring and handover
Alert on unavailability, error/timeout rate, provider quota, failed audit persistence, authorization anomalies and abnormal spend. Use redacted metadata. Customer handover includes source/version, build/deploy instructions, environment placeholders, provider/connector setup, roles and permissions, UAT evidence, SBOM/notices, operator guide, backup/restore, rollback evidence, limitations and support boundary.
