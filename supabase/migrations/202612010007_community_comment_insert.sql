-- Allow signed-in community members to add comments and poll votes.
-- The authenticated user must be the comment author and must have an active
-- community_members row. Anonymous display names still use the real user_id.
alter table public.community_comments enable row level security;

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
  );

grant insert on public.community_comments to authenticated;
