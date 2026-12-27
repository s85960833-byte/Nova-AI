-- Apply FORCE ROW LEVEL SECURITY consistently to the owner-scoped Google connection table.
-- This does not grant additional access; table policies remain the authorization boundary.
alter table public.ops_pilot_google_connections force row level security;
