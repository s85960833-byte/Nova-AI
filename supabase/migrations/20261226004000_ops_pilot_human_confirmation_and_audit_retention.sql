-- Persist the authenticated human acknowledgement for high-severity resolution
-- and prevent deletion of incident history through cascading foreign keys.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter table public.ops_pilot_incidents
  add column if not exists human_confirmation_at timestamptz,
  add column if not exists human_confirmed_by uuid references auth.users(id) on delete restrict;

grant update (human_confirmation_at, human_confirmed_by) on public.ops_pilot_incidents to authenticated;

alter table public.ops_pilot_incidents
  drop constraint if exists ops_pilot_incidents_p0_p1_human_confirmation_check;
alter table public.ops_pilot_incidents
  add constraint ops_pilot_incidents_p0_p1_human_confirmation_check
  check (
    severity not in ('P0','P1')
    or status not in ('resolved','closed')
    or (human_confirmation_at is not null and human_confirmed_by is not null)
  );

alter table public.ops_pilot_incident_events
  drop constraint if exists ops_pilot_incident_events_tenant_id_fkey;
alter table public.ops_pilot_incident_events
  add constraint ops_pilot_incident_events_tenant_id_fkey
  foreign key (tenant_id) references public.ops_pilot_tenants(id) on delete restrict;

alter table public.ops_pilot_incident_events
  drop constraint if exists ops_pilot_incident_events_incident_id_fkey;
alter table public.ops_pilot_incident_events
  add constraint ops_pilot_incident_events_incident_id_fkey
  foreign key (incident_id) references public.ops_pilot_incidents(id) on delete restrict;

create index if not exists ops_pilot_incidents_human_confirmed_by_idx
  on public.ops_pilot_incidents (human_confirmed_by)
  where human_confirmed_by is not null;

create or replace function private.ops_pilot_record_incident_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'authenticated_actor_required';
  end if;
  if tg_op = 'INSERT' then
    insert into public.ops_pilot_incident_events
      (tenant_id, incident_id, actor_id, event_type, metadata)
    values
      (new.tenant_id, new.id, auth.uid(), 'incident.created',
       jsonb_build_object('severity', new.severity, 'status', new.status));
  elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
    insert into public.ops_pilot_incident_events
      (tenant_id, incident_id, actor_id, event_type, metadata)
    values
      (new.tenant_id, new.id, auth.uid(), 'incident.status_changed',
       jsonb_build_object(
         'from', old.status,
         'to', new.status,
         'severity', new.severity,
         'human_confirmation_recorded', new.human_confirmation_at is not null,
         'human_confirmed_by', new.human_confirmed_by
       ));
  end if;
  return new;
end;
$$;
revoke all on function private.ops_pilot_record_incident_event() from public, anon, authenticated;

comment on column public.ops_pilot_incidents.human_confirmation_at is
  'Timestamp recorded when an authenticated operator explicitly attests to P0/P1 resolution.';
comment on column public.ops_pilot_incidents.human_confirmed_by is
  'Authenticated user who attested to P0/P1 resolution; qualification is not independently verified by this field.';
commit;
