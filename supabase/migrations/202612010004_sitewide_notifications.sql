-- Site-wide in-app notifications for public community and feedback activity.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null default 'A tambay friend',
  type text not null,
  entity_type text not null,
  entity_id text not null,
  title text not null,
  body text not null default '',
  target_url text not null default 'https://badingglyy-den.github.io/bading-tambayan-4./',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_created_idx
  on public.notifications(recipient_id, created_at desc);
create index if not exists notifications_recipient_unread_idx
  on public.notifications(recipient_id) where read_at is null;
alter table public.notifications enable row level security;

drop policy if exists "Users can read their own notifications" on public.notifications;
create policy "Users can read their own notifications"
  on public.notifications for select to authenticated
  using (recipient_id = auth.uid());
drop policy if exists "Users can read notifications they triggered" on public.notifications;
create policy "Users can read notifications they triggered"
  on public.notifications for select to authenticated
  using (actor_id = auth.uid());
drop policy if exists "Users can mark their own notifications read" on public.notifications;
create policy "Users can mark their own notifications read"
  on public.notifications for update to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create or replace function public.bt_create_notification(
  p_recipient uuid, p_actor uuid, p_actor_name text, p_type text,
  p_entity_type text, p_entity_id text, p_title text, p_body text, p_url text
) returns void
language plpgsql security definer set search_path = public, auth
as $$
begin
  if p_recipient is null or p_recipient = p_actor then return; end if;
  insert into public.notifications(
    recipient_id, actor_id, actor_name, type, entity_type, entity_id,
    title, body, target_url
  ) values (
    p_recipient, p_actor, coalesce(nullif(p_actor_name,''),'A tambay friend'),
    p_type, p_entity_type, p_entity_id, p_title, left(coalesce(p_body,''),220),
    coalesce(p_url,'https://badingglyy-den.github.io/bading-tambayan-4./')
  );
end;
$$;

create or replace function public.bt_notify_community_comment()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_owner uuid;
  v_post_title text;
begin
  if left(new.content, length('__BT_POLL_VOTE__:')) = '__BT_POLL_VOTE__:' then return new; end if;
  select user_id into v_owner from public.community_posts where id = new.post_id;
  if v_owner is null or v_owner = new.user_id then return new; end if;
  perform public.bt_create_notification(
    v_owner, new.user_id, new.author_name, 'community_comment',
    'community_post', new.post_id::text, 'New comment on your post',
    coalesce(new.author_name,'Someone') || ' commented: ' || new.content,
    'https://badingglyy-den.github.io/bading-tambayan-4./?openPost=' ||
      new.post_id::text || '#community/public'
  );
  return new;
end;
$$;
drop trigger if exists bt_community_comment_notification on public.community_comments;
create trigger bt_community_comment_notification
  after insert on public.community_comments
  for each row execute function public.bt_notify_community_comment();

create or replace function public.bt_notify_community_reaction()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare v_owner uuid;
begin
  select user_id into v_owner from public.community_posts where id = new.post_id;
  if v_owner is null or v_owner = new.user_id then return new; end if;
  perform public.bt_create_notification(
    v_owner, new.user_id, 'A tambay friend', 'community_reaction',
    'community_post', new.post_id::text, 'Someone reacted to your post',
    'Your post received a ' || new.reaction || ' reaction.',
    'https://badingglyy-den.github.io/bading-tambayan-4./?openPost=' ||
      new.post_id::text || '#community/public'
  );
  return new;
end;
$$;
drop trigger if exists bt_community_reaction_notification on public.community_reactions;
create trigger bt_community_reaction_notification
  after insert on public.community_reactions
  for each row execute function public.bt_notify_community_reaction();

create or replace function public.bt_notify_feedback_insert()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare v_owner uuid;
begin
  select id into v_owner from auth.users
    where lower(email) = 'glydelarat@gmail.com' limit 1;
  if v_owner is null or v_owner = new.user_id then return new; end if;
  perform public.bt_create_notification(
    v_owner, new.user_id, new.author_name, 'feedback_new', 'feedback',
    new.id::text, case when new.is_private then 'New private feedback' else 'New feedback on the wall' end,
    case when new.is_private then 'A member sent you a private feedback note.'
      else new.author_name || ' pinned: ' || new.title end,
    'https://badingglyy-den.github.io/bading-tambayan-4./?openFeedback=' ||
      new.id::text || '#feedbackWall'
  );
  return new;
end;
$$;
drop trigger if exists bt_feedback_insert_notification on public.site_feedback;
create trigger bt_feedback_insert_notification
  after insert on public.site_feedback
  for each row execute function public.bt_notify_feedback_insert();

create or replace function public.bt_notify_feedback_update()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_actor uuid;
  v_body text;
begin
  if new.status is not distinct from old.status
     and new.admin_reply is not distinct from old.admin_reply then
    return new;
  end if;
  v_actor := auth.uid();
  if v_actor is null then
    select id into v_actor from auth.users
      where lower(email) = 'glydelarat@gmail.com' limit 1;
  end if;
  if new.admin_reply is distinct from old.admin_reply and new.admin_reply is not null then
    v_body := 'The Tambayan team replied: ' || new.admin_reply;
  else
    v_body := 'Your feedback status is now ' || replace(new.status,'_',' ') || '.';
  end if;
  perform public.bt_create_notification(
    new.user_id, v_actor, 'Tambayan Team', 'feedback_update', 'feedback',
    new.id::text || ':' || coalesce(new.updated_at::text,now()::text),
    'Your feedback has an update', v_body,
    'https://badingglyy-den.github.io/bading-tambayan-4./?openFeedback=' ||
      new.id::text || '#feedbackWall'
  );
  return new;
end;
$$;
drop trigger if exists bt_feedback_update_notification on public.site_feedback;
create trigger bt_feedback_update_notification
  after update of status, admin_reply on public.site_feedback
  for each row execute function public.bt_notify_feedback_update();

create or replace function public.bt_notify_feedback_vote()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_owner uuid;
  v_private boolean;
begin
  select user_id, is_private into v_owner, v_private
    from public.site_feedback where id = new.feedback_id;
  if v_private or v_owner is null or v_owner = new.user_id then return new; end if;
  perform public.bt_create_notification(
    v_owner, new.user_id, 'A tambay friend', 'feedback_vote',
    'feedback_vote', new.feedback_id::text || ':' || new.user_id::text,
    'Someone supported your feedback', 'Your feedback note received a new support vote.',
    'https://badingglyy-den.github.io/bading-tambayan-4./?openFeedback=' ||
      new.feedback_id::text || '#feedbackWall'
  );
  return new;
end;
$$;
drop trigger if exists bt_feedback_vote_notification on public.site_feedback_votes;
create trigger bt_feedback_vote_notification
  after insert on public.site_feedback_votes
  for each row execute function public.bt_notify_feedback_vote();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

-- Trigger helpers are not callable directly by browser clients.
revoke all on function public.bt_create_notification(uuid,uuid,text,text,text,text,text,text,text) from public, anon, authenticated;
revoke all on function public.bt_notify_community_comment() from public, anon, authenticated;
revoke all on function public.bt_notify_community_reaction() from public, anon, authenticated;
revoke all on function public.bt_notify_feedback_insert() from public, anon, authenticated;
revoke all on function public.bt_notify_feedback_update() from public, anon, authenticated;
revoke all on function public.bt_notify_feedback_vote() from public, anon, authenticated;
