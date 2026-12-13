-- Threaded replies for Public Tambayan comments.
alter table public.community_comments
  add column if not exists parent_comment_id bigint
  references public.community_comments(id) on delete cascade;

create index if not exists community_comments_parent_idx
  on public.community_comments(parent_comment_id)
  where parent_comment_id is not null;

-- A reply must belong to the same post as its parent and be written by a member.
drop policy if exists "Community members can add their own comments" on public.community_comments;
create policy "Community members can add their own comments"
  on public.community_comments
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.community_members m where m.user_id = auth.uid()
    )
    and (
      parent_comment_id is null
      or exists (
        select 1 from public.community_comments parent
        where parent.id = parent_comment_id
          and parent.post_id = community_comments.post_id
          and parent.parent_comment_id is null
      )
    )
  );

-- Top-level comments notify the post author; replies notify the parent comment author.
create or replace function public.bt_notify_community_comment()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare v_owner uuid;
begin
  if left(new.content, length('__BT_POLL_VOTE__:')) = '__BT_POLL_VOTE__:' then return new; end if;
  if new.parent_comment_id is not null then return new; end if;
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

create or replace function public.bt_notify_community_reply()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_parent_user uuid;
  v_parent_name text;
begin
  if new.parent_comment_id is null
     or left(new.content, length('__BT_POLL_VOTE__:')) = '__BT_POLL_VOTE__:' then
    return new;
  end if;
  select user_id, author_name into v_parent_user, v_parent_name
    from public.community_comments
    where id = new.parent_comment_id;
  if v_parent_user is null or v_parent_user = new.user_id then return new; end if;
  perform public.bt_create_notification(
    v_parent_user, new.user_id, new.author_name, 'community_reply',
    'community_post', new.post_id::text, 'Someone replied to your comment',
    coalesce(new.author_name,'Someone') || ' replied to your comment: ' || new.content,
    'https://badingglyy-den.github.io/bading-tambayan-4./?openPost=' ||
      new.post_id::text || '#community/public'
  );
  return new;
end;
$$;

drop trigger if exists bt_community_reply_notification on public.community_comments;
create trigger bt_community_reply_notification
  after insert on public.community_comments
  for each row execute function public.bt_notify_community_reply();

revoke all on function public.bt_notify_community_reply() from public, anon, authenticated;
