create table public.leadcrm_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null constraint leadcrm_payload_object check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default statement_timestamp()
);
alter table public.leadcrm_workspaces enable row level security;
revoke all privileges on table public.leadcrm_workspaces from public, anon, authenticated;
grant select on table public.leadcrm_workspaces to authenticated;
grant insert (user_id, payload), update (payload) on table public.leadcrm_workspaces to authenticated;

create policy leadcrm_read_own on public.leadcrm_workspaces for select to authenticated
using ((select auth.uid()) = user_id and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true');
create policy leadcrm_insert_own on public.leadcrm_workspaces for insert to authenticated
with check ((select auth.uid()) = user_id and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true');
create policy leadcrm_update_own on public.leadcrm_workspaces for update to authenticated
using ((select auth.uid()) = user_id and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true')
with check ((select auth.uid()) = user_id and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true');

create schema if not exists private;
create function private.leadcrm_touch_workspace_updated_at()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := greatest(pg_catalog.clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;
revoke all privileges on function private.leadcrm_touch_workspace_updated_at() from public, anon, authenticated;
create trigger leadcrm_touch_workspace_updated_at
before update on public.leadcrm_workspaces
for each row execute function private.leadcrm_touch_workspace_updated_at();
