begin;

create or replace function public.salespilot_list_members(p_tenant_id uuid)
returns table (
  user_id uuid,
  email text,
  full_name text,
  role text,
  joined_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not salespilot_private.is_member(p_tenant_id) then
    raise exception 'workspace membership required' using errcode = '42501';
  end if;

  return query
  select
    u.id,
    coalesce(u.email, ''),
    coalesce(u.raw_user_meta_data ->> 'full_name', ''),
    m.role,
    m.joined_at
  from public.salespilot_memberships m
  join auth.users u on u.id = m.user_id
  where m.tenant_id = p_tenant_id
  order by m.joined_at asc;
end;
$$;

revoke all on function public.salespilot_list_members(uuid) from public, anon;
grant execute on function public.salespilot_list_members(uuid) to authenticated;

commit;
