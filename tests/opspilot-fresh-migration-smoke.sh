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

if [[ "$applied" -ne 33 ]]; then
  echo "ERROR: Expected 33 OpsPilot migrations, applied $applied." >&2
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
if [[ "$table_count" != "11" ]]; then
  echo "ERROR: Expected 11 OpsPilot tables after clean migration; found $table_count." >&2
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

echo "PASS: all 33 OpsPilot-only migrations apply to a fresh disposable PostgreSQL 17 database."
echo "PASS: all 11 OpsPilot tables have RLS + FORCE RLS; anon has no SELECT/INSERT/UPDATE/DELETE privileges."
