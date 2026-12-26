grant select (
  id,
  tenant_id,
  email,
  role,
  invited_by,
  created_at,
  expires_at,
  accepted_at,
  accepted_by,
  revoked_at
) on table public.ops_pilot_tenant_invitations to authenticated;
