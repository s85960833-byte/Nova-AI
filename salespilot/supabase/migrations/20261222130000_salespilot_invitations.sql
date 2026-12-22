begin;

create table public.salespilot_invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.salespilot_tenants(id) on delete cascade,
  invited_email text not null check (char_length(invited_email) between 5 and 254),
  role text not null check (role in ('admin','manager','agent','read_only')),
  token_hash char(64) not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid not null references auth.users(id) on delete restrict,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index salespilot_invites_tenant_idx
  on public.salespilot_invitations(tenant_id, created_at desc);
create index salespilot_invites_email_idx
  on public.salespilot_invitations(lower(invited_email), expires_at)
  where accepted_at is null;

alter table public.salespilot_invitations enable row level security;
grant select, insert on public.salespilot_invitations to authenticated;

create policy salespilot_invitations_select_admin
on public.salespilot_invitations
for select to authenticated
using (salespilot_private.has_role(tenant_id, array['owner','admin']));

create policy salespilot_invitations_insert_admin
on public.salespilot_invitations
for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and salespilot_private.has_role(tenant_id, array['owner','admin'])
  and (
    role <> 'admin'
    or salespilot_private.has_role(tenant_id, array['owner'])
  )
);

-- Only an authenticated, email-verified user whose address matches the invite
-- can consume it. The token hash is single-use and the transaction is atomic.
create or replace function public.salespilot_accept_invitation(p_token_hash text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text;
  v_email_confirmed_at timestamptz;
  v_invitation public.salespilot_invitations%rowtype;
begin
  if v_user_id is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid invitation' using errcode = '22023';
  end if;

  select lower(u.email), u.email_confirmed_at
    into v_email, v_email_confirmed_at
  from auth.users u
  where u.id = v_user_id;

  if v_email is null or v_email_confirmed_at is null then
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
$$;

revoke all on function public.salespilot_accept_invitation(text) from public, anon;
grant execute on function public.salespilot_accept_invitation(text) to authenticated;

create or replace function salespilot_private.audit_invitation_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_action text := 'invited';
begin
  if current_setting('salespilot.tenant_delete', true) = 'on' then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    v_action := case
      when old.accepted_at is null and new.accepted_at is not null then 'accepted'
      else 'updated'
    end;
  end if;

  insert into public.salespilot_audit_events(tenant_id, actor_id, entity_type, entity_id, action, metadata)
  values (
    new.tenant_id,
    (select auth.uid()),
    'team_invitation',
    new.id,
    v_action,
    jsonb_build_object('email', new.invited_email, 'role', new.role, 'expires_at', new.expires_at)
  );

  return new;
end;
$$;
revoke all on function salespilot_private.audit_invitation_change() from public, anon, authenticated;
grant execute on function salespilot_private.audit_invitation_change() to authenticated;

create trigger salespilot_invitations_audit after insert or update on public.salespilot_invitations
for each row execute function salespilot_private.audit_invitation_change();

commit;
