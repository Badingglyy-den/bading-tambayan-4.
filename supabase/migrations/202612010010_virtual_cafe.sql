-- Virtual Café: themed community tables, memberships, messages and notifications.
create table if not exists public.cafe_tables (
  id text primary key,
  title text not null,
  description text not null default '',
  icon text not null default '☕',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

insert into public.cafe_tables (id,title,description,icon,sort_order) values
  ('quiet-corner','The Quiet Corner','A softer table for gentle check-ins, calm thoughts and low-key company.','🪴',1),
  ('random-talk','Random Talk','For spontaneous conversations, funny stories and whatever is on your mind.','💬',2),
  ('late-night','Late-Night Thoughts','A cozy place for the thoughts that usually show up after dark.','🌙',3),
  ('study-work','Study & Work Café','Keep each other company while studying, working or getting things done.','📚',4),
  ('need-company','Need Company?','Drop in when you would rather not feel alone. A friendly hello is enough.','🫶',5)
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  icon = excluded.icon,
  sort_order = excluded.sort_order,
  is_active = true;

create table if not exists public.cafe_table_members (
  table_id text not null references public.cafe_tables(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (table_id,user_id)
);
create index if not exists cafe_table_members_active_idx
  on public.cafe_table_members(table_id,last_seen_at desc);

create table if not exists public.cafe_messages (
  id uuid primary key default gen_random_uuid(),
  table_id text not null references public.cafe_tables(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists cafe_messages_table_created_idx
  on public.cafe_messages(table_id,created_at desc);

alter table public.cafe_tables enable row level security;
alter table public.cafe_table_members enable row level security;
alter table public.cafe_messages enable row level security;

drop policy if exists "Authenticated users can view active cafe tables" on public.cafe_tables;
create policy "Authenticated users can view active cafe tables"
  on public.cafe_tables for select to authenticated using (is_active);

drop policy if exists "Authenticated users can view cafe presence" on public.cafe_table_members;
create policy "Authenticated users can view cafe presence"
  on public.cafe_table_members for select to authenticated using (true);
drop policy if exists "Users can join cafe tables as themselves" on public.cafe_table_members;
create policy "Users can join cafe tables as themselves"
  on public.cafe_table_members for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update their own cafe presence" on public.cafe_table_members;
create policy "Users can update their own cafe presence"
  on public.cafe_table_members for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can leave cafe tables" on public.cafe_table_members;
create policy "Users can leave cafe tables"
  on public.cafe_table_members for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Cafe members can read table messages" on public.cafe_messages;
create policy "Cafe members can read table messages"
  on public.cafe_messages for select to authenticated
  using (exists (
    select 1 from public.cafe_table_members m
    where m.table_id = cafe_messages.table_id and m.user_id = auth.uid()
  ));
drop policy if exists "Cafe members can send their own messages" on public.cafe_messages;
create policy "Cafe members can send their own messages"
  on public.cafe_messages for insert to authenticated
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.cafe_table_members m
      where m.table_id = cafe_messages.table_id and m.user_id = auth.uid()
    )
  );
drop policy if exists "Authors can delete their own cafe messages" on public.cafe_messages;
create policy "Authors can delete their own cafe messages"
  on public.cafe_messages for delete to authenticated using (auth.uid() = user_id);

grant select on public.cafe_tables to authenticated;
grant select,insert,update,delete on public.cafe_table_members to authenticated;
grant select,insert,delete on public.cafe_messages to authenticated;

create or replace function public.bt_notify_virtual_cafe_message()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_member record;
  v_sender text;
  v_table text;
begin
  select coalesce(display_name,'A tambay friend') into v_sender
    from public.chat_profiles where user_id = new.user_id;
  select coalesce(title,'Virtual Café') into v_table
    from public.cafe_tables where id = new.table_id;
  for v_member in
    select user_id from public.cafe_table_members
    where table_id = new.table_id and user_id <> new.user_id
      and last_seen_at > now() - interval '2 minutes'
  loop
    perform public.bt_create_notification(
      v_member.user_id,new.user_id,v_sender,'cafe_message',
      'cafe_message',new.id::text,'New message at ' || coalesce(v_table,'the Virtual Café'),
      coalesce(v_sender,'A tambay friend') || ': ' || left(new.content,140),
      'https://badingglyy-den.github.io/bading-tambayan-4./#hangout'
    );
  end loop;
  return new;
end;
$$;
drop trigger if exists bt_virtual_cafe_message_notification on public.cafe_messages;
create trigger bt_virtual_cafe_message_notification
  after insert on public.cafe_messages
  for each row execute function public.bt_notify_virtual_cafe_message();

revoke all on function public.bt_notify_virtual_cafe_message() from public,anon,authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'cafe_messages'
  ) then
    alter publication supabase_realtime add table public.cafe_messages;
  end if;
end;
$$;
