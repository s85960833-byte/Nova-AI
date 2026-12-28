# OpsPilot Supabase migration-ledger reconciliation

**Decision: HOLD.** Do not run `supabase db push`, `supabase migration repair`, or direct SQL changes to the internal migration ledger against either shared environment until the local/remote comparison and schema diff are reviewed.

## Current read-only evidence

The Supabase migration-list API returned:

| Environment | Applied ledger rows | First observed entries | Last observed entries |
|---|---:|---|---|
| Development `ops-pilot-official` | 33 | `20261224140110 ops_pilot_shared_approvals_audit` | `20261227105633 ops_pilot_google_connections_force_rls` |
| Production `opspilot-production` | 35 | `20261227101518 20261223130000_nova_agent_studio_core` | `20261227105644 ops_pilot_google_connections_force_rls` |

This is not simply a one-row difference. Production's API-applied migration history uses generated `2026122710...` version timestamps for a number of entries while retaining the original migration filename in the recorded name; it also includes a Nova Agent Studio core baseline and a production-specific RLS/FK-index hardening migration.

The repository contains both:
- `20261227105633_ops_pilot_google_connections_force_rls.sql` — recorded by Development as version `20261227105633`.
- `20261227105644_ops_pilot_google_connections_force_rls.sql` — recorded by Production as version `20261227105644`.

Both statements perform the same idempotent `ALTER TABLE public.ops_pilot_google_connections FORCE ROW LEVEL SECURITY`. The second source file documents that it was added to represent Production's existing versioned operation. Keeping the duplicate SQL in source does **not** by itself normalize the full remote history: migration-list compares timestamps, and the other Production version IDs remain different.

## What has already been verified

- Both projects are `ACTIVE_HEALTHY`.
- All 11 OpsPilot public tables have RLS and FORCE RLS enabled in both projects.
- Role `anon` has no SELECT, INSERT, UPDATE or DELETE table privileges on those OpsPilot tables.
- Schema fingerprints match for 109 OpsPilot columns, 32 policies, 87 constraints, 5 triggers and 41 indexes.
- Fourteen OpsPilot routines were compared. The quota routine's raw hash difference is whitespace/formatting only; the executable statements are the same.
- Rollback-only PostgreSQL security and tenant-isolation suites passed in both environments, with no fixture rows left behind.

Matching schema fingerprints and passing regression tests do not prove that migration histories are interchangeable or that every repository migration can safely be replayed.

## Safe reconciliation procedure

1. Take and verify managed backups for both environments; perform the first rehearsal against disposable Supabase projects, never against Production.
2. Check out the exact PR #13 release commit and install a pinned, documented Supabase CLI version.
3. Run `supabase migration list --remote=<project-ref>` separately for Development and Production. Save the complete local/remote comparison output.
4. Run `supabase db diff --linked` (or the equivalent explicit remote target) separately against each environment and review the full generated SQL. Confirm any missing migration's effects are already present before deciding to repair its history.
5. Rehearse `supabase db push --dry-run --remote=<project-ref>` against each environment. A dry run that lists an unexpected baseline, duplicate, or destructive migration is a stop condition.
6. Where schema changes are already present and verified identical, use the supported `supabase migration repair <version> --status applied --remote=<project-ref>` command to reconcile the migration history only. This command changes migration metadata; it does not apply or revert the SQL.
7. Where a migration's actual schema change is missing, review and apply that migration through the supported CLI process in a staged environment first. Do not mark it applied as a substitute for executing it.
8. Repeat the migration list, schema diff, advisors, RLS privilege checks, and application regression suites after each approved reconciliation step. Keep separate evidence for Development and Production.

## Prohibited shortcuts

- Do not write directly to `supabase_migrations.schema_migrations` using SQL.
- Do not blindly apply all pending migrations to the shared Development or Production database.
- Do not assume that adding the `20261227105644` duplicate SQL file alone converges the different Production version timestamps.
- Do not repair a migration timestamp until its corresponding live schema effect is verified.
- Do not merge PR #13 or deploy Production based solely on matching table/policy/index counts.

## Official CLI references

- [Supabase migration list](https://supabase.com/docs/reference/cli/supabase-migration-list)
- [Supabase migration repair](https://supabase.com/docs/reference/cli/supabase-migration-repair)
- [Deploy database migrations](https://supabase.com/docs/guides/deployment/database-migrations)

**Current outcome:** schema-level security checks PASS; complete ledger reconciliation remains OPEN and requires a pinned CLI, backups, schema diffs, and an approved staging rehearsal.
