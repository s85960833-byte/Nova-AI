-- Migration-history reconciliation for the Google-connection FORCE RLS change.
-- Production already recorded the identical idempotent SQL as version 20261227105644
-- via the Supabase migration API, while Development recorded it as 20261227105633.
-- Keeping this exact versioned copy in source lets a future controlled `supabase db push` converge both histories without directly editing Supabase's internal ledger.
-- The ALTER is intentionally idempotent and does not widen privileges.
alter table public.ops_pilot_google_connections force row level security;
