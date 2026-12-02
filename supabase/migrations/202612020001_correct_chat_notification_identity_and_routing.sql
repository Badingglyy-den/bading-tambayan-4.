-- Correct sender identity and exact-message routing for in-app chat notifications.
-- DMs use the main Tambayan profile; Online Tambayan messages use chat_profiles.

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
  if left(coalesce(new.content,''),9) = '[[PHOTO]]' then
    v_body := coalesce(v_sender,'A tambay friend') || ' sent a photo.';
  else
    v_body := coalesce(v_sender,'A tambay friend') || ': ' || left(coalesce(new.content,''),140);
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
        new.room_id::text || '&openMessage=' || new.id::text || '#community/online'
    );
  end loop;
  return new;
end;
$$;

create or replace function public.bt_notify_dm_message()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_member record;
  v_sender text;
  v_body text;
begin
  -- Private messages always identify people by their main Bading Tambayan profile.
  select coalesce(display_name,'Tambay') into v_sender
    from public.profiles where user_id = new.sender_id;
  if left(coalesce(new.content,''),9) = '[[PHOTO]]' then
    v_body := coalesce(v_sender,'A tambay friend') || ' sent a photo.';
  elsif left(coalesce(new.content,''),9) = '[[VOICE]]' then
    v_body := coalesce(v_sender,'A tambay friend') || ' sent a voice message.';
  else
    v_body := coalesce(v_sender,'A tambay friend') || ': ' || left(coalesce(new.content,''),140);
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
        new.conversation_id::text || '&openMessage=' || new.id::text || '#community/online'
    );
  end loop;
  return new;
end;
$$;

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
      new.room_id::text || '&openMessage=' || new.message_id::text || '#community/online'
  );
  return new;
end;
$$;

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
      v_conversation::text || '&openMessage=' || new.message_id::text || '#community/online'
  );
  return new;
end;
$$;

revoke all on function public.bt_notify_room_message() from public, anon, authenticated;
revoke all on function public.bt_notify_dm_message() from public, anon, authenticated;
revoke all on function public.bt_notify_chat_message_reaction() from public, anon, authenticated;
revoke all on function public.bt_notify_dm_message_reaction() from public, anon, authenticated;
