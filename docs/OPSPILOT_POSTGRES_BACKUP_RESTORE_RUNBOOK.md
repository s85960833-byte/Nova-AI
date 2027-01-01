> **SUPERSEDED / HISTORICAL REFERENCE — reviewed 1 January 2027.** This document describes an earlier OpsPilot self-serve workspace, enterprise-platform, local-first, provider-integration, buyout, or build snapshot. It is **not** the current operating guide or release status for the public OpsPilot Official service. The current product is a custom AI-agent development service: the public Render website is a marketing/showcase only, with no public login, shared customer runtime, model inference, mailbox integration, or enquiry submission. Each commissioned customer agent is separately scoped, built, tested, and handed over with its source code. For current decisions use [the product decision](OPSPILOT_CUSTOM_AGENT_STUDIO_PRODUCT_DECISION.md), [the public release status](OPSPILOT_PUBLIC_RELEASE_STATUS.md), and [the customer-agent handoff template](OPSPILOT_CUSTOM_AGENT_HANDOFF_TEMPLATE.md). Do not follow legacy instructions here to enable public SaaS login, run old Supabase migrations, configure public Auth/SMTP/Gemini/Nylas integrations, or deploy the former workspace to the public Render service. Legacy code and historical records are retained for audit/reference; their presence does not mean those integrations are live or approved. For SBOM/licence documents, treat all inventories as build-specific historical evidence and regenerate/independently review the exact image/source package for each new customer delivery.
>
> ---
>
# OpsPilot PostgreSQL backup and restore runbook

**Status — 30 December 2026:** A disposable PostgreSQL 17 backup/restore rehearsal is included in CI. It applies the 38-migration OpsPilot fresh profile, creates a custom-format archive, restores it into a separate empty database, and compares synthetic Unicode/JSON data plus the 12-table RLS/FORCE-RLS inventory. This does **not** prove a backup or restore of the live Supabase Production project.

## Safety boundary

- Never write a database password, connection string, access token, API key, backup archive, or customer data into Git, a public artifact, a chat, or an unencrypted shared folder.
- Do not run a restore against the live Production project as a test. Restore only into a new, isolated project/database with explicit owner approval.
- Record the source project ref, backup timestamp, CLI version, archive hashes, restore target, migration ledger, row-count checks, and operator.
- A successful dump is not a successful restore. A successful disposable restore is not proof that the real Production backup is complete.

## Supabase CLI backup (owner-run)

Supabase's current CLI exports custom roles, schema, and data separately. The default schema dump excludes Supabase-managed schemas such as `auth` and `storage`; it does not include custom roles or data unless requested. Store these files encrypted outside the repository. See the official [Supabase CLI dump reference](https://supabase.com/docs/reference/cli/supabase-config) and [backup/restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore).

Run from a trusted machine after obtaining the database connection string from the project's Connect panel. Prefer the Session pooler connection string when direct IPv6 connectivity is unavailable. Do not put the password in shell history; use a protected secret manager or an interactive shell variable.

```bash
# Provide through a protected secret manager in the operator's environment.
: "$SUPABASE_DB_URL"
mkdir -p "$HOME/opspilot-secure-backups"
chmod 700 "$HOME/opspilot-secure-backups"
backup_dir="$HOME/opspilot-secure-backups/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -m 700 "$backup_dir"

supabase db dump --remote="$SUPABASE_DB_URL" -f "$backup_dir/roles.sql" --role-only
supabase db dump --remote="$SUPABASE_DB_URL" -f "$backup_dir/schema.sql"
supabase db dump --remote="$SUPABASE_DB_URL" -f "$backup_dir/data.sql" --use-copy --data-only \
  -x "storage.buckets_vectors" -x "storage.vector_indexes"

sha256sum "$backup_dir"/*.sql > "$backup_dir/SHA256SUMS"
```

Encrypt the directory/archive using the organisation's approved backup encryption and store an off-site copy with restricted access. Do not upload the archive as a public GitHub Actions artifact. Confirm storage object backups separately: database dumps include storage metadata, not the underlying Storage API object bytes. Realtime, Auth configuration/API keys, SMTP, Edge Functions, extensions, webhooks, network settings, and other project settings may require separate reconfiguration. Custom role passwords may need resetting.

## Isolated restore rehearsal (owner-run)

1. Create a new, isolated Supabase project or restore target. Never use the existing live Production project as a drill target.
2. Confirm PostgreSQL major-version compatibility and enable required extensions, webhooks, and other prerequisites.
3. Before restoring the schema, revoke target default privileges that would otherwise grant broader access to `anon` or `authenticated`:
```sql
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
```
4. Verify backup checksums, then restore all three files in a single transaction (use the new target connection string):
```bash
psql --single-transaction --variable ON_ERROR_STOP=1 \\
  --file "$backup_dir/roles.sql" \\
  --file "$backup_dir/schema.sql" \\
  --command 'SET session_replication_role = replica' \\
  --file "$backup_dir/data.sql" \\
  --dbname "$RESTORE_DB_URL"
```
5. Compare source and restored migration ledgers, table/index/policy inventories, row counts, application health, and a sign-in/restore test using synthetic accounts. Recreate Auth/SMTP, API keys, Edge Functions, Storage object bytes, Realtime publications, network settings, and other dashboard configuration as required.
6. Have the project owner review the evidence before considering the restore accepted.

**Important:** Supabase's CLI dump omits managed `auth` and `storage` schemas from its normal schema/data export. Do not assume user accounts or uploaded Storage files were cloned by those three dumps. Follow Supabase's managed-service migration guidance for any required Auth or Storage migration and validate it separately. Database dumps do not contain the project's encryption root key; projects using Vault/pgsodium require the documented key-handling procedure.

## CI rehearsal vs Production acceptance

CI file: `tests/opspilot-backup-restore-smoke.sh`.

It uses only a disposable local PostgreSQL 17 container and synthetic data. It checks archive creation, restore into a different database, row digest, table count, RLS/FORCE-RLS flags, and the dual-approval sign-off table. It never connects to Supabase or Render Production.

**Production backup/restore remains OPEN** until the owner provides a protected connection through an approved environment, runs the real backup, completes a separate isolated restore, and records evidence.