-- Store the exact approval proposal encrypted so the owner can review
-- the same content represented by payload_sha256 before deciding.
alter table public.ops_pilot_approvals
  add column if not exists payload_ciphertext text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'ops_pilot_approvals_payload_ciphertext_format_check'
      and conrelid = 'public.ops_pilot_approvals'::regclass
  ) then
    alter table public.ops_pilot_approvals
      add constraint ops_pilot_approvals_payload_ciphertext_format_check
      check (
        payload_ciphertext is null
        or payload_ciphertext ~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$'
      );
  end if;
end $$;

comment on column public.ops_pilot_approvals.payload_ciphertext is
  'AES-256-GCM encrypted approval content; decrypt only in the authenticated server path for the owning user. NULL indicates a legacy record created before encrypted payload storage.';
