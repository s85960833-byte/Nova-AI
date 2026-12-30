#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
container="opspilot-production-upgrade-${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}"
production_db="opspilot_production_upgrade"
stage_root=""

cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
  if [[ -n "$stage_root" && -d "$stage_root" ]]; then
    rm -rf "$stage_root"
  fi
}
trap cleanup EXIT

if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: Docker is required for the disposable Production-ledger upgrade rehearsal." >&2
  exit 1
fi
if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js is required for migration-profile staging." >&2
  exit 1
fi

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
SQL

docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE $production_db" >/dev/null

# Create only the minimal Supabase Auth contract needed for DDL. No real Auth
# service, credentials, users, or remote Supabase project are contacted.
docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -v ON_ERROR_STOP=1 <<'SQL'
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

stage_output="$(node "$ROOT/scripts/opspilot-migration-profile.mjs" stage production-ledger)"
stage_root="$(printf '%s\n' "$stage_output" | sed -n '2p')"
if [[ -z "$stage_root" || ! -d "$stage_root/supabase/migrations" ]]; then
  echo "ERROR: Could not locate the isolated Production-ledger migration profile." >&2
  printf '%s\n' "$stage_output" >&2
  exit 1
fi

baseline_applied=0
for migration in "$stage_root"/supabase/migrations/*.sql; do
  [[ -f "$migration" ]] || continue
  printf 'Applying Production-ledger baseline %s\n' "$(basename "$migration")"
  docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -v ON_ERROR_STOP=1 < "$migration"
  baseline_applied=$((baseline_applied + 1))
done
if [[ "$baseline_applied" -ne 35 ]]; then
  echo "ERROR: Expected the 35 recorded Production-ledger migrations; applied $baseline_applied." >&2
  exit 1
fi

baseline_tables="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -Atqc "
  SELECT count(*) FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname LIKE 'ops_pilot_%';
")"
if [[ "$baseline_tables" != "11" ]]; then
  echo "ERROR: Expected 11 OpsPilot tables in the Production-ledger baseline; found $baseline_tables." >&2
  exit 1
fi
if docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -Atqc "SELECT to_regclass('public.ops_pilot_approval_signoffs') IS NOT NULL"; then
  has_signoffs="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -Atqc "SELECT to_regclass('public.ops_pilot_approval_signoffs') IS NOT NULL")"
  if [[ "$has_signoffs" != "f" ]]; then
    echo "ERROR: Production-ledger baseline unexpectedly includes the Development-only sign-off table." >&2
    exit 1
  fi
fi

# These are the five logical migrations present in Development but absent from
# the recorded Production ledger. Apply them only to this disposable database.
missing_migrations=(
  "20261228095258_ops_pilot_owner_manager_dual_approval.sql"
  "20261228095913_ops_pilot_active_tenant_approval_insert_guard.sql"
  "20261228121500_ops_pilot_active_tenant_admin_rpcs.sql"
  "20261228130000_ops_pilot_private_admin_rpc_boundary.sql"
  "20261228133000_ops_pilot_approval_signoffs_approver_index.sql"
)
for name in "${missing_migrations[@]}"; do
  migration="$ROOT/supabase/migrations/$name"
  if [[ ! -s "$migration" ]]; then
    echo "ERROR: Missing Development-only migration source: $name" >&2
    exit 1
  fi
  printf 'Rehearsing Production gap migration %s\n' "$name"
  docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -v ON_ERROR_STOP=1 < "$migration"
done

final_tables="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -Atqc "
  SELECT count(*) FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname LIKE 'ops_pilot_%';
")"
if [[ "$final_tables" != "12" ]]; then
  echo "ERROR: Expected 12 OpsPilot tables after the staged upgrade; found $final_tables." >&2
  exit 1
fi

rls_violations="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -Atqc "
  SELECT count(*) FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname LIKE 'ops_pilot_%'
    AND (NOT c.relrowsecurity OR NOT c.relforcerowsecurity);
")"
if [[ "$rls_violations" != "0" ]]; then
  echo "ERROR: $rls_violations OpsPilot tables lack RLS or FORCE RLS after the staged upgrade." >&2
  exit 1
fi

anon_privilege_violations="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -Atqc "
  SELECT count(*) FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname LIKE 'ops_pilot_%'
    AND (
      has_table_privilege('anon', c.oid, 'SELECT')
      OR has_table_privilege('anon', c.oid, 'INSERT')
      OR has_table_privilege('anon', c.oid, 'UPDATE')
      OR has_table_privilege('anon', c.oid, 'DELETE')
    );
")"
if [[ "$anon_privilege_violations" != "0" ]]; then
  echo "ERROR: anon retains privileges on $anon_privilege_violations OpsPilot tables after the staged upgrade." >&2
  exit 1
fi

security_boundary_violations="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$production_db" -Atqc "
  SELECT CASE WHEN
    NOT has_schema_privilege('anon', 'private', 'USAGE')
    AND has_schema_privilege('authenticated', 'private', 'USAGE')
    AND NOT has_function_privilege('anon', 'public.ops_pilot_record_approval_signoff(uuid,text)', 'EXECUTE')
    AND has_function_privilege('authenticated', 'public.ops_pilot_record_approval_signoff(uuid,text)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'private.ops_pilot_record_approval_signoff(uuid,text)', 'EXECUTE')
    AND has_function_privilege('authenticated', 'private.ops_pilot_record_approval_signoff(uuid,text)', 'EXECUTE')
    AND NOT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.ops_pilot_record_approval_signoff(uuid,text)'::regprocedure)
    AND (SELECT prosecdef FROM pg_proc WHERE oid = 'private.ops_pilot_record_approval_signoff(uuid,text)'::regprocedure)
    AND NOT has_table_privilege('authenticated', 'public.ops_pilot_approvals', 'UPDATE')
    AND NOT has_column_privilege('authenticated', 'public.ops_pilot_approvals', 'status', 'UPDATE')
    AND has_table_privilege('authenticated', 'public.ops_pilot_approval_signoffs', 'SELECT')
    AND NOT has_table_privilege('authenticated', 'public.ops_pilot_approval_signoffs', 'INSERT')
    AND NOT has_table_privilege('authenticated', 'public.ops_pilot_approval_signoffs', 'UPDATE')
    AND to_regclass('public.ops_pilot_approval_signoffs_approver_id_idx') IS NOT NULL
  THEN 0 ELSE 1 END;
")"
if [[ "$security_boundary_violations" != "0" ]]; then
  echo "ERROR: The staged Production upgrade failed the private RPC, dual-approval grant, or sign-off index checks." >&2
  exit 1
fi

echo "PASS: Production-ledger schema rehearsal applied the 35 recorded Production migrations plus the five Development-only gap migrations on disposable PostgreSQL 17."
echo "PASS: OpsPilot table count moved from 11 to 12; all 12 tables retain RLS + FORCE RLS; anon has no OpsPilot table privileges."
echo "PASS: private SECURITY DEFINER implementations remain behind authenticated SECURITY INVOKER wrappers; clients cannot directly update approval outcomes."
echo "NOTE: This is a schema-level rehearsal with a synthetic empty database, not a backup/restore test or proof against live Production data."
