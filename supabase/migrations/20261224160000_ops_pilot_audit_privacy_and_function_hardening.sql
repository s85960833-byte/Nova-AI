-- Harden the internal audit trigger and make account deletion possible.
-- Audit rows are private to authenticated owners through RLS; the trigger
-- function itself is moved out of the exposed public schema.

begin;

set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter table public.ops_pilot_audit_events
  drop constraint if exists ops_pilot_audit_events_approval_id_fkey;

alter table public.ops_pilot_audit_events
  add constraint ops_pilot_audit_events_approval_id_fkey
  foreign key (approval_id)
  references public.ops_pilot_approvals(id)
  on delete cascade;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

drop trigger if exists ops_pilot_approval_audit_trigger
  on public.ops_pilot_approvals;

drop function if exists public.ops_pilot_record_approval_audit();

create or replace function private.ops_pilot_record_approval_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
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

revoke all on function private.ops_pilot_record_approval_audit()
  from public, anon, authenticated;

create trigger ops_pilot_approval_audit_trigger
after insert or update of status on public.ops_pilot_approvals
for each row execute function private.ops_pilot_record_approval_audit();

comment on function private.ops_pilot_record_approval_audit() is
  'Internal trigger-only function. Records approval lifecycle events; callers cannot execute it directly.';

commit;
