-- Transactional RLS integration test using synthetic identities and tenants.
-- Every inserted test row is rolled back; no test data persists.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '30s';

insert into auth.users (id, aud, role, email, email_confirmed_at, created_at, updated_at)
values
 ('00000000-0000-4000-8000-00000000a001', 'authenticated', 'authenticated', 'rls-a@invalid.example', now(), now(), now()),
 ('00000000-0000-4000-8000-00000000b001', 'authenticated', 'authenticated', 'rls-b@invalid.example', now(), now(), now());

insert into public.ops_pilot_tenants (id, name, created_by, status)
values
 ('00000000-0000-4000-8000-00000000a101', 'RLS Test Tenant A', '00000000-0000-4000-8000-00000000a001', 'active'),
 ('00000000-0000-4000-8000-00000000b101', 'RLS Test Tenant B', '00000000-0000-4000-8000-00000000b001', 'active');

insert into public.ops_pilot_tenant_memberships (tenant_id, user_id, role)
values
 ('00000000-0000-4000-8000-00000000a101', '00000000-0000-4000-8000-00000000a001', 'owner'),
 ('00000000-0000-4000-8000-00000000b101', '00000000-0000-4000-8000-00000000b001', 'owner');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000a001', true);
insert into public.ops_pilot_incidents
 (id, tenant_id, created_by, idempotency_key, asset_id, title, summary, source,
  occurred_at, severity, status, automation, customer_consent_at, scope_verified_at)
values
 ('00000000-0000-4000-8000-00000000a201', '00000000-0000-4000-8000-00000000a101',
  '00000000-0000-4000-8000-00000000a001', 'rls-test-a', 'asset-a', 'RLS test A',
  'Synthetic rollback-only test record.', 'customer_operator', now(), 'P2', 'detected',
  'read_only_diagnostics', now(), null);

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000b001', true);
insert into public.ops_pilot_incidents
 (id, tenant_id, created_by, idempotency_key, asset_id, title, summary, source,
  occurred_at, severity, status, automation, customer_consent_at, scope_verified_at)
values
 ('00000000-0000-4000-8000-00000000b201', '00000000-0000-4000-8000-00000000b101',
  '00000000-0000-4000-8000-00000000b001', 'rls-test-b', 'asset-b', 'RLS test B',
  'Synthetic rollback-only test record.', 'customer_operator', now(), 'P2', 'detected',
  'read_only_diagnostics', now(), null);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000a001', true);
do $tenant_a$
declare v_count integer; v_updated integer;
begin
  select count(*) into v_count
  from public.ops_pilot_incidents
  where id in ('00000000-0000-4000-8000-00000000a201','00000000-0000-4000-8000-00000000b201');
  if v_count <> 1 then raise exception 'tenant A can see % of two tenant incidents; expected exactly one', v_count; end if;
  if not exists (select 1 from public.ops_pilot_incidents where id='00000000-0000-4000-8000-00000000a201') then
    raise exception 'tenant A cannot read its own incident';
  end if;
  if exists (select 1 from public.ops_pilot_incidents where id='00000000-0000-4000-8000-00000000b201') then
    raise exception 'tenant A can read tenant B incident';
  end if;
  update public.ops_pilot_incidents set status='triaged'
  where id='00000000-0000-4000-8000-00000000b201';
  get diagnostics v_updated = row_count;
  if v_updated <> 0 then raise exception 'tenant A modified tenant B incident'; end if;
end
$tenant_a$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000b001', true);
do $tenant_b$
declare v_count integer;
begin
  select count(*) into v_count
  from public.ops_pilot_incidents
  where id in ('00000000-0000-4000-8000-00000000a201','00000000-0000-4000-8000-00000000b201');
  if v_count <> 1 then raise exception 'tenant B can see % of two tenant incidents; expected exactly one', v_count; end if;
  if not exists (select 1 from public.ops_pilot_incidents where id='00000000-0000-4000-8000-00000000b201') then
    raise exception 'tenant B cannot read its own incident';
  end if;
  if exists (select 1 from public.ops_pilot_incidents where id='00000000-0000-4000-8000-00000000a201') then
    raise exception 'tenant B can read tenant A incident';
  end if;
end
$tenant_b$;

reset role;
rollback;
