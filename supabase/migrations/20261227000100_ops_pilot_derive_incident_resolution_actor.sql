-- Derive incident resolution identity from the authenticated database actor.
-- Clients may request a resolution but may not choose who confirmed or resolved it.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

revoke update (human_confirmation_at, human_confirmed_by, resolved_by)
  on public.ops_pilot_incidents from authenticated;

create or replace function private.ops_pilot_enforce_incident_resolution_actor()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if new.status = 'resolved' and old.status is distinct from new.status then
    if v_actor is null then
      raise exception 'authenticated_resolution_actor_required';
    end if;
    new.resolved_by := v_actor;
    if new.severity in ('P0', 'P1') then
      new.human_confirmation_at := pg_catalog.clock_timestamp();
      new.human_confirmed_by := v_actor;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.ops_pilot_enforce_incident_resolution_actor()
  from public, anon, authenticated;

drop trigger if exists ops_pilot_incident_resolution_actor on public.ops_pilot_incidents;
create trigger ops_pilot_incident_resolution_actor
before update of status on public.ops_pilot_incidents
for each row execute function private.ops_pilot_enforce_incident_resolution_actor();

comment on function private.ops_pilot_enforce_incident_resolution_actor() is
  'Derives resolved_by and P0/P1 human confirmation from auth.uid(); client roles cannot supply these identity fields.';
commit;
