-- Remove the exposed SECURITY DEFINER quota RPC warning without weakening quota enforcement.
-- The public RPC now runs as the caller. Its only data dependency is a private,
-- RLS-protected per-owner counter table; private is not an exposed PostgREST schema.

begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter table private.ops_pilot_run_rate_limits enable row level security;
alter table private.ops_pilot_run_rate_limits force row level security;

drop policy if exists ops_pilot_quota_owner_select on private.ops_pilot_run_rate_limits;
drop policy if exists ops_pilot_quota_owner_insert on private.ops_pilot_run_rate_limits;
drop policy if exists ops_pilot_quota_owner_update on private.ops_pilot_run_rate_limits;

create policy ops_pilot_quota_owner_select
  on private.ops_pilot_run_rate_limits
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy ops_pilot_quota_owner_insert
  on private.ops_pilot_run_rate_limits
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy ops_pilot_quota_owner_update
  on private.ops_pilot_run_rate_limits
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
revoke all on private.ops_pilot_run_rate_limits from public, anon, authenticated;
grant select, insert, update on private.ops_pilot_run_rate_limits to authenticated;

create or replace function public.ops_pilot_consume_run_quota()
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner_id uuid := auth.uid();
  v_now timestamptz := pg_catalog.now();
  v_minute_count integer;
  v_day_count integer;
begin
  if v_owner_id is null then
    return false;
  end if;

  insert into private.ops_pilot_run_rate_limits as current_limit (
    owner_id, minute_window_started_at, minute_request_count,
    day_window_started_at, day_request_count
  ) values (v_owner_id, v_now, 1, v_now, 1)
  on conflict (owner_id) do update set
    minute_window_started_at = case
      when current_limit.minute_window_started_at <= v_now - interval '60 seconds'
        then v_now else current_limit.minute_window_started_at end,
    minute_request_count = case
      when current_limit.minute_window_started_at <= v_now - interval '60 seconds'
        then 1 else least(current_limit.minute_request_count + 1, 11) end,
    day_window_started_at = case
      when current_limit.day_window_started_at <= v_now - interval '24 hours'
        then v_now else current_limit.day_window_started_at end,
    day_request_count = case
      when current_limit.day_window_started_at <= v_now - interval '24 hours'
        then 1 else least(current_limit.day_request_count + 1, 101) end
  returning minute_request_count, day_request_count
  into v_minute_count, v_day_count;

  return v_minute_count <= 10 and v_day_count <= 100;
end;
$$;

revoke all on function public.ops_pilot_consume_run_quota() from public, anon, authenticated;
grant execute on function public.ops_pilot_consume_run_quota() to authenticated;

comment on function public.ops_pilot_consume_run_quota() is
  'SECURITY INVOKER quota RPC. Enforces per-owner limits of 10 runs per fixed 60-second window and 100 per fixed 24-hour window. Counter table is private and owner-RLS protected.';

commit;
