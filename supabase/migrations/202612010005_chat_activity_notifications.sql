-- Extend the notification inbox to Online Tambayan and private messages.
create or replace function public.bt_notify_room_message()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_member record;
  v_sender text;
  v_room text;
  v_body text;
begin
  select coalesce(display_name,'Tambay') into v_sender
    from public.chat_profiles where user_id = new.user_id;
  select coalesce(room_name,'Online Tambayan') into v_room
    from public.rooms where id = new.room_id;
  if left(new.content,9) = '[[PHOTO]]' then
    v_body := coalesce(v_sender,'A tambay friend') || ' sent a photo.';
  else
    v_body := coalesce(v_sender,'A tambay friend') || ': ' || left(new.content,140);
  end if;
  for v_member in
    select user_id from public.room_members
    where room_id = new.room_id and user_id <> new.user_id
  loop
    perform public.bt_create_notification(
      v_member.user_id, new.user_id, v_sender, 'chat_message',
      'chat_message', new.id::text, 'New message in ' || coalesce(v_room,'Online Tambayan'),
      v_body,
      'https://badingglyy-den.github.io/bading-tambayan-4./?openRoom=' ||
        new.room_id::text || '#community/online'
    );
  end loop;
  return new;
end;
$$;
drop trigger if exists bt_room_message_notification on public.messages;
create trigger bt_room_message_notification
  after insert on public.messages
  for each row execute function public.bt_notify_room_message();

create or replace function public.bt_notify_dm_message()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_member record;
  v_sender text;
  v_body text;
begin
  select coalesce(display_name,'Tambay') into v_sender
    from public.chat_profiles where user_id = new.sender_id;
  if left(new.content,9) = '[[PHOTO]]' then
    v_body := coalesce(v_sender,'A tambay friend') || ' sent a photo.';
  elsif left(new.content,9) = '[[VOICE]]' then
    v_body := coalesce(v_sender,'A tambay friend') || ' sent a voice message.';
  else
    v_body := coalesce(v_sender,'A tambay friend') || ': ' || left(new.content,140);
  end if;
  for v_member in
    select user_id from public.dm_participants
    where conversation_id = new.conversation_id and user_id <> new.sender_id
  loop
    perform public.bt_create_notification(
      v_member.user_id, new.sender_id, v_sender, 'dm_message',
      'dm_message', new.id::text, 'Private message from ' || coalesce(v_sender,'A tambay friend'),
      v_body,
      'https://badingglyy-den.github.io/bading-tambayan-4./?openDm=' ||
        new.conversation_id::text || '#community/online'
    );
  end loop;
  return new;
end;
$$;
drop trigger if exists bt_dm_message_notification on public.dm_messages;
create trigger bt_dm_message_notification
  after insert on public.dm_messages
  for each row execute function public.bt_notify_dm_message();

create or replace function public.bt_notify_room_join()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_member record;
  v_sender text;
  v_room text;
begin
  select coalesce(display_name,'A tambay friend') into v_sender
    from public.chat_profiles where user_id = new.user_id;
  select coalesce(room_name,'Online Tambayan') into v_room
    from public.rooms where id = new.room_id;
  for v_member in
    select user_id from public.room_members
    where room_id = new.room_id and user_id <> new.user_id
  loop
    perform public.bt_create_notification(
      v_member.user_id, new.user_id, v_sender, 'room_join',
      'room', new.room_id::text, 'A new member joined ' || coalesce(v_room,'the room'),
      coalesce(v_sender,'A tambay friend') || ' joined your chatroom.',
      'https://badingglyy-den.github.io/bading-tambayan-4./?openRoom=' ||
        new.room_id::text || '#community/online'
    );
  end loop;
  return new;
end;
$$;
drop trigger if exists bt_room_join_notification on public.room_members;
create trigger bt_room_join_notification
  after insert on public.room_members
  for each row execute function public.bt_notify_room_join();

create or replace function public.bt_notify_chat_message_reaction()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare v_owner uuid;
begin
  select user_id into v_owner from public.messages where id = new.message_id;
  if v_owner is null or v_owner = new.user_id then return new; end if;
  perform public.bt_create_notification(
    v_owner, new.user_id, 'A tambay friend', 'chat_reaction',
    'chat_message', new.message_id::text, 'Someone reacted to your chat message',
    'Your message received a ' || new.emoji || ' reaction.',
    'https://badingglyy-den.github.io/bading-tambayan-4./?openRoom=' ||
      new.room_id::text || '#community/online'
  );
  return new;
end;
$$;
drop trigger if exists bt_chat_message_reaction_notification on public.chat_message_reactions;
create trigger bt_chat_message_reaction_notification
  after insert on public.chat_message_reactions
  for each row execute function public.bt_notify_chat_message_reaction();

create or replace function public.bt_notify_dm_message_reaction()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_owner uuid;
  v_conversation uuid;
begin
  select sender_id, conversation_id into v_owner, v_conversation
    from public.dm_messages where id = new.message_id;
  if v_owner is null or v_owner = new.user_id then return new; end if;
  perform public.bt_create_notification(
    v_owner, new.user_id, 'A tambay friend', 'dm_reaction',
    'dm_message', new.message_id::text, 'Someone reacted to your private message',
    'Your message received a ' || new.emoji || ' reaction.',
    'https://badingglyy-den.github.io/bading-tambayan-4./?openDm=' ||
      v_conversation::text || '#community/online'
  );
  return new;
end;
$$;
drop trigger if exists bt_dm_message_reaction_notification on public.dm_message_reactions;
create trigger bt_dm_message_reaction_notification
  after insert on public.dm_message_reactions
  for each row execute function public.bt_notify_dm_message_reaction();

-- These helpers are intended to be invoked only by database triggers.
revoke all on function public.bt_notify_room_message() from public, anon, authenticated;
revoke all on function public.bt_notify_dm_message() from public, anon, authenticated;
revoke all on function public.bt_notify_room_join() from public, anon, authenticated;
revoke all on function public.bt_notify_chat_message_reaction() from public, anon, authenticated;
revoke all on function public.bt_notify_dm_message_reaction() from public, anon, authenticated;
