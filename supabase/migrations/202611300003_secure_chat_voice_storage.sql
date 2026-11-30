-- Restrict chat voice uploads and playback to members of the room.
-- Existing object paths use: <room_id>/<user_id>/<filename>

drop policy if exists "Authenticated users can listen to chat voice messages" on storage.objects;
create policy "Room members can listen to chat voice messages"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-voice'
    and exists (
      select 1
      from public.room_members rm
      where rm.room_id::text = split_part(storage.objects.name, '/', 1)
        and rm.user_id = auth.uid()
    )
  );

drop policy if exists "Chat members can upload their own voice messages" on storage.objects;
create policy "Room members can upload their own voice messages"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-voice'
    and split_part(storage.objects.name, '/', 2) = auth.uid()::text
    and exists (
      select 1
      from public.room_members rm
      where rm.room_id::text = split_part(storage.objects.name, '/', 1)
        and rm.user_id = auth.uid()
    )
  );
