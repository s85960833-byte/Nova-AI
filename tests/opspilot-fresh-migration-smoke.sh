#!/usr/bin/env bash
set -euo pipefail

if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: Docker is required for the disposable migration rehearsal." >&2
  exit 1
fi
if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js is required for migration-profile staging." >&2
  exit 1
fi

container="opspilot-fresh-migration-${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}"
stage_root=""
cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
  if [[ -n "$stage_root" && -d "$stage_root" ]]; then
    rm -rf "$stage_root"
  fi
}
trap cleanup EXIT

docker rm -f "$container" >/dev/null 2>&1 || true
docker run --detach --name "$container" \
  --env POSTGRES_USER=postgres \
  --env POSTGRES_PASSWORD=opspilot-test-only-password \
  --env POSTGRES_DB=postgres \
  postgres:17-alpine >/dev/null

ready=0
for _ in $(seq 1 40); do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres -d postgres >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done
if [[ "$ready" != "1" ]]; then
  echo "ERROR: Disposable PostgreSQL did not become ready." >&2
  docker logs "$container" || true
  exit 1
fi

# Minimal Supabase Auth contract for migration-time DDL only. No real users,
# credentials, auth service, or remote Supabase project are contacted.
docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 <<'SQL'
DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
  END IF;
END
$roles$;

CREATE SCHEMA auth;
CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  email text,
  email_confirmed_at timestamptz
);
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
AS $function$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
$function$;
CREATE OR REPLACE FUNCTION auth.jwt()
RETURNS jsonb
LANGUAGE sql
STABLE
AS $function$
  SELECT COALESCE(
    NULLIF(current_setting('request.jwt.claims', true), '')::jsonb,
    '{}'::jsonb
  )
$function$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.jwt() TO anon, authenticated, service_role;
SQL

stage_output="$(node scripts/opspilot-migration-profile.mjs stage opspilot-fresh)"
stage_root="$(printf '%s\n' "$stage_output" | sed -n '2p')"
if [[ -z "$stage_root" || ! -d "$stage_root/supabase/migrations" ]]; then
  echo "ERROR: Could not locate the isolated OpsPilot migration profile." >&2
  printf '%s\n' "$stage_output" >&2
  exit 1
fi

applied=0
for migration in "$stage_root"/supabase/migrations/*.sql; do
  [[ -f "$migration" ]] || continue
  printf 'Applying %s\n' "$(basename "$migration")"
  docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 < "$migration"
  applied=$((applied + 1))
done

if [[ "$applied" -ne 38 ]]; then
  echo "ERROR: Expected 38 OpsPilot migrations, applied $applied." >&2
  exit 1
fi

table_count="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d postgres -Atqc "
  SELECT count(*)
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relname LIKE 'ops_pilot_%';
")"
if [[ "$table_count" != "12" ]]; then
  echo "ERROR: Expected 12 OpsPilot tables after clean migration; found $table_count." >&2
  exit 1
fi

rls_violations="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d postgres -Atqc "
  SELECT count(*)
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relname LIKE 'ops_pilot_%'
    AND (NOT c.relrowsecurity OR NOT c.relforcerowsecurity);
")"
if [[ "$rls_violations" != "0" ]]; then
  echo "ERROR: $rls_violations OpsPilot tables lack RLS or FORCE RLS." >&2
  exit 1
fi

anon_privilege_violations="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d postgres -Atqc "
  SELECT count(*)
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relname LIKE 'ops_pilot_%'
    AND (
      has_table_privilege('anon', c.oid, 'SELECT')
      OR has_table_privilege('anon', c.oid, 'INSERT')
      OR has_table_privilege('anon', c.oid, 'UPDATE')
      OR has_table_privilege('anon', c.oid, 'DELETE')
    );
")"
if [[ "$anon_privilege_violations" != "0" ]]; then
  echo "ERROR: anon retains table privileges on $anon_privilege_violations OpsPilot tables." >&2
  exit 1
fi

echo "PASS: all 38 OpsPilot-only migrations apply to a fresh disposable PostgreSQL 17 database."
echo "PASS: all 12 OpsPilot tables have RLS + FORCE RLS; anon has no SELECT/INSERT/UPDATE/DELETE privileges."
 
docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
INSERT INTO auth.users (id, email, email_confirmed_at) VALUES
  ('10000000-0000-4000-8000-000000000001', 'owner@example.test', now()),
  ('10000000-0000-4000-8000-000000000002', 'manager@example.test', now()),
  ('10000000-0000-4000-8000-000000000003', 'viewer@example.test', now()),
  ('10000000-0000-4000-8000-000000000004', 'admin@example.test', now()),
  ('10000000-0000-4000-8000-000000000005', 'operator@example.test', now());
INSERT INTO public.ops_pilot_tenants (id, name, created_by, status)
VALUES ('20000000-0000-4000-8000-000000000001', 'Dual Approval Smoke', '10000000-0000-4000-8000-000000000001', 'active');
INSERT INTO public.ops_pilot_tenant_memberships (tenant_id, user_id, role) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'owner'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'manager'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003', 'viewer'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004', 'admin'),
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000005', 'operator');
INSERT INTO public.ops_pilot_approvals
  (id, owner_id, tenant_id, agent_id, action, payload_sha256, payload_ciphertext, status, expires_at)
VALUES
  ('30000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001',
   'opspilot', 'send_notification', repeat('a', 64),
   'v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAA.',
   'pending', now() + interval '1 hour'),
  ('30000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000001',
   '20000000-0000-4000-8000-000000000001',
   'opspilot', 'send_notification', repeat('b', 64),
   'v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAA.',
   'pending', now() + interval '1 hour');
DO $dual_approval$
DECLARE v_result jsonb; v_status text; v_signoffs integer; v_manager_invitation uuid; v_operator_invitation uuid;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
  v_result := public.ops_pilot_record_approval_signoff('30000000-0000-4000-8000-000000000001', 'approved');
  IF v_result->>'status' <> 'pending'
     OR (v_result->'signoffs'->>'owner_approved') <> 'true'
     OR (v_result->'signoffs'->>'manager_approved') <> 'false' THEN
    RAISE EXCEPTION 'First Owner sign-off must leave approval pending: %', v_result;
  END IF;
  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
  v_result := public.ops_pilot_record_approval_signoff('30000000-0000-4000-8000-000000000001', 'approved');
  IF v_result->>'status' <> 'approved'
     OR (v_result->'signoffs'->>'owner_approved') <> 'true'
     OR (v_result->'signoffs'->>'manager_approved') <> 'true' THEN
    RAISE EXCEPTION 'Second Manager sign-off must complete dual approval: %', v_result;
  END IF;
  SELECT status INTO v_status FROM public.ops_pilot_approvals WHERE id='30000000-0000-4000-8000-000000000001';
  SELECT count(*) INTO v_signoffs FROM public.ops_pilot_approval_signoffs WHERE approval_id='30000000-0000-4000-8000-000000000001';
  IF v_status <> 'approved' OR v_signoffs <> 2 THEN
    RAISE EXCEPTION 'Dual approval should record two signoffs and final approved status.';
  END IF;
  IF has_table_privilege('authenticated', 'public.ops_pilot_approvals', 'UPDATE')
     OR has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'status', 'UPDATE')
     OR has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'decided_at', 'UPDATE') THEN
    RAISE EXCEPTION 'Authenticated clients must not bypass the sign-off RPC through table or column-level UPDATE grants.';
  END IF;
  IF (SELECT count(*) FROM public.ops_pilot_audit_events
      WHERE approval_id='30000000-0000-4000-8000-000000000001'
        AND event_type='approval.signoff_recorded') <> 2 THEN
    RAISE EXCEPTION 'Each sign-off must create an audit event.';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
  BEGIN
    PERFORM public.ops_pilot_record_approval_signoff('30000000-0000-4000-8000-000000000002', 'approved');
    RAISE EXCEPTION 'Viewer unexpectedly signed off a pending approval.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  IF (SELECT status FROM public.ops_pilot_approvals
      WHERE id='30000000-0000-4000-8000-000000000002') <> 'pending' THEN
    RAISE EXCEPTION 'Unauthorized Viewer changed the approval state.';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
  v_manager_invitation := public.ops_pilot_create_tenant_invitation(
    '20000000-0000-4000-8000-000000000001',
    'new-manager@example.test', 'manager', repeat('d',64), now()+interval '1 day'
  );

  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
  BEGIN
    PERFORM public.ops_pilot_create_tenant_invitation(
      '20000000-0000-4000-8000-000000000001',
      'blocked-manager@example.test', 'manager', repeat('e',64), now()+interval '1 day'
    );
    RAISE EXCEPTION 'Admin unexpectedly invited a Manager.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  v_operator_invitation := public.ops_pilot_create_tenant_invitation(
    '20000000-0000-4000-8000-000000000001',
    'new-operator@example.test', 'operator', repeat('f',64), now()+interval '1 day'
  );
  BEGIN
    PERFORM public.ops_pilot_revoke_tenant_invitation(v_manager_invitation);
    RAISE EXCEPTION 'Admin unexpectedly revoked a Manager invitation.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
  IF NOT public.ops_pilot_revoke_tenant_invitation(v_manager_invitation) THEN
    RAISE EXCEPTION 'Owner could not revoke Manager invitation.';
  END IF;
  IF NOT public.ops_pilot_change_tenant_member_role(
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000003',
    'manager'
  ) THEN
    RAISE EXCEPTION 'Owner could not promote Viewer to Manager.';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
  BEGIN
    PERFORM public.ops_pilot_change_tenant_member_role(
      '20000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000005',
      'admin'
    );
    RAISE EXCEPTION 'Admin unexpectedly granted Admin role.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.ops_pilot_remove_tenant_member(
      '20000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000003'
    );
    RAISE EXCEPTION 'Admin unexpectedly removed Manager.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  PERFORM set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
  IF NOT public.ops_pilot_remove_tenant_member(
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000003'
  ) THEN
    RAISE EXCEPTION 'Owner could not remove Manager.';
  END IF;
  IF v_operator_invitation IS NULL THEN
    RAISE EXCEPTION 'Admin operator invitation was not created.';
  END IF;
END
$dual_approval$;
ROLLBACK;
SQL
echo "PASS: separate Owner and Manager approvals are both required and audited."
