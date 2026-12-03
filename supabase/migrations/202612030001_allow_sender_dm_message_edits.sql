-- Allow authenticated DM participants to edit only their own message text.
-- Column-level UPDATE privilege prevents clients from changing sender_id,
-- conversation_id, reply_to, id, or created_at.
-- RLS ensures the message belongs to the authenticated sender and a
-- conversation in which that sender is a participant.

grant update (content) on public.dm_messages to authenticated;

create policy "DM senders can edit their own messages"
  on public.dm_messages
  for update
  to authenticated
  using (
    sender_id = auth.uid()
    and public.is_dm_participant(conversation_id)
  )
  with check (
    sender_id = auth.uid()
    and public.is_dm_participant(conversation_id)
  );
