-- Fix the reply insert policy's correlated parent-comment reference.
-- The previous policy accidentally compared parent.id to parent.parent_comment_id,
-- which prevented anonymous replies from satisfying the reply-specific policy.
drop policy if exists "Community members can add their own comments" on public.community_comments;

create policy "Community members can add their own comments"
  on public.community_comments
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.community_members m
      where m.user_id = auth.uid()
    )
    and (
      community_comments.parent_comment_id is null
      or exists (
        select 1
        from public.community_comments parent
        where parent.id = community_comments.parent_comment_id
          and parent.post_id = community_comments.post_id
          and parent.parent_comment_id is null
      )
    )
  );

grant insert on public.community_comments to authenticated;
