-- Atomic per-owner model usage guard for OpsPilot Official.
-- Fixed server-side limits: 10 runs per rolling minute and 100 per rolling 24 hours.

begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create table if not exists private.ops_pilot_run_rate_limits (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  minute_window_started_at timestamptz not null,
  minute_request_count integer not null default 0 check (minute_request_count >= 0),
  day_window_started_at timestamptz not null,
  day_request_count integer not null default 0 check (day_request_count >= 0)
);

revoke all on private.ops_pilot_run_rate_limits from public, anon, authenticated;

create or replace function public.ops_pilot_consume_run_quota()
returns boolean
language plpgsql
security definer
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
        then 1 else current_limit.minute_request_count + 1 end,
    day_window_started_at = case
      when current_limit.day_window_started_at <= v_now - interval '24 hours'
        then v_now else current_limit.day_window_started_at end,
    day_request_count = case
      when current_limit.day_window_started_at <= v_now - interval '24 hours'
        then 1 else current_limit.day_request_count + 1 end
  returning minute_request_count, day_request_count
  into v_minute_count, v_day_count;

  return v_minute_count <= 10 and v_day_count <= 100;
end;
$$;

revoke all on function public.ops_pilot_consume_run_quota() from public, anon, authenticated;
grant execute on function public.ops_pilot_consume_run_quota() to authenticated;

comment on function public.ops_pilot_consume_run_quota() is
  'Atomically enforces fixed per-owner OpsPilot model run limits: 10 per rolling minute and 100 per rolling 24 hours.';

commit;