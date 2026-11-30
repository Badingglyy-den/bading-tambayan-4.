-- Tambayan Feedback Wall: public sticky notes, private reports, support votes.
create table if not exists public.site_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default 'Tambay' check (char_length(author_name) between 1 and 40),
  category text not null check (category in ('suggestion','question','bug','complaint')),
  title text not null check (char_length(title) between 3 and 90),
  message text not null check (char_length(message) between 5 and 1200),
  is_private boolean not null default false,
  status text not null default 'new' check (status in ('new','reviewing','planned','in_progress','resolved')),
  admin_reply text check (admin_reply is null or char_length(admin_reply) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists site_feedback_created_idx on public.site_feedback(created_at desc);
create index if not exists site_feedback_user_idx on public.site_feedback(user_id, created_at desc);
alter table public.site_feedback enable row level security;

drop policy if exists "Feedback visible to community and owner" on public.site_feedback;
create policy "Feedback visible to community and owner"
  on public.site_feedback for select to authenticated
  using (
    (not is_private)
    or user_id = auth.uid()
    or lower(coalesce(auth.jwt()->>'email','')) = 'glydelarat@gmail.com'
  );

drop policy if exists "Members can submit their own feedback" on public.site_feedback;
create policy "Members can submit their own feedback"
  on public.site_feedback for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Only site owner can moderate feedback" on public.site_feedback;
create policy "Only site owner can moderate feedback"
  on public.site_feedback for update to authenticated
  using (lower(coalesce(auth.jwt()->>'email','')) = 'glydelarat@gmail.com')
  with check (lower(coalesce(auth.jwt()->>'email','')) = 'glydelarat@gmail.com');

drop policy if exists "Authors or owner can remove feedback" on public.site_feedback;
create policy "Authors or owner can remove feedback"
  on public.site_feedback for delete to authenticated
  using (
    lower(coalesce(auth.jwt()->>'email','')) = 'glydelarat@gmail.com'
    or (user_id = auth.uid() and status = 'new')
  );

grant select, insert, update, delete on public.site_feedback to authenticated;

create table if not exists public.site_feedback_votes (
  feedback_id uuid not null references public.site_feedback(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (feedback_id, user_id)
);
create index if not exists site_feedback_votes_user_idx on public.site_feedback_votes(user_id);
alter table public.site_feedback_votes enable row level security;

drop policy if exists "Members can view votes on public feedback" on public.site_feedback_votes;
create policy "Members can view votes on public feedback"
  on public.site_feedback_votes for select to authenticated
  using (exists (
    select 1 from public.site_feedback f
    where f.id = feedback_id and not f.is_private
  ));

drop policy if exists "Members can support public feedback" on public.site_feedback_votes;
create policy "Members can support public feedback"
  on public.site_feedback_votes for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.site_feedback f
      where f.id = feedback_id and not f.is_private
    )
  );

drop policy if exists "Members can remove their own support vote" on public.site_feedback_votes;
create policy "Members can remove their own support vote"
  on public.site_feedback_votes for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, delete on public.site_feedback_votes to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'site_feedback'
  ) then
    alter publication supabase_realtime add table public.site_feedback;
  end if;
end;
$$;
