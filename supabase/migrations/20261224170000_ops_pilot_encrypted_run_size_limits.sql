-- Encrypted specialist run envelopes are larger than plaintext.
-- Keep bounds aligned with API input/output limits while preserving a hard cap.

begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

alter table public.ops_pilot_specialist_runs
  drop constraint if exists ops_pilot_specialist_runs_input_check;
alter table public.ops_pilot_specialist_runs
  drop constraint if exists ops_pilot_specialist_runs_output_check;

alter table public.ops_pilot_specialist_runs
  add constraint ops_pilot_specialist_runs_input_check
  check (char_length(input) between 2 and 24000);
alter table public.ops_pilot_specialist_runs
  add constraint ops_pilot_specialist_runs_output_check
  check (char_length(output) between 1 and 70000);

commit;
