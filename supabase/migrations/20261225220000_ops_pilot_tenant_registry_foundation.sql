-- Additive tenant registry foundation for OpsPilot Enterprise.
-- Existing approvals, specialist runs, and quota records remain owner-scoped.
-- This migration does NOT claim full tenant isolation for those existing records.
-- Connector secrets/tokens must live in a server-side vault, never in this table.

begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

create table if not exists public.ops_pilot_tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active', 'suspended', 'closed'))
);

create table if not exists public.ops_pilot_tenant_memberships (
  tenant_id uuid not null references public.ops_pilot_tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'operator', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create index if not exists ops_pilot_tenant_memberships_user_idx
  on public.ops_pilot_tenant_memberships (user_id, tenant_id);

create table if not exists public.ops_pilot_connectors (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.ops_pilot_tenants(id) on delete cascade,
  provider text not null check (provider ~ '^[a-z][a-z0-9_-]{1,47}$'),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 120),
  status text not null default 'pending' check (status in ('pending', 'active', 'degraded', 'revoked', 'error')),
  granted_scopes text[] not null default '{}',
  resource_allowlist jsonb not null default '[]'::jsonb
    check (jsonb_typeof(resource_allowlist) = 'array'),
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  last_sync_at timestamptz,
  revoked_at timestamptz,
  unique (tenant_id, provider, display_name),
  check ((status = 'revoked' and revoked_at is not null) or status <> 'revoked')
);

create index if not exists ops_pilot_connectors_tenant_status_idx
  on public.ops_pilot_connectors (tenant_id, status, created_at desc);

alter table public.ops_pilot_tenants enable row level security;
alter table public.ops_pilot_tenants force row level security;
alter table public.ops_pilot_tenant_memberships enable row level security;
alter table public.ops_pilot_tenant_memberships force row level security;
alter table public.ops_pilot_connectors enable row level security;
alter table public.ops_pilot_connectors force row level security;

revoke all on public.ops_pilot_tenants from public, anon, authenticated;
revoke all on public.ops_pilot_tenant_memberships from public, anon, authenticated;
revoke all on public.ops_pilot_connectors from public, anon, authenticated;

grant select, insert, update on public.ops_pilot_tenants to authenticated;
grant select, insert on public.ops_pilot_tenant_memberships to authenticated;
grant select, insert, update, delete on public.ops_pilot_connectors to authenticated;

drop policy if exists ops_pilot_tenants_member_select on public.ops_pilot_tenants;
create policy ops_pilot_tenants_member_select on public.ops_pilot_tenants
for select to authenticated
using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_tenants.id and m.user_id = (select auth.uid())
));

drop policy if exists ops_pilot_tenants_creator_insert on public.ops_pilot_tenants;
create policy ops_pilot_tenants_creator_insert on public.ops_pilot_tenants
for insert to authenticated
with check (created_by = (select auth.uid()));

drop policy if exists ops_pilot_tenants_creator_update on public.ops_pilot_tenants;
create policy ops_pilot_tenants_creator_update on public.ops_pilot_tenants
for update to authenticated
using (created_by = (select auth.uid()))
with check (created_by = (select auth.uid()));

drop policy if exists ops_pilot_memberships_self_select on public.ops_pilot_tenant_memberships;
create policy ops_pilot_memberships_self_select on public.ops_pilot_tenant_memberships
for select to authenticated
using (user_id = (select auth.uid()));

-- Initial bootstrap only: a tenant creator can add their own owner membership.
-- Member invitations/admin role changes require a separately reviewed server API.
drop policy if exists ops_pilot_memberships_creator_bootstrap on public.ops_pilot_tenant_memberships;
create policy ops_pilot_memberships_creator_bootstrap on public.ops_pilot_tenant_memberships
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and role = 'owner'
  and exists (
    select 1 from public.ops_pilot_tenants t
    where t.id = ops_pilot_tenant_memberships.tenant_id
      and t.created_by = (select auth.uid())
  )
);

drop policy if exists ops_pilot_connectors_member_select on public.ops_pilot_connectors;
create policy ops_pilot_connectors_member_select on public.ops_pilot_connectors
for select to authenticated
using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_connectors.tenant_id
    and m.user_id = (select auth.uid())
));

drop policy if exists ops_pilot_connectors_admin_insert on public.ops_pilot_connectors;
create policy ops_pilot_connectors_admin_insert on public.ops_pilot_connectors
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.ops_pilot_tenant_memberships m
    where m.tenant_id = ops_pilot_connectors.tenant_id
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'admin')
  )
);

drop policy if exists ops_pilot_connectors_admin_update on public.ops_pilot_connectors;
create policy ops_pilot_connectors_admin_update on public.ops_pilot_connectors
for update to authenticated
using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_connectors.tenant_id
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin')
))
with check (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_connectors.tenant_id
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin')
));

drop policy if exists ops_pilot_connectors_admin_delete on public.ops_pilot_connectors;
create policy ops_pilot_connectors_admin_delete on public.ops_pilot_connectors
for delete to authenticated
using (exists (
  select 1 from public.ops_pilot_tenant_memberships m
  where m.tenant_id = ops_pilot_connectors.tenant_id
    and m.user_id = (select auth.uid())
    and m.role in ('owner', 'admin')
));

comment on table public.ops_pilot_tenants is
  'OpsPilot tenant registry. Existing operational tables remain owner-scoped until separately migrated.';
comment on table public.ops_pilot_tenant_memberships is
  'Tenant membership bootstrap. Only self-owner bootstrap is enabled; invitations require a reviewed server API.';
comment on table public.ops_pilot_connectors is
  'Tenant-scoped connector metadata only. Never store OAuth tokens, passwords, private keys, or gateway secrets here.';

commit;
