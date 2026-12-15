-- Keep the original per-user policies and verified Google identity requirement.
-- Legacy invite rows are retained, but no longer grant or limit workspace access.
create or replace function leadcrm_private.can_access_workspace(p_write boolean)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from leadcrm_private.google_identity())
$$;

-- Keep the existing RPC response shape so deployed clients can transition safely.
create or replace function public.leadcrm_access_status()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'state', case when leadcrm_private.can_access_workspace(false) then 'active' else 'uninvited' end,
    'trial_started_at', null, 'ends_at', null, 'is_admin', false
  )
$$;

revoke execute on function public.leadcrm_list_invites(), public.leadcrm_invite(text), public.leadcrm_extend_invite(text, timestamptz) from public, anon, authenticated;
