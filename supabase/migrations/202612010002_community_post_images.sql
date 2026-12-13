-- Public Tambayan photo uploads.
-- Public read is intentional: posts are public and images appear in the public feed.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'community-post-images',
  'community-post-images',
  true,
  5242880,
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view community post images" on storage.objects;
create policy "Public can view community post images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'community-post-images');

drop policy if exists "Members upload their own community post images" on storage.objects;
create policy "Members upload their own community post images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'community-post-images'
    and split_part(name, '/', 1) = auth.uid()::text
  );

drop policy if exists "Members delete their own community post images" on storage.objects;
create policy "Members delete their own community post images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'community-post-images'
    and split_part(name, '/', 1) = auth.uid()::text
  );
