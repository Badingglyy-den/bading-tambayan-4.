-- Keep private-message inbox alerts aligned with the main Tambayan profile.
-- Online Tambayan room notifications continue to use chat_profiles.
create or replace function public.bt_notify_dm_message()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare
  v_member record;
  v_sender text;
  v_body text;
begin
  select coalesce(display_name,'Tambay') into v_sender
    from public.profiles where user_id = new.sender_id;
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
        new.conversation_id::text
    );
  end loop;
  return new;
end;
$$;
