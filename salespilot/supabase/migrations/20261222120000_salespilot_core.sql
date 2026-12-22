-- SalesPilot core schema. Apply only to a dedicated SalesPilot Supabase project.
-- Never run this against OpsPilot or another production database.
begin;

create schema if not exists salespilot_private;
revoke all on schema salespilot_private from public, anon, authenticated;
grant usage on schema salespilot_private to authenticated;

create table public.salespilot_tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.salespilot_memberships (
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','manager','agent','read_only')),
  joined_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);

create table public.salespilot_invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  invited_email text not null check (char_length(invited_email) between 5 and 254),
  role text not null check (role in ('admin','manager','agent','read_only')),
  token_hash char(64) not null unique check (token_hash ~ '^[0-9a-f]{64}  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text,
  phone text,
  project_name text not null check (char_length(btrim(project_name)) between 2 and 160),
  source text not null default 'manual' check (source in ('manual','website','instagram','referral','property_portal','campaign','other')),
  budget_min numeric(14,2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(14,2) check (budget_max is null or budget_max >= 0),
  currency char(3) not null default 'INR',
  property_type text,
  timeline_days integer check (timeline_days is null or timeline_days between 0 and 3650),
  stage text not null default 'new' check (stage in ('new','contacted','qualified','visit_planned','negotiation','won','lost')),
  assigned_to uuid references auth.users(id) on delete set null,
  notes text not null default '' check (char_length(notes) <= 5000),
  priority_score smallint not null default 0 check (priority_score between 0 and 100),
  score_reasons jsonb not null default '[]'::jsonb,
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, id),
  check (budget_min is null or budget_max is null or budget_max >= budget_min)
);

create table public.salespilot_followups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  lead_id uuid not null,
  title text not null check (char_length(btrim(title)) between 2 and 180),
  due_at timestamptz not null,
  status text not null default 'open' check (status in ('open','completed','cancelled')),
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (tenant_id, lead_id) references public.salespilot_leads(tenant_id, id) on delete cascade
);

create table public.salespilot_communication_consents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  lead_id uuid not null,
  channel text not null check (channel in ('email','phone','whatsapp')),
  consent_status text not null check (consent_status in ('granted','revoked')),
  purpose text not null check (char_length(btrim(purpose)) between 2 and 300),
  evidence_reference text check (evidence_reference is null or char_length(evidence_reference) <= 500),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default now(),
  foreign key (tenant_id, lead_id) references public.salespilot_leads(tenant_id, id) on delete cascade
);

create table public.salespilot_audit_events (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index salespilot_leads_tenant_created_idx on public.salespilot_leads(tenant_id, created_at desc) where deleted_at is null;
create index salespilot_leads_tenant_stage_idx on public.salespilot_leads(tenant_id, stage) where deleted_at is null;
create index salespilot_leads_tenant_assigned_idx on public.salespilot_leads(tenant_id, assigned_to) where deleted_at is null;
create index salespilot_followups_due_idx on public.salespilot_followups(tenant_id, status, due_at);
create index salespilot_audit_tenant_created_idx on public.salespilot_audit_events(tenant_id, created_at desc);
create index salespilot_consents_lead_idx on public.salespilot_communication_consents(tenant_id, lead_id, recorded_at desc);

create or replace function salespilot_private.is_member(p_tenant_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_memberships m
    where m.tenant_id = p_tenant_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function salespilot_private.has_role(p_tenant_id uuid, p_roles text[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_memberships m
    where m.tenant_id = p_tenant_id
      and m.user_id = (select auth.uid())
      and m.role = any(p_roles)
  );
$$;

create or replace function salespilot_private.is_tenant_creator(p_tenant_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_tenants t
    where t.id = p_tenant_id and t.created_by = (select auth.uid())
  );
$$;

revoke all on function salespilot_private.is_member(uuid) from public, anon;
revoke all on function salespilot_private.has_role(uuid, text[]) from public, anon;
revoke all on function salespilot_private.is_tenant_creator(uuid) from public, anon;
grant execute on function salespilot_private.is_member(uuid) to authenticated;
grant execute on function salespilot_private.has_role(uuid, text[]) to authenticated;
grant execute on function salespilot_private.is_tenant_creator(uuid) to authenticated;

-- Atomic first-company creation. It is callable only by a signed-in user and
-- never accepts a user ID or role from the client.
create or replace function public.salespilot_create_tenant(p_name text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_tenant_id uuid;
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'company name must be between 2 and 120 characters' using errcode = '22023';
  end if;

  insert into public.salespilot_tenants(name, created_by)
  values (v_name, v_user_id)
  returning id into v_tenant_id;

  insert into public.salespilot_memberships(tenant_id, user_id, role)
  values (v_tenant_id, v_user_id, 'owner');

  return v_tenant_id;
end;
$$;
revoke all on function public.salespilot_create_tenant(text) from public, anon;
grant execute on function public.salespilot_create_tenant(text) to authenticated;

-- Accepts an invitation only when the signed-in account email matches the invited email.
-- A one-time SHA-256 token hash is supplied; the raw invitation token is never stored.
create or replace function public.salespilot_accept_invitation(p_token_hash text)
returns uuid
language plpgsql security definer
set search_path = ''
as $
declare
  v_user_id uuid := (select auth.uid());
  v_email text;
  v_invitation public.salespilot_invitations%rowtype;
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function salespilot_private.touch_updated_at() from public, anon, authenticated;
grant execute on function salespilot_private.touch_updated_at() to authenticated;

create or replace function salespilot_private.prevent_lead_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.tenant_id <> old.tenant_id or new.created_by <> old.created_by then
    raise exception 'lead tenant and creator are immutable' using errcode = '42501';
  end if;
  return new;
end;
$;
revoke all on function salespilot_private.prevent_lead_reparenting() from public, anon, authenticated;
grant execute on function salespilot_private.prevent_lead_reparenting() to authenticated;

create or replace function salespilot_private.prevent_followup_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.tenant_id <> old.tenant_id
     or new.lead_id <> old.lead_id
     or new.created_by <> old.created_by then
    raise exception 'follow-up tenant, lead and creator are immutable' using errcode = '42501';
  end if;
  return new;
end;
$;
revoke all on function salespilot_private.prevent_followup_reparenting() from public, anon, authenticated;
grant execute on function salespilot_private.prevent_followup_reparenting() to authenticated;

create trigger salespilot_tenants_touch_updated_at before update on public.salespilot_tenants
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_leads_touch_updated_at before update on public.salespilot_leads
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_followups_touch_updated_at before update on public.salespilot_followups
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_leads_prevent_reparent before update on public.salespilot_leads
for each row execute function salespilot_private.prevent_lead_reparenting();
create trigger salespilot_followups_prevent_reparent before update on public.salespilot_followups
for each row execute function salespilot_private.prevent_followup_reparenting();

create or replace function salespilot_private.audit_lead_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_tenant_id uuid;
  v_lead_id uuid;
  v_action text := lower(tg_op);
begin
  if tg_op = 'DELETE' then
    v_tenant_id := old.tenant_id;
    v_lead_id := old.id;
  else
    v_tenant_id := new.tenant_id;
    v_lead_id := new.id;
  end if;

  insert into public.salespilot_audit_events(tenant_id, actor_id, entity_type, entity_id, action, metadata)
  values (
    v_tenant_id,
    (select auth.uid()),
    'lead',
    v_lead_id,
    v_action,
    jsonb_build_object('stage', case when tg_op = 'DELETE' then old.stage else new.stage end)
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function salespilot_private.audit_lead_change() from public, anon, authenticated;
grant execute on function salespilot_private.audit_lead_change() to authenticated;

create trigger salespilot_leads_audit after insert or update or delete on public.salespilot_leads
for each row execute function salespilot_private.audit_lead_change();

alter table public.salespilot_tenants enable row level security;
alter table public.salespilot_memberships enable row level security;
alter table public.salespilot_invitations enable row level security;
alter table public.salespilot_leads enable row level security;
alter table public.salespilot_followups enable row level security;
alter table public.salespilot_communication_consents enable row level security;
alter table public.salespilot_audit_events enable row level security;

grant select, insert, update on public.salespilot_tenants to authenticated;
grant select, insert, update, delete on public.salespilot_memberships to authenticated;
grant select, insert on public.salespilot_invitations to authenticated;
grant select, insert, update, delete on public.salespilot_leads to authenticated;
grant select, insert, update, delete on public.salespilot_followups to authenticated;
grant select, insert on public.salespilot_communication_consents to authenticated;
grant select on public.salespilot_audit_events to authenticated;

create policy salespilot_tenants_select on public.salespilot_tenants
for select to authenticated using (salespilot_private.is_member(id));
create policy salespilot_tenants_insert on public.salespilot_tenants
for insert to authenticated with check (created_by = (select auth.uid()));
create policy salespilot_tenants_update on public.salespilot_tenants
for update to authenticated
using (salespilot_private.has_role(id, array['owner','admin']))
with check (salespilot_private.has_role(id, array['owner','admin']));

create policy salespilot_memberships_select on public.salespilot_memberships
for select to authenticated using (salespilot_private.is_member(tenant_id));
create policy salespilot_memberships_insert_owner_bootstrap on public.salespilot_memberships
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and role = 'owner'
  and salespilot_private.is_tenant_creator(tenant_id)
);
create policy salespilot_memberships_update_admin on public.salespilot_memberships
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']))
with check (salespilot_private.has_role(tenant_id, array['owner','admin']));
create policy salespilot_memberships_delete_admin on public.salespilot_memberships
for delete to authenticated
using (
  user_id <> (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin'])
);

create policy salespilot_invitations_select_admin on public.salespilot_invitations
for select to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));
create policy salespilot_invitations_insert_admin on public.salespilot_invitations
for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin'])
);

create policy salespilot_leads_select on public.salespilot_leads
for select to authenticated
using (salespilot_private.is_member(tenant_id));
create policy salespilot_leads_insert on public.salespilot_leads
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and updated_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_leads_update on public.salespilot_leads
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']))
with check (
  updated_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_leads_delete on public.salespilot_leads
for delete to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_followups_select on public.salespilot_followups
for select to authenticated
using (salespilot_private.is_member(tenant_id));
create policy salespilot_followups_insert on public.salespilot_followups
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_followups_update on public.salespilot_followups
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']))
with check (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']));
create policy salespilot_followups_delete on public.salespilot_followups
for delete to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_consents_select on public.salespilot_communication_consents
for select to authenticated using (salespilot_private.is_member(tenant_id));
create policy salespilot_consents_insert on public.salespilot_communication_consents
for insert to authenticated
with check (
  recorded_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);

create policy salespilot_audit_select on public.salespilot_audit_events
for select to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager']));

commit;
),
  invited_by uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index salespilot_invites_tenant_idx on public.salespilot_invitations(tenant_id, created_at desc);
create index salespilot_invites_email_idx on public.salespilot_invitations(lower(invited_email), expires_at)
where accepted_at is null;

create table public.salespilot_leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text,
  phone text,
  project_name text not null check (char_length(btrim(project_name)) between 2 and 160),
  source text not null default 'manual' check (source in ('manual','website','instagram','referral','property_portal','campaign','other')),
  budget_min numeric(14,2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(14,2) check (budget_max is null or budget_max >= 0),
  currency char(3) not null default 'INR',
  property_type text,
  timeline_days integer check (timeline_days is null or timeline_days between 0 and 3650),
  stage text not null default 'new' check (stage in ('new','contacted','qualified','visit_planned','negotiation','won','lost')),
  assigned_to uuid references auth.users(id) on delete set null,
  notes text not null default '' check (char_length(notes) <= 5000),
  priority_score smallint not null default 0 check (priority_score between 0 and 100),
  score_reasons jsonb not null default '[]'::jsonb,
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, id),
  check (budget_min is null or budget_max is null or budget_max >= budget_min)
);

create table public.salespilot_followups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  lead_id uuid not null,
  title text not null check (char_length(btrim(title)) between 2 and 180),
  due_at timestamptz not null,
  status text not null default 'open' check (status in ('open','completed','cancelled')),
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (tenant_id, lead_id) references public.salespilot_leads(tenant_id, id) on delete cascade
);

create table public.salespilot_communication_consents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  lead_id uuid not null,
  channel text not null check (channel in ('email','phone','whatsapp')),
  consent_status text not null check (consent_status in ('granted','revoked')),
  purpose text not null check (char_length(btrim(purpose)) between 2 and 300),
  evidence_reference text check (evidence_reference is null or char_length(evidence_reference) <= 500),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default now(),
  foreign key (tenant_id, lead_id) references public.salespilot_leads(tenant_id, id) on delete cascade
);

create table public.salespilot_audit_events (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index salespilot_leads_tenant_created_idx on public.salespilot_leads(tenant_id, created_at desc) where deleted_at is null;
create index salespilot_leads_tenant_stage_idx on public.salespilot_leads(tenant_id, stage) where deleted_at is null;
create index salespilot_leads_tenant_assigned_idx on public.salespilot_leads(tenant_id, assigned_to) where deleted_at is null;
create index salespilot_followups_due_idx on public.salespilot_followups(tenant_id, status, due_at);
create index salespilot_audit_tenant_created_idx on public.salespilot_audit_events(tenant_id, created_at desc);
create index salespilot_consents_lead_idx on public.salespilot_communication_consents(tenant_id, lead_id, recorded_at desc);

create or replace function salespilot_private.is_member(p_tenant_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_memberships m
    where m.tenant_id = p_tenant_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function salespilot_private.has_role(p_tenant_id uuid, p_roles text[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_memberships m
    where m.tenant_id = p_tenant_id
      and m.user_id = (select auth.uid())
      and m.role = any(p_roles)
  );
$$;

create or replace function salespilot_private.is_tenant_creator(p_tenant_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_tenants t
    where t.id = p_tenant_id and t.created_by = (select auth.uid())
  );
$$;

revoke all on function salespilot_private.is_member(uuid) from public, anon;
revoke all on function salespilot_private.has_role(uuid, text[]) from public, anon;
revoke all on function salespilot_private.is_tenant_creator(uuid) from public, anon;
grant execute on function salespilot_private.is_member(uuid) to authenticated;
grant execute on function salespilot_private.has_role(uuid, text[]) to authenticated;
grant execute on function salespilot_private.is_tenant_creator(uuid) to authenticated;

-- Atomic first-company creation. It is callable only by a signed-in user and
-- never accepts a user ID or role from the client.
create or replace function public.salespilot_create_tenant(p_name text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_tenant_id uuid;
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'company name must be between 2 and 120 characters' using errcode = '22023';
  end if;

  insert into public.salespilot_tenants(name, created_by)
  values (v_name, v_user_id)
  returning id into v_tenant_id;

  insert into public.salespilot_memberships(tenant_id, user_id, role)
  values (v_tenant_id, v_user_id, 'owner');

  return v_tenant_id;
end;
$$;
revoke all on function public.salespilot_create_tenant(text) from public, anon;
grant execute on function public.salespilot_create_tenant(text) to authenticated;

create or replace function salespilot_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function salespilot_private.touch_updated_at() from public, anon, authenticated;
grant execute on function salespilot_private.touch_updated_at() to authenticated;

create or replace function salespilot_private.prevent_lead_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.tenant_id <> old.tenant_id or new.created_by <> old.created_by then
    raise exception 'lead tenant and creator are immutable' using errcode = '42501';
  end if;
  return new;
end;
$;
revoke all on function salespilot_private.prevent_lead_reparenting() from public, anon, authenticated;
grant execute on function salespilot_private.prevent_lead_reparenting() to authenticated;

create or replace function salespilot_private.prevent_followup_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.tenant_id <> old.tenant_id
     or new.lead_id <> old.lead_id
     or new.created_by <> old.created_by then
    raise exception 'follow-up tenant, lead and creator are immutable' using errcode = '42501';
  end if;
  return new;
end;
$;
revoke all on function salespilot_private.prevent_followup_reparenting() from public, anon, authenticated;
grant execute on function salespilot_private.prevent_followup_reparenting() to authenticated;

create trigger salespilot_tenants_touch_updated_at before update on public.salespilot_tenants
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_leads_touch_updated_at before update on public.salespilot_leads
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_followups_touch_updated_at before update on public.salespilot_followups
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_leads_prevent_reparent before update on public.salespilot_leads
for each row execute function salespilot_private.prevent_lead_reparenting();
create trigger salespilot_followups_prevent_reparent before update on public.salespilot_followups
for each row execute function salespilot_private.prevent_followup_reparenting();

create or replace function salespilot_private.audit_lead_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_tenant_id uuid;
  v_lead_id uuid;
  v_action text := lower(tg_op);
begin
  if tg_op = 'DELETE' then
    v_tenant_id := old.tenant_id;
    v_lead_id := old.id;
  else
    v_tenant_id := new.tenant_id;
    v_lead_id := new.id;
  end if;

  insert into public.salespilot_audit_events(tenant_id, actor_id, entity_type, entity_id, action, metadata)
  values (
    v_tenant_id,
    (select auth.uid()),
    'lead',
    v_lead_id,
    v_action,
    jsonb_build_object('stage', case when tg_op = 'DELETE' then old.stage else new.stage end)
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function salespilot_private.audit_lead_change() from public, anon, authenticated;
grant execute on function salespilot_private.audit_lead_change() to authenticated;

create trigger salespilot_leads_audit after insert or update or delete on public.salespilot_leads
for each row execute function salespilot_private.audit_lead_change();

alter table public.salespilot_tenants enable row level security;
alter table public.salespilot_memberships enable row level security;
alter table public.salespilot_leads enable row level security;
alter table public.salespilot_followups enable row level security;
alter table public.salespilot_communication_consents enable row level security;
alter table public.salespilot_audit_events enable row level security;

grant select, insert, update on public.salespilot_tenants to authenticated;
grant select, insert, update, delete on public.salespilot_memberships to authenticated;
grant select, insert, update, delete on public.salespilot_leads to authenticated;
grant select, insert, update, delete on public.salespilot_followups to authenticated;
grant select, insert on public.salespilot_communication_consents to authenticated;
grant select on public.salespilot_audit_events to authenticated;

create policy salespilot_tenants_select on public.salespilot_tenants
for select to authenticated using (salespilot_private.is_member(id));
create policy salespilot_tenants_insert on public.salespilot_tenants
for insert to authenticated with check (created_by = (select auth.uid()));
create policy salespilot_tenants_update on public.salespilot_tenants
for update to authenticated
using (salespilot_private.has_role(id, array['owner','admin']))
with check (salespilot_private.has_role(id, array['owner','admin']));

create policy salespilot_memberships_select on public.salespilot_memberships
for select to authenticated using (salespilot_private.is_member(tenant_id));
create policy salespilot_memberships_insert_owner_bootstrap on public.salespilot_memberships
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and role = 'owner'
  and salespilot_private.is_tenant_creator(tenant_id)
);
create policy salespilot_memberships_update_admin on public.salespilot_memberships
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']))
with check (salespilot_private.has_role(tenant_id, array['owner','admin']));
create policy salespilot_memberships_delete_admin on public.salespilot_memberships
for delete to authenticated
using (
  user_id <> (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin'])
);

create policy salespilot_leads_select on public.salespilot_leads
for select to authenticated
using (salespilot_private.is_member(tenant_id));
create policy salespilot_leads_insert on public.salespilot_leads
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and updated_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_leads_update on public.salespilot_leads
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']))
with check (
  updated_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_leads_delete on public.salespilot_leads
for delete to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_followups_select on public.salespilot_followups
for select to authenticated
using (salespilot_private.is_member(tenant_id));
create policy salespilot_followups_insert on public.salespilot_followups
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_followups_update on public.salespilot_followups
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']))
with check (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']));
create policy salespilot_followups_delete on public.salespilot_followups
for delete to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_consents_select on public.salespilot_communication_consents
for select to authenticated using (salespilot_private.is_member(tenant_id));
create policy salespilot_consents_insert on public.salespilot_communication_consents
for insert to authenticated
with check (
  recorded_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);

create policy salespilot_audit_select on public.salespilot_audit_events
for select to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager']));

commit;
 then
    raise exception 'invalid invitation' using errcode = '22023';
  end if;

  select lower(u.email) into v_email from auth.users u where u.id = v_user_id;
  if v_email is null then
    raise exception 'verified account email required' using errcode = '42501';
  end if;

  select i.* into v_invitation
  from public.salespilot_invitations i
  where i.token_hash = p_token_hash
    and lower(i.invited_email) = v_email
    and i.accepted_at is null
    and i.expires_at > now()
  for update;

  if not found then
    raise exception 'invitation is invalid, expired, already used, or belongs to another email' using errcode = '22023';
  end if;

  update public.salespilot_invitations
  set accepted_at = now()
  where id = v_invitation.id;

  insert into public.salespilot_memberships(tenant_id, user_id, role)
  values (v_invitation.tenant_id, v_user_id, v_invitation.role)
  on conflict (tenant_id, user_id) do nothing;

  return v_invitation.tenant_id;
end;
$;
revoke all on function public.salespilot_accept_invitation(text) from public, anon;
grant execute on function public.salespilot_accept_invitation(text) to authenticated;

create or replace function salespilot_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function salespilot_private.touch_updated_at() from public, anon, authenticated;
grant execute on function salespilot_private.touch_updated_at() to authenticated;

create or replace function salespilot_private.prevent_lead_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.tenant_id <> old.tenant_id or new.created_by <> old.created_by then
    raise exception 'lead tenant and creator are immutable' using errcode = '42501';
  end if;
  return new;
end;
$;
revoke all on function salespilot_private.prevent_lead_reparenting() from public, anon, authenticated;
grant execute on function salespilot_private.prevent_lead_reparenting() to authenticated;

create or replace function salespilot_private.prevent_followup_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.tenant_id <> old.tenant_id
     or new.lead_id <> old.lead_id
     or new.created_by <> old.created_by then
    raise exception 'follow-up tenant, lead and creator are immutable' using errcode = '42501';
  end if;
  return new;
end;
$;
revoke all on function salespilot_private.prevent_followup_reparenting() from public, anon, authenticated;
grant execute on function salespilot_private.prevent_followup_reparenting() to authenticated;

create trigger salespilot_tenants_touch_updated_at before update on public.salespilot_tenants
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_leads_touch_updated_at before update on public.salespilot_leads
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_followups_touch_updated_at before update on public.salespilot_followups
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_leads_prevent_reparent before update on public.salespilot_leads
for each row execute function salespilot_private.prevent_lead_reparenting();
create trigger salespilot_followups_prevent_reparent before update on public.salespilot_followups
for each row execute function salespilot_private.prevent_followup_reparenting();

create or replace function salespilot_private.audit_lead_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_tenant_id uuid;
  v_lead_id uuid;
  v_action text := lower(tg_op);
begin
  if tg_op = 'DELETE' then
    v_tenant_id := old.tenant_id;
    v_lead_id := old.id;
  else
    v_tenant_id := new.tenant_id;
    v_lead_id := new.id;
  end if;

  insert into public.salespilot_audit_events(tenant_id, actor_id, entity_type, entity_id, action, metadata)
  values (
    v_tenant_id,
    (select auth.uid()),
    'lead',
    v_lead_id,
    v_action,
    jsonb_build_object('stage', case when tg_op = 'DELETE' then old.stage else new.stage end)
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function salespilot_private.audit_lead_change() from public, anon, authenticated;
grant execute on function salespilot_private.audit_lead_change() to authenticated;

create trigger salespilot_leads_audit after insert or update or delete on public.salespilot_leads
for each row execute function salespilot_private.audit_lead_change();

alter table public.salespilot_tenants enable row level security;
alter table public.salespilot_memberships enable row level security;
alter table public.salespilot_leads enable row level security;
alter table public.salespilot_followups enable row level security;
alter table public.salespilot_communication_consents enable row level security;
alter table public.salespilot_audit_events enable row level security;

grant select, insert, update on public.salespilot_tenants to authenticated;
grant select, insert, update, delete on public.salespilot_memberships to authenticated;
grant select, insert, update, delete on public.salespilot_leads to authenticated;
grant select, insert, update, delete on public.salespilot_followups to authenticated;
grant select, insert on public.salespilot_communication_consents to authenticated;
grant select on public.salespilot_audit_events to authenticated;

create policy salespilot_tenants_select on public.salespilot_tenants
for select to authenticated using (salespilot_private.is_member(id));
create policy salespilot_tenants_insert on public.salespilot_tenants
for insert to authenticated with check (created_by = (select auth.uid()));
create policy salespilot_tenants_update on public.salespilot_tenants
for update to authenticated
using (salespilot_private.has_role(id, array['owner','admin']))
with check (salespilot_private.has_role(id, array['owner','admin']));

create policy salespilot_memberships_select on public.salespilot_memberships
for select to authenticated using (salespilot_private.is_member(tenant_id));
create policy salespilot_memberships_insert_owner_bootstrap on public.salespilot_memberships
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and role = 'owner'
  and salespilot_private.is_tenant_creator(tenant_id)
);
create policy salespilot_memberships_update_admin on public.salespilot_memberships
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']))
with check (salespilot_private.has_role(tenant_id, array['owner','admin']));
create policy salespilot_memberships_delete_admin on public.salespilot_memberships
for delete to authenticated
using (
  user_id <> (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin'])
);

create policy salespilot_leads_select on public.salespilot_leads
for select to authenticated
using (salespilot_private.is_member(tenant_id));
create policy salespilot_leads_insert on public.salespilot_leads
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and updated_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_leads_update on public.salespilot_leads
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']))
with check (
  updated_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_leads_delete on public.salespilot_leads
for delete to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_followups_select on public.salespilot_followups
for select to authenticated
using (salespilot_private.is_member(tenant_id));
create policy salespilot_followups_insert on public.salespilot_followups
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_followups_update on public.salespilot_followups
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']))
with check (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']));
create policy salespilot_followups_delete on public.salespilot_followups
for delete to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_consents_select on public.salespilot_communication_consents
for select to authenticated using (salespilot_private.is_member(tenant_id));
create policy salespilot_consents_insert on public.salespilot_communication_consents
for insert to authenticated
with check (
  recorded_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);

create policy salespilot_audit_select on public.salespilot_audit_events
for select to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager']));

commit;
),
  invited_by uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index salespilot_invites_tenant_idx on public.salespilot_invitations(tenant_id, created_at desc);
create index salespilot_invites_email_idx on public.salespilot_invitations(lower(invited_email), expires_at)
where accepted_at is null;

create table public.salespilot_leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text,
  phone text,
  project_name text not null check (char_length(btrim(project_name)) between 2 and 160),
  source text not null default 'manual' check (source in ('manual','website','instagram','referral','property_portal','campaign','other')),
  budget_min numeric(14,2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(14,2) check (budget_max is null or budget_max >= 0),
  currency char(3) not null default 'INR',
  property_type text,
  timeline_days integer check (timeline_days is null or timeline_days between 0 and 3650),
  stage text not null default 'new' check (stage in ('new','contacted','qualified','visit_planned','negotiation','won','lost')),
  assigned_to uuid references auth.users(id) on delete set null,
  notes text not null default '' check (char_length(notes) <= 5000),
  priority_score smallint not null default 0 check (priority_score between 0 and 100),
  score_reasons jsonb not null default '[]'::jsonb,
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, id),
  check (budget_min is null or budget_max is null or budget_max >= budget_min)
);

create table public.salespilot_followups (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  lead_id uuid not null,
  title text not null check (char_length(btrim(title)) between 2 and 180),
  due_at timestamptz not null,
  status text not null default 'open' check (status in ('open','completed','cancelled')),
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (tenant_id, lead_id) references public.salespilot_leads(tenant_id, id) on delete cascade
);

create table public.salespilot_communication_consents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  lead_id uuid not null,
  channel text not null check (channel in ('email','phone','whatsapp')),
  consent_status text not null check (consent_status in ('granted','revoked')),
  purpose text not null check (char_length(btrim(purpose)) between 2 and 300),
  evidence_reference text check (evidence_reference is null or char_length(evidence_reference) <= 500),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default now(),
  foreign key (tenant_id, lead_id) references public.salespilot_leads(tenant_id, id) on delete cascade
);

create table public.salespilot_audit_events (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index salespilot_leads_tenant_created_idx on public.salespilot_leads(tenant_id, created_at desc) where deleted_at is null;
create index salespilot_leads_tenant_stage_idx on public.salespilot_leads(tenant_id, stage) where deleted_at is null;
create index salespilot_leads_tenant_assigned_idx on public.salespilot_leads(tenant_id, assigned_to) where deleted_at is null;
create index salespilot_followups_due_idx on public.salespilot_followups(tenant_id, status, due_at);
create index salespilot_audit_tenant_created_idx on public.salespilot_audit_events(tenant_id, created_at desc);
create index salespilot_consents_lead_idx on public.salespilot_communication_consents(tenant_id, lead_id, recorded_at desc);

create or replace function salespilot_private.is_member(p_tenant_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_memberships m
    where m.tenant_id = p_tenant_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function salespilot_private.has_role(p_tenant_id uuid, p_roles text[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_memberships m
    where m.tenant_id = p_tenant_id
      and m.user_id = (select auth.uid())
      and m.role = any(p_roles)
  );
$$;

create or replace function salespilot_private.is_tenant_creator(p_tenant_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.salespilot_tenants t
    where t.id = p_tenant_id and t.created_by = (select auth.uid())
  );
$$;

revoke all on function salespilot_private.is_member(uuid) from public, anon;
revoke all on function salespilot_private.has_role(uuid, text[]) from public, anon;
revoke all on function salespilot_private.is_tenant_creator(uuid) from public, anon;
grant execute on function salespilot_private.is_member(uuid) to authenticated;
grant execute on function salespilot_private.has_role(uuid, text[]) to authenticated;
grant execute on function salespilot_private.is_tenant_creator(uuid) to authenticated;

-- Atomic first-company creation. It is callable only by a signed-in user and
-- never accepts a user ID or role from the client.
create or replace function public.salespilot_create_tenant(p_name text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_name text := btrim(coalesce(p_name, ''));
  v_tenant_id uuid;
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'company name must be between 2 and 120 characters' using errcode = '22023';
  end if;

  insert into public.salespilot_tenants(name, created_by)
  values (v_name, v_user_id)
  returning id into v_tenant_id;

  insert into public.salespilot_memberships(tenant_id, user_id, role)
  values (v_tenant_id, v_user_id, 'owner');

  return v_tenant_id;
end;
$$;
revoke all on function public.salespilot_create_tenant(text) from public, anon;
grant execute on function public.salespilot_create_tenant(text) to authenticated;

create or replace function salespilot_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function salespilot_private.touch_updated_at() from public, anon, authenticated;
grant execute on function salespilot_private.touch_updated_at() to authenticated;

create or replace function salespilot_private.prevent_lead_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.tenant_id <> old.tenant_id or new.created_by <> old.created_by then
    raise exception 'lead tenant and creator are immutable' using errcode = '42501';
  end if;
  return new;
end;
$;
revoke all on function salespilot_private.prevent_lead_reparenting() from public, anon, authenticated;
grant execute on function salespilot_private.prevent_lead_reparenting() to authenticated;

create or replace function salespilot_private.prevent_followup_reparenting()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  if new.tenant_id <> old.tenant_id
     or new.lead_id <> old.lead_id
     or new.created_by <> old.created_by then
    raise exception 'follow-up tenant, lead and creator are immutable' using errcode = '42501';
  end if;
  return new;
end;
$;
revoke all on function salespilot_private.prevent_followup_reparenting() from public, anon, authenticated;
grant execute on function salespilot_private.prevent_followup_reparenting() to authenticated;

create trigger salespilot_tenants_touch_updated_at before update on public.salespilot_tenants
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_leads_touch_updated_at before update on public.salespilot_leads
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_followups_touch_updated_at before update on public.salespilot_followups
for each row execute function salespilot_private.touch_updated_at();
create trigger salespilot_leads_prevent_reparent before update on public.salespilot_leads
for each row execute function salespilot_private.prevent_lead_reparenting();
create trigger salespilot_followups_prevent_reparent before update on public.salespilot_followups
for each row execute function salespilot_private.prevent_followup_reparenting();

create or replace function salespilot_private.audit_lead_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_tenant_id uuid;
  v_lead_id uuid;
  v_action text := lower(tg_op);
begin
  if tg_op = 'DELETE' then
    v_tenant_id := old.tenant_id;
    v_lead_id := old.id;
  else
    v_tenant_id := new.tenant_id;
    v_lead_id := new.id;
  end if;

  insert into public.salespilot_audit_events(tenant_id, actor_id, entity_type, entity_id, action, metadata)
  values (
    v_tenant_id,
    (select auth.uid()),
    'lead',
    v_lead_id,
    v_action,
    jsonb_build_object('stage', case when tg_op = 'DELETE' then old.stage else new.stage end)
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function salespilot_private.audit_lead_change() from public, anon, authenticated;
grant execute on function salespilot_private.audit_lead_change() to authenticated;

create trigger salespilot_leads_audit after insert or update or delete on public.salespilot_leads
for each row execute function salespilot_private.audit_lead_change();

alter table public.salespilot_tenants enable row level security;
alter table public.salespilot_memberships enable row level security;
alter table public.salespilot_leads enable row level security;
alter table public.salespilot_followups enable row level security;
alter table public.salespilot_communication_consents enable row level security;
alter table public.salespilot_audit_events enable row level security;

grant select, insert, update on public.salespilot_tenants to authenticated;
grant select, insert, update, delete on public.salespilot_memberships to authenticated;
grant select, insert, update, delete on public.salespilot_leads to authenticated;
grant select, insert, update, delete on public.salespilot_followups to authenticated;
grant select, insert on public.salespilot_communication_consents to authenticated;
grant select on public.salespilot_audit_events to authenticated;

create policy salespilot_tenants_select on public.salespilot_tenants
for select to authenticated using (salespilot_private.is_member(id));
create policy salespilot_tenants_insert on public.salespilot_tenants
for insert to authenticated with check (created_by = (select auth.uid()));
create policy salespilot_tenants_update on public.salespilot_tenants
for update to authenticated
using (salespilot_private.has_role(id, array['owner','admin']))
with check (salespilot_private.has_role(id, array['owner','admin']));

create policy salespilot_memberships_select on public.salespilot_memberships
for select to authenticated using (salespilot_private.is_member(tenant_id));
create policy salespilot_memberships_insert_owner_bootstrap on public.salespilot_memberships
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and role = 'owner'
  and salespilot_private.is_tenant_creator(tenant_id)
);
create policy salespilot_memberships_update_admin on public.salespilot_memberships
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']))
with check (salespilot_private.has_role(tenant_id, array['owner','admin']));
create policy salespilot_memberships_delete_admin on public.salespilot_memberships
for delete to authenticated
using (
  user_id <> (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin'])
);

create policy salespilot_leads_select on public.salespilot_leads
for select to authenticated
using (salespilot_private.is_member(tenant_id));
create policy salespilot_leads_insert on public.salespilot_leads
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and updated_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_leads_update on public.salespilot_leads
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']))
with check (
  updated_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_leads_delete on public.salespilot_leads
for delete to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_followups_select on public.salespilot_followups
for select to authenticated
using (salespilot_private.is_member(tenant_id));
create policy salespilot_followups_insert on public.salespilot_followups
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);
create policy salespilot_followups_update on public.salespilot_followups
for update to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']))
with check (salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent']));
create policy salespilot_followups_delete on public.salespilot_followups
for delete to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_consents_select on public.salespilot_communication_consents
for select to authenticated using (salespilot_private.is_member(tenant_id));
create policy salespilot_consents_insert on public.salespilot_communication_consents
for insert to authenticated
with check (
  recorded_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin','manager','agent'])
);

create policy salespilot_audit_select on public.salespilot_audit_events
for select to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin','manager']));

commit;
