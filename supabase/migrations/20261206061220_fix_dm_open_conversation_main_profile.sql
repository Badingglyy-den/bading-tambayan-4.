-- Direct messages use main Bading Tambayan profiles, not the separate
-- Online Tambayan chat profile directory.
create or replace function public.open_direct_conversation(target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  me uuid := auth.uid();
  found_id uuid;
  new_id uuid;
begin
  if me is null then
    raise exception 'You must be signed in.';
  end if;

  if target_user_id is null or target_user_id = me then
    raise exception 'Choose another member.';
  end if;

  if not exists (
    select 1
      from public.profiles p
     where p.user_id = target_user_id
  ) then
    raise exception 'That member could not be found.';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(
      least(me::text, target_user_id::text) || ':' ||
      greatest(me::text, target_user_id::text), 0
    )
  );

  select c.id into found_id
    from public.dm_conversations c
   where exists (
     select 1 from public.dm_participants a
      where a.conversation_id = c.id and a.user_id = me
   )
     and exists (
     select 1 from public.dm_participants b
      where b.conversation_id = c.id and b.user_id = target_user_id
   )
     and (
       select count(*) from public.dm_participants x
        where x.conversation_id = c.id
     ) = 2
   limit 1;

  if found_id is not null then
    return found_id;
  end if;

  insert into public.dm_conversations default values
  returning id into new_id;

  insert into public.dm_participants (conversation_id, user_id)
  values (new_id, me), (new_id, target_user_id);

  return new_id;
end;
$$;

-- Only authenticated users may invoke the direct-conversation RPC.
revoke all on function public.open_direct_conversation(uuid) from public, anon;
grant execute on function public.open_direct_conversation(uuid) to authenticated;