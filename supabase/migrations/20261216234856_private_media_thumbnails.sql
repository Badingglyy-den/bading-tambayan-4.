-- Allow conversation participants to create a small WebP preview
-- beside an existing private image without granting overwrite/delete access.
-- Original image objects and message rows are never modified by this migration.

create or replace function public.can_upload_private_media_thumbnail(
  p_bucket_id text,
  p_name text,
  p_user_id uuid
)
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog, public, storage
as $function$
declare
  v_original_name text;
  v_scope_id uuid;
  v_mime text;
begin
  if p_user_id is null
     or p_bucket_id not in ('dm-media', 'chat-photos')
     or right(p_name, length('.thumb.webp')) <> '.thumb.webp'
     or array_length(string_to_array(p_name, '/'), 1) <> 3 then
    return false;
  end if;

  v_original_name := left(p_name, length(p_name) - length('.thumb.webp'));

  select lower(coalesce(o.metadata->>'mimetype', ''))
    into v_mime
  from storage.objects o
  where o.bucket_id = p_bucket_id
    and o.name = v_original_name;

  if v_mime is null or v_mime not like 'image/%' or v_mime = 'image/gif' then
    return false;
  end if;

  begin
    v_scope_id := split_part(v_original_name, '/', 1)::uuid;
  exception when others then
    return false;
  end;

  if p_bucket_id = 'dm-media' then
    return public.is_dm_participant(v_scope_id);
  end if;

  return exists (
    select 1
    from public.room_members rm
    where rm.room_id = v_scope_id
      and rm.user_id = p_user_id
  );
end;
$function$;

revoke all on function public.can_upload_private_media_thumbnail(text, text, uuid) from public;
grant execute on function public.can_upload_private_media_thumbnail(text, text, uuid) to authenticated;

drop policy if exists "Participants can upload private media thumbnails" on storage.objects;
create policy "Participants can upload private media thumbnails"
on storage.objects
for insert
to authenticated
with check (
  bucket_id in ('dm-media', 'chat-photos')
  and public.can_upload_private_media_thumbnail(bucket_id, name, auth.uid())
);
