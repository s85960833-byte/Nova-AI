-- Tighten authenticated approval updates to the two decision fields only.
-- This prevents clients from changing owner_id, agent_id, action, payload hash,
-- expiry, or creation time through the PostgREST table endpoint.

revoke update on public.ops_pilot_approvals from authenticated;
grant update (status, decided_at) on public.ops_pilot_approvals to authenticated;

comment on table public.ops_pilot_approvals is
  'Owner-scoped approval decisions; authenticated users may update only status and decided_at. Approval records do not execute external actions.';
