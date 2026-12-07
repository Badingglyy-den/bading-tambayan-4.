-- Main-account friends and public profile cards. Chatroom and Community identities remain separate.
alter table public.profiles add column if not exists discoverable boolean not null default true, add column if not exists allow_friend_requests boolean not null default true;
create table if not exists public.main_profile_cards (
 user_id uuid primary key references auth.users(id) on delete cascade,
 bio text not null default '', mood text not null default '', quote text not null default '',
 profile_style text not null default 'twilight',
 equipped_items jsonb not null default '{}'::jsonb, featured_showcase jsonb not null default '[]'::jsonb,
 profile_visibility text not null default 'public' check(profile_visibility in ('public','friends','private')),
 updated_at timestamptz not null default now()
);
create table if not exists public.main_friendships (
 id uuid primary key default gen_random_uuid(),
 requester_id uuid not null references auth.users(id) on delete cascade,
 addressee_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','accepted')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint main_friendships_not_self check(requester_id <> addressee_id)
);
create unique index if not exists main_friendships_one_pair_idx on public.main_friendships(least(requester_id,addressee_id),greatest(requester_id,addressee_id));
create index if not exists main_friendships_requester_idx on public.main_friendships(requester_id,status);
create index if not exists main_friendships_addressee_idx on public.main_friendships(addressee_id,status);
alter table public.main_profile_cards enable row level security;
alter table public.main_friendships enable row level security;
drop policy if exists "Members can read visible main profile cards" on public.main_profile_cards;
create policy "Members can read visible main profile cards" on public.main_profile_cards for select to authenticated using (
 user_id=(select auth.uid())
 or (profile_visibility='public')
 or (profile_visibility='friends' and exists(select 1 from public.main_friendships f where f.status='accepted' and ((f.requester_id=(select auth.uid()) and f.addressee_id=main_profile_cards.user_id) or (f.addressee_id=(select auth.uid()) and f.requester_id=main_profile_cards.user_id))))
);
drop policy if exists "Members create own main profile cards" on public.main_profile_cards;
create policy "Members create own main profile cards" on public.main_profile_cards for insert to authenticated with check(user_id=(select auth.uid()));
drop policy if exists "Members update own main profile cards" on public.main_profile_cards;
create policy "Members update own main profile cards" on public.main_profile_cards for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
drop policy if exists "Members read own friendship requests" on public.main_friendships;
create policy "Members read own friendship requests" on public.main_friendships for select to authenticated using(requester_id=(select auth.uid()) or addressee_id=(select auth.uid()));
drop policy if exists "Members send friend requests" on public.main_friendships;
create policy "Members send friend requests" on public.main_friendships for insert to authenticated with check(requester_id=(select auth.uid()) and status='pending' and exists(select 1 from public.profiles p where p.user_id=addressee_id and p.allow_friend_requests=true));
drop policy if exists "Recipients accept friend requests" on public.main_friendships;
create policy "Recipients accept friend requests" on public.main_friendships for update to authenticated using(addressee_id=(select auth.uid()) and status='pending') with check(addressee_id=(select auth.uid()) and status='accepted');
drop policy if exists "Members remove friendship requests or friends" on public.main_friendships;
create policy "Members remove friendship requests or friends" on public.main_friendships for delete to authenticated using(requester_id=(select auth.uid()) or addressee_id=(select auth.uid()));
grant select,insert,update on public.main_profile_cards to authenticated;
grant select,insert,update,delete on public.main_friendships to authenticated;
grant select,update on public.profiles to authenticated;
insert into public.main_profile_cards(user_id) select user_id from public.profiles on conflict(user_id) do nothing;


create or replace function public.guard_main_friendship_update()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
     or new.requester_id is distinct from old.requester_id
     or new.addressee_id is distinct from old.addressee_id
     or new.created_at is distinct from old.created_at
     or old.status <> 'pending'
     or new.status <> 'accepted' then
    raise exception 'Friend request participants are immutable; only the recipient may accept a pending request.';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_main_friendship_update() from public, anon, authenticated;
drop trigger if exists guard_main_friendship_update on public.main_friendships;
create trigger guard_main_friendship_update
before update on public.main_friendships
for each row execute function public.guard_main_friendship_update();

drop policy if exists "Members can read visible main profile cards" on public.main_profile_cards;
create policy "Members can read visible main profile cards"
on public.main_profile_cards for select to authenticated using (
 user_id=(select auth.uid())
 or profile_visibility='public'
 or (profile_visibility='friends' and exists(
   select 1 from public.main_friendships f where f.status='accepted'
   and ((f.requester_id=(select auth.uid()) and f.addressee_id=main_profile_cards.user_id)
     or (f.addressee_id=(select auth.uid()) and f.requester_id=main_profile_cards.user_id))
 ))
);

-- Copy only explicitly shareable main-profile fields from each owner's saved
-- progress row. Never publish the complete progress JSON or private game data.
update public.main_profile_cards c
set bio = left(coalesce(p.progress #>> '{profile,bio}',''),180),
    mood = left(coalesce(p.progress #>> '{profile,mood}',''),40),
    quote = left(coalesce(p.progress #>> '{profile,quote}',''),100),
    profile_style = case
      when p.progress #>> '{profile,profileStyle}' in ('twilight','rose','ocean','meadow','royal','cyber','celestial','academia','kawaii','holographic','tropical','zen')
      then p.progress #>> '{profile,profileStyle}' else 'twilight' end,
    equipped_items = case when jsonb_typeof(p.progress->'equippedItems')='object'
      then p.progress->'equippedItems' else '{}'::jsonb end,
    featured_showcase = case when jsonb_typeof(p.progress #> '{profile,featuredShowcase}')='array'
      then p.progress #> '{profile,featuredShowcase}' else '[]'::jsonb end,
    updated_at = now()
from public.player_progress p
where p.user_id=c.user_id;
