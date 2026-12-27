-- Make approval audit events database-generated and append-only.
-- The caller cannot fabricate or suppress lifecycle audit records.

create or replace function public.ops_pilot_record_approval_audit()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.ops_pilot_audit_events
      (owner_id, agent_id, event_type, approval_id, action, metadata)
    values
      (new.owner_id, new.agent_id, 'approval.requested', new.id, new.action, '{}'::jsonb);
  elsif tg_op = 'UPDATE'
    and old.status = 'pending'
    and new.status in ('approved', 'rejected', 'cancelled') then
    insert into public.ops_pilot_audit_events
      (owner_id, agent_id, event_type, approval_id, action, metadata)
    values
      (new.owner_id, new.agent_id, 'approval.' || new.status, new.id, new.action, '{}'::jsonb);
  end if;
  return new;
end;
$$;

drop trigger if exists ops_pilot_approval_audit_trigger on public.ops_pilot_approvals;
create trigger ops_pilot_approval_audit_trigger
after insert or update of status on public.ops_pilot_approvals
for each row execute function public.ops_pilot_record_approval_audit();

drop policy if exists ops_pilot_audit_owner_insert on public.ops_pilot_audit_events;
revoke insert, update, delete, truncate on public.ops_pilot_audit_events from anon, authenticated, public;
grant select on public.ops_pilot_audit_events to authenticated;
revoke all on function public.ops_pilot_record_approval_audit() from public, anon, authenticated;

comment on function public.ops_pilot_record_approval_audit() is
  'Writes trusted approval lifecycle audit events from database triggers; clients cannot write audit events directly.';
