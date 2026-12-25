-- Add covering indexes for tenant creator foreign keys.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';
create index if not exists ops_pilot_tenants_created_by_idx
  on public.ops_pilot_tenants (created_by);
create index if not exists ops_pilot_connectors_created_by_idx
  on public.ops_pilot_connectors (created_by);
commit;
