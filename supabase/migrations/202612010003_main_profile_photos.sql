-- Main Bading Tambayan profile photos for Private Messages.
-- Chatroom and community profile identities remain separate.
alter table public.profiles
  add column if not exists photo_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', true, 8388608, array['image/jpeg'])
on conflict (id) do update
set public = true,
    file_size_limit = 8388608,
    allowed_mime_types = array['image/jpeg'];

drop policy if exists "Public can view main profile photos" on storage.objects;
create policy "Public can view main profile photos"
  on storage.objects for select
  using (bucket_id = 'profile-photos');

drop policy if exists "Users can upload their main profile photo" on storage.objects;
create policy "Users can upload their main profile photo"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their main profile photo" on storage.objects;
create policy "Users can update their main profile photo"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their main profile photo" on storage.objects;
create policy "Users can delete their main profile photo"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
