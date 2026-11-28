-- Ejecutar en Supabase SQL Editor.
-- El bucket "galley" debe existir y estar configurado como Public.

update storage.buckets
set public = true
where id = 'galley';

drop policy if exists "galley_public_read" on storage.objects;
create policy "galley_public_read"
on storage.objects for select
to public
using (bucket_id = 'galley');

drop policy if exists "galley_public_upload" on storage.objects;
create policy "galley_public_upload"
on storage.objects for insert
to anon, authenticated
with check (
  bucket_id = 'galley'
  and (storage.foldername(name))[1] = 'memories'
  and lower(metadata->>'mimetype') in (
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/quicktime',
    'video/webm'
  )
);
