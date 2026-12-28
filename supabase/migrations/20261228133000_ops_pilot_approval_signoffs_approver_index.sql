-- Cover the approver_id foreign key on dual-approval sign-offs.
-- This supports referential checks and approver-based lookups as the table grows.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create index if not exists ops_pilot_approval_signoffs_approver_id_idx
  on public.ops_pilot_approval_signoffs (approver_id);

comment on index public.ops_pilot_approval_signoffs_approver_id_idx
  is 'Covers approver_id foreign key lookups and referential checks for dual-approval sign-offs.';

commit;
