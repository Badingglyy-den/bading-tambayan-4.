-- Allow members to delete their own Public Tambayan comments.
-- Also allow the author of a post to moderate comments on that post.
alter table public.community_comments enable row level security;

drop policy if exists "Comment authors and post authors can delete comments" on public.community_comments;
create policy "Comment authors and post authors can delete comments"
  on public.community_comments
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1
      from public.community_posts p
      where p.id = community_comments.post_id
        and p.user_id = auth.uid()
    )
  );

grant delete on public.community_comments to authenticated;
