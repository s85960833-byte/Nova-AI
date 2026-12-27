-- Index foreign-key columns added by the incident registry and audit trail.
begin;
create index if not exists ops_pilot_incidents_created_by_idx
  on public.ops_pilot_incidents (created_by);
create index if not exists ops_pilot_incidents_resolved_by_idx
  on public.ops_pilot_incidents (resolved_by)
  where resolved_by is not null;
create index if not exists ops_pilot_incident_events_actor_idx
  on public.ops_pilot_incident_events (actor_id)
  where actor_id is not null;
commit;
