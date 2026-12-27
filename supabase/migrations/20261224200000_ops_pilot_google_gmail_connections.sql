create table if not exists public.ops_pilot_google_connections (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  google_email text not null,
  access_token_ciphertext text not null,
  refresh_token_ciphertext text,
  token_expires_at timestamptz not null,
  granted_scope text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ops_pilot_google_email_length check (char_length(google_email) between 3 and 320),
  constraint ops_pilot_google_scope_length check (char_length(granted_scope) <= 2000)
);

alter table public.ops_pilot_google_connections enable row level security;
revoke all on public.ops_pilot_google_connections from anon, public;
revoke all on public.ops_pilot_google_connections from authenticated;
grant select, insert, update, delete on public.ops_pilot_google_connections to authenticated;

drop policy if exists ops_pilot_google_connections_owner_select on public.ops_pilot_google_connections;
create policy ops_pilot_google_connections_owner_select
  on public.ops_pilot_google_connections for select to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists ops_pilot_google_connections_owner_insert on public.ops_pilot_google_connections;
create policy ops_pilot_google_connections_owner_insert
  on public.ops_pilot_google_connections for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists ops_pilot_google_connections_owner_update on public.ops_pilot_google_connections;
create policy ops_pilot_google_connections_owner_update
  on public.ops_pilot_google_connections for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists ops_pilot_google_connections_owner_delete on public.ops_pilot_google_connections;
create policy ops_pilot_google_connections_owner_delete
  on public.ops_pilot_google_connections for delete to authenticated
  using (owner_id = (select auth.uid()));

comment on table public.ops_pilot_google_connections is
  'Owner-scoped Gmail OAuth connection. OAuth tokens are AES-256-GCM encrypted by the application before storage.';