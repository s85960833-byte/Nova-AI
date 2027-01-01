# OpsPilot Official — Integration Permission Matrix

**Status:** Template. No customer integration is authorized by this document alone.

## Principles
1. Start with no connector and no credential.
2. Use synthetic data until a named test source is approved.
3. Prefer read-only, least-privilege scopes.
4. Keep each customer's credentials, data and deployment isolated.
5. Store secrets only in the customer's secret manager.
6. Require written approval and test evidence for every write permission.
7. A human approval record is not an execution permission.
8. The public showcase is not a customer runtime.

## Matrix
| System type | Minimum purpose | Default scope | Write default | Approval required |
|---|---|---|---|---|
| Email/mailbox | Selected folder/message summaries | Read-only, narrow folder | Disabled | Mailbox owner + IT |
| Documents/file store | Named folder documents | Read-only | Disabled | Data owner + IT |
| CRM | Leads, accounts, stage definitions | Read-only | Disabled | CRM admin + sales owner |
| Marketing/ad platform | Campaign metadata and aggregate reports | Read-only | Disabled | Marketing owner + ad admin |
| ERP/inventory | Selected order/stock summaries | Read-only | Disabled | Process owner + ERP admin |
| CMMS/work orders | Work-order status metadata | Read-only | Disabled | Maintenance owner + IT |
| SCADA/PLC/telemetry | Approved telemetry through customer gateway | Read-only only | Prohibited in prototype | OT security + qualified site owner |
| Messaging/ticketing | Draft routing only | No connection by default | Disabled | Named business owner |

## Permission register
- Customer / tenant: [TBD]
- System and environment: [TBD]
- System owner and credential owner: [TBD]
- Connector / endpoint: [TBD]
- Exact scopes and fields: [TBD]
- Read or write: [read-only default]
- Data region and retention: [TBD]
- Rate and cost ceiling: [TBD]
- Approval reference / date: [TBD]
- Test evidence and revocation owner: [TBD]

## Prohibited until separately designed, approved and tested
Machine control, PLC/SCADA writes, safety interlock changes, alarm suppression, restarts, campaign publishing, email/SMS/WhatsApp sends, ad budget changes, CRM writes, price/deal changes and customer-data deletion.

The current customer-agent prototype contains no external-action executor, even after an approval record reaches approved status.
