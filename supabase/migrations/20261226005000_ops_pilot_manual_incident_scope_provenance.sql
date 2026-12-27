-- Manual operator reports record customer consent, not independent connector scope verification.
-- Trusted connector/gateway provenance must provide a verified scope timestamp.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter table public.ops_pilot_incidents
  alter column scope_verified_at drop not null;

alter table public.ops_pilot_incidents
  drop constraint if exists ops_pilot_incidents_scope_provenance_check;

alter table public.ops_pilot_incidents
  add constraint ops_pilot_incidents_scope_provenance_check
  check (
    (source = 'customer_operator' and scope_verified_at is null)
    or
    (source in ('authorized_connector', 'approved_gateway') and scope_verified_at is not null)
  );

comment on column public.ops_pilot_incidents.scope_verified_at is
  'Set only when an authorized connector or approved gateway independently verifies resource scope; NULL for manual customer-operator reports.';

commit;
