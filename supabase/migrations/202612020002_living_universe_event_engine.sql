-- Living Universe event registry and per-player discoveries.
-- Events are authored by the site owner through trusted database administration.
-- Browser clients can read published events and record only their own discoveries.

create table if not exists public.bt_world_events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text not null default '',
  world_key text not null default 'universe',
  event_kind text not null default 'anomaly'
    check (event_kind in ('anomaly','visitor','secret','community','seasonal','signal')),
  status text not null default 'draft'
    check (status in ('draft','scheduled','active','ended')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  payload jsonb not null default '{}'::jsonb
    check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bt_world_events_valid_window check (ends_at > starts_at)
);

create index if not exists bt_world_events_status_window_idx
  on public.bt_world_events(status, starts_at, ends_at);

create table if not exists public.bt_world_event_discoveries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.bt_world_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  discovery_key text not null,
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  discovered_at timestamptz not null default now(),
  unique (event_id, user_id, discovery_key)
);

create index if not exists bt_world_event_discoveries_user_idx
  on public.bt_world_event_discoveries(user_id, discovered_at desc);
create index if not exists bt_world_event_discoveries_event_idx
  on public.bt_world_event_discoveries(event_id);

alter table public.bt_world_events enable row level security;
alter table public.bt_world_event_discoveries enable row level security;

drop policy if exists "Members can read published living universe events" on public.bt_world_events;
create policy "Members can read published living universe events"
  on public.bt_world_events for select to authenticated
  using (status in ('scheduled','active','ended'));

drop policy if exists "Members can read their own living universe discoveries" on public.bt_world_event_discoveries;
create policy "Members can read their own living universe discoveries"
  on public.bt_world_event_discoveries for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Members can record their own active event discoveries" on public.bt_world_event_discoveries;
create policy "Members can record their own active event discoveries"
  on public.bt_world_event_discoveries for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.bt_world_events event
      where event.id = event_id
        and event.status = 'active'
        and event.starts_at <= now()
        and event.ends_at > now()
        and event.payload->'discoveries' @> jsonb_build_array(
          jsonb_build_object('key', bt_world_event_discoveries.discovery_key)
        )
    )
  );

grant select on public.bt_world_events to authenticated;
grant select, insert on public.bt_world_event_discoveries to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'bt_world_events'
  ) then
    alter publication supabase_realtime add table public.bt_world_events;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'bt_world_event_discoveries'
  ) then
    alter publication supabase_realtime add table public.bt_world_event_discoveries;
  end if;
end;
$$;
