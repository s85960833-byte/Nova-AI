#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
run_suffix="$(printenv GITHUB_RUN_ID || echo local)"
container="opspilot-backup-restore-$run_suffix"
source_db="opspilot_backup_source"
restore_db="opspilot_backup_restore"
stage_root=""
backup_dir="$(mktemp -d)"
backup_file="$backup_dir/opspilot-postgres17.dump"

cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
  if [[ -n "$stage_root" && -d "$stage_root" ]]; then rm -rf "$stage_root"; fi
  rm -rf "$backup_dir"
}
trap cleanup EXIT

command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker is required." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "ERROR: Node.js is required." >&2; exit 1; }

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
  echo "ERROR: Disposable PostgreSQL 17 did not become ready." >&2
  docker logs "$container" || true
  exit 1
fi

docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 <<'SQL'
DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
END
$roles$;
SQL

docker exec "$container" createdb -U postgres "$source_db"
docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d "$source_db" -v ON_ERROR_STOP=1 <<'SQL'
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz);
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $function$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
$function$;
CREATE OR REPLACE FUNCTION auth.jwt()
RETURNS jsonb LANGUAGE sql STABLE
AS $function$
  SELECT COALESCE(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
$function$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.jwt() TO anon, authenticated, service_role;
SQL

stage_output="$(node "$ROOT/scripts/opspilot-migration-profile.mjs" stage opspilot-fresh)"
stage_root="$(printf '%s\n' "$stage_output" | sed -n '2p')"
if [[ -z "$stage_root" || ! -d "$stage_root/supabase/migrations" ]]; then
  echo "ERROR: Could not locate the staged OpsPilot fresh-install profile." >&2
  printf '%s\n' "$stage_output" >&2
  exit 1
fi

applied=0
for migration in "$stage_root"/supabase/migrations/*.sql; do
  [[ -f "$migration" ]] || continue
  docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d "$source_db" -v ON_ERROR_STOP=1 < "$migration"
  applied=$((applied + 1))
done
if [[ "$applied" -ne 38 ]]; then
  echo "ERROR: Expected 38 OpsPilot migrations before backup; applied $applied." >&2
  exit 1
fi

docker exec -i "$container" psql -X -h 127.0.0.1 -U postgres -d "$source_db" -v ON_ERROR_STOP=1 <<'SQL'
CREATE TABLE public.opspilot_backup_restore_probe (
  id uuid PRIMARY KEY,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL
);
INSERT INTO public.opspilot_backup_restore_probe (id, payload, created_at) VALUES
  ('90000000-0000-4000-8000-000000000001', '{"label":"Hindi sample","text":"नमस्ते — सुरक्षित बैकअप"}', '2026-12-30T00:00:00Z'),
  ('90000000-0000-4000-8000-000000000002', '{"label":"English sample","text":"approval and incident history"}', '2026-12-30T00:01:00Z');
SQL

source_schema_check="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$source_db" -Atqc "
  SELECT count(*) || ':' || count(*) FILTER (WHERE c.relrowsecurity AND c.relforcerowsecurity)
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname LIKE 'ops_pilot_%';
")"
if [[ "$source_schema_check" != "12:12" ]]; then
  echo "ERROR: Pre-backup OpsPilot table/RLS check failed: $source_schema_check" >&2
  exit 1
fi

docker exec "$container" pg_dump -h 127.0.0.1 -U postgres --format=custom --dbname="$source_db" > "$backup_file"
if [[ ! -s "$backup_file" ]]; then
  echo "ERROR: pg_dump produced an empty archive." >&2
  exit 1
fi
backup_hash="$(sha256sum "$backup_file" | awk '{print $1}')"
docker exec "$container" createdb -U postgres "$restore_db"
docker exec -i "$container" pg_restore -h 127.0.0.1 -U postgres --exit-on-error --dbname="$restore_db" < "$backup_file"

source_data_check="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$source_db" -Atqc "
  SELECT count(*) || ':' || md5(string_agg(id::text || '|' || payload::text || '|' || created_at::text, E'\n' ORDER BY id))
  FROM public.opspilot_backup_restore_probe;
")"
restore_data_check="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$restore_db" -Atqc "
  SELECT count(*) || ':' || md5(string_agg(id::text || '|' || payload::text || '|' || created_at::text, E'\n' ORDER BY id))
  FROM public.opspilot_backup_restore_probe;
")"
if [[ "$source_data_check" != "$restore_data_check" || "$restore_data_check" != "2:"* ]]; then
  echo "ERROR: Restored probe data does not match the source database." >&2
  echo "source=$source_data_check restore=$restore_data_check" >&2
  exit 1
fi

restore_schema_check="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$restore_db" -Atqc "
  SELECT count(*) || ':' || count(*) FILTER (WHERE c.relrowsecurity AND c.relforcerowsecurity)
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname LIKE 'ops_pilot_%';
")"
if [[ "$restore_schema_check" != "$source_schema_check" ]]; then
  echo "ERROR: Restored schema or RLS/FORCE RLS inventory differs from the source." >&2
  echo "source=$source_schema_check restore=$restore_schema_check" >&2
  exit 1
fi

signoff_table="$(docker exec "$container" psql -X -h 127.0.0.1 -U postgres -d "$restore_db" -Atqc "SELECT to_regclass('public.ops_pilot_approval_signoffs') IS NOT NULL")"
if [[ "$signoff_table" != "t" ]]; then
  echo "ERROR: Restored database is missing ops_pilot_approval_signoffs." >&2
  exit 1
fi

echo "PASS: 38 OpsPilot migrations applied to disposable PostgreSQL 17 before backup."
echo "PASS: custom-format pg_dump archive created and restored into a separate empty database."
echo "PASS: restored synthetic data (including Hindi/Unicode JSON) matches source count and digest."
echo "PASS: all 12 OpsPilot tables and their RLS + FORCE-RLS flags survive restore."
echo "PASS: dual-approval sign-off table survives restore."
echo "BACKUP_SHA256=$backup_hash"
echo "NOTE: This is a disposable PostgreSQL engine rehearsal only; it is not a backup or restore of the live Supabase Production project."
