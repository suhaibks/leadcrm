-- LeadCRM private CRM access: Google-bound invitations and manual trial extensions.
-- Deploy through Supabase migrations (atomic). Existing workspace rows are untouched.
create schema leadcrm_private;
revoke all on schema leadcrm_private from public, anon, authenticated;
grant usage on schema leadcrm_private to authenticated;

create table leadcrm_private.owner_account (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users (id) on delete restrict,
  google_subject text not null check (length(google_subject) > 0),
  email text not null
);
create table leadcrm_private.invites (
  email text primary key check (length(email) between 3 and 254 and email = lower(btrim(email))),
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  user_id uuid unique references auth.users (id) on delete cascade,
  google_subject text unique,
  trial_started_at timestamptz,
  ends_at timestamptz,
  constraint leadcrm_invite_binding check (
    (user_id is null and google_subject is null and trial_started_at is null and ends_at is null)
    or
    (user_id is not null and google_subject is not null and length(google_subject)>0 and trial_started_at is not null and ends_at is not null and ends_at > trial_started_at)
  )
);
revoke all on table leadcrm_private.owner_account, leadcrm_private.invites from public, anon, authenticated;
alter table leadcrm_private.owner_account enable row level security;
alter table leadcrm_private.invites enable row level security;

-- Fail closed if the intended initial owner no longer has exactly this verified Google identity.
do $bootstrap$
declare selected_count integer;
begin
  insert into leadcrm_private.owner_account (user_id, google_subject, email)
  select u.id, i.provider_id, lower(u.email)
  from auth.users u
  join auth.identities i on i.user_id = u.id and i.provider = 'google'
  where lower(u.email) = 'suhaibcoorg5@gmail.com'
    and u.email_confirmed_at is not null
    and i.identity_data->>'email_verified' = 'true'
    and lower(i.identity_data->>'email') = lower(u.email)
    and length(i.provider_id) > 0;
  get diagnostics selected_count = row_count;
  if selected_count <> 1 then
    raise exception 'LeadCRM admin bootstrap requires the verified Google account';
  end if;
end
$bootstrap$;

-- Called only by trusted restricted RPCs/RLS helper. Identity is server-managed.
create function leadcrm_private.google_identity()
returns table (user_id uuid, google_subject text, email text)
language sql stable security definer set search_path = ''
as $$
  select u.id, i.provider_id, lower(u.email)
  from auth.users u
  join auth.identities i on i.user_id = u.id and i.provider = 'google'
  where u.id = (select auth.uid())
    and (select auth.jwt())->>'is_anonymous' is distinct from 'true'
    and u.email_confirmed_at is not null
    and i.identity_data->>'email_verified' = 'true'
    and lower(i.identity_data->>'email') = lower(u.email)
    and length(i.provider_id) > 0
$$;

create function leadcrm_private.is_owner()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from leadcrm_private.google_identity() g
    join leadcrm_private.owner_account o using (user_id, google_subject, email)
  )
$$;

create function leadcrm_private.can_access_workspace(p_write boolean)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select leadcrm_private.is_owner()
  or exists (
    select 1 from leadcrm_private.google_identity() g
    join leadcrm_private.invites i using (user_id, google_subject, email)
    where i.trial_started_at is not null
      and (not p_write or i.ends_at > pg_catalog.statement_timestamp())
  )
$$;

create function leadcrm_private.normalize_email(p_email text)
returns text
language plpgsql immutable security invoker set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
begin
  if v_email is null or length(v_email) < 3 or length(v_email) > 254
      or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;
  return v_email;
end;
$$;

create function leadcrm_private.invite_json(p_invite leadcrm_private.invites, p_at timestamptz)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'email', p_invite.email,
    'state', case when p_invite.trial_started_at is null then 'pending' when p_invite.ends_at > p_at then 'active' else 'expired' end,
    'trial_started_at', p_invite.trial_started_at,
    'ends_at', p_invite.ends_at
  )
$$;

create function public.leadcrm_access_status()
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_identity record;
  v_invite leadcrm_private.invites%rowtype;
  v_now timestamptz;
begin
  if leadcrm_private.is_owner() then
    return jsonb_build_object('state','owner','trial_started_at',null,'ends_at',null,'is_admin',true);
  end if;
  select * into v_identity from leadcrm_private.google_identity();
  if not found then
    return jsonb_build_object('state','uninvited','trial_started_at',null,'ends_at',null,'is_admin',false);
  end if;
  select * into v_invite from leadcrm_private.invites i
    where i.email = v_identity.email
    and (i.user_id is null or (i.user_id = v_identity.user_id and i.google_subject = v_identity.google_subject))
    for update;
  if not found then
    return jsonb_build_object('state','uninvited','trial_started_at',null,'ends_at',null,'is_admin',false);
  end if;
  v_now := pg_catalog.clock_timestamp();
  if v_invite.user_id is null then
    update leadcrm_private.invites
      set user_id = v_identity.user_id, google_subject = v_identity.google_subject,
          trial_started_at = v_now, ends_at = v_now + interval '336 hours'
      where email = v_invite.email
      returning * into v_invite;
  end if;
  return jsonb_build_object(
    'state',case when v_invite.ends_at > v_now then 'active' else 'expired' end,
    'trial_started_at',v_invite.trial_started_at,
    'ends_at',v_invite.ends_at,
    'server_now',v_now,
    'is_admin',false
  );
end;
$$;

create function public.leadcrm_list_invites()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not leadcrm_private.is_owner() then
    raise exception 'Only the LeadCRM owner can view invites' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(leadcrm_private.invite_json(i, pg_catalog.statement_timestamp()) order by i.created_at desc, i.email), '[]'::jsonb)
    from leadcrm_private.invites i
  );
end;
$$;

create function public.leadcrm_invite(p_email text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_email text;
  v_invite leadcrm_private.invites%rowtype;
begin
  if not leadcrm_private.is_owner() then
    raise exception 'Only the LeadCRM owner can invite users' using errcode = '42501';
  end if;
  v_email := leadcrm_private.normalize_email(p_email);
  if exists (select 1 from leadcrm_private.owner_account o where o.email = v_email) then
    raise exception 'The owner already has access' using errcode = '22023';
  end if;
  insert into leadcrm_private.invites (email) values (v_email) on conflict (email) do nothing;
  select * into strict v_invite from leadcrm_private.invites i where i.email = v_email;
  return leadcrm_private.invite_json(v_invite, pg_catalog.clock_timestamp());
end;
$$;

create function public.leadcrm_extend_invite(p_email text, p_expected_ends_at timestamptz)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_email text;
  v_now timestamptz;
  v_invite leadcrm_private.invites%rowtype;
begin
  if not leadcrm_private.is_owner() then
    raise exception 'Only the LeadCRM owner can extend access' using errcode = '42501';
  end if;
  v_email := leadcrm_private.normalize_email(p_email);
  select * into v_invite from leadcrm_private.invites i where i.email = v_email for update;
  if not found or v_invite.trial_started_at is null then
    raise exception 'The invite must be claimed before it can be extended' using errcode = '22023';
  end if;
  if v_invite.ends_at is distinct from p_expected_ends_at then
    raise exception 'Access changed; reload the invite before extending' using errcode = '40001';
  end if;
  v_now := pg_catalog.clock_timestamp();
  update leadcrm_private.invites
    set ends_at = (((greatest(v_now, v_invite.ends_at) at time zone 'UTC') + interval '1 month') at time zone 'UTC')
    where email = v_invite.email
    returning * into v_invite;
  return leadcrm_private.invite_json(v_invite, v_now);
end;
$$;

revoke all on all functions in schema leadcrm_private from public, anon, authenticated;
grant execute on function leadcrm_private.can_access_workspace(boolean) to authenticated;
revoke all on function public.leadcrm_access_status(), public.leadcrm_list_invites(), public.leadcrm_invite(text), public.leadcrm_extend_invite(text, timestamptz) from public, anon, authenticated;
grant execute on function public.leadcrm_access_status(), public.leadcrm_list_invites(), public.leadcrm_invite(text), public.leadcrm_extend_invite(text, timestamptz) to authenticated;

-- Extra restrictive policies are ANDed with the original owner-only policies.
create policy leadcrm_trial_read on public.leadcrm_workspaces
  as restrictive for select to authenticated
  using ((select leadcrm_private.can_access_workspace(false)));
create policy leadcrm_trial_insert on public.leadcrm_workspaces
  as restrictive for insert to authenticated
  with check ((select leadcrm_private.can_access_workspace(true)));
create policy leadcrm_trial_update on public.leadcrm_workspaces
  as restrictive for update to authenticated
  using ((select leadcrm_private.can_access_workspace(true)))
  with check ((select leadcrm_private.can_access_workspace(true)));
