-- Run in the Supabase SQL Editor.
-- The "galley" bucket must already exist.

update storage.buckets
set public = false
where id = 'galley';

create table if not exists public.gallery_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.gallery_admins enable row level security;
revoke all on public.gallery_admins from anon;
grant select on public.gallery_admins to authenticated;

drop policy if exists "gallery_admins_read_own" on public.gallery_admins;
create policy "gallery_admins_read_own"
on public.gallery_admins for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "galley_public_read" on storage.objects;
drop policy if exists "galley_public_upload" on storage.objects;
drop policy if exists "galley_read_approved" on storage.objects;
drop policy if exists "galley_upload_pending" on storage.objects;
drop policy if exists "galley_upload_published" on storage.objects;
drop policy if exists "galley_admin_manage" on storage.objects;

create policy "galley_read_published"
on storage.objects for select
to public
using (
  bucket_id = 'galley'
  and (storage.foldername(name))[1] = 'memories'
  and (
    coalesce(array_length(storage.foldername(name), 1), 0) = 1
    or (storage.foldername(name))[2] in ('approved', 'pending')
  )
);

create policy "galley_upload_published"
on storage.objects for insert
to anon, authenticated
with check (
  bucket_id = 'galley'
  and (storage.foldername(name))[1] = 'memories'
  and (storage.foldername(name))[2] = 'approved'
  and (metadata->>'size')::bigint > 0
  and (metadata->>'size')::bigint <= 104857600
  and lower(metadata->>'mimetype') in (
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/quicktime',
    'video/webm'
  )
);

create policy "galley_admin_manage"
on storage.objects for all
to authenticated
using (
  bucket_id = 'galley'
  and exists (
    select 1
    from public.gallery_admins
    where user_id = (select auth.uid())
  )
)
with check (
  bucket_id = 'galley'
  and exists (
    select 1
    from public.gallery_admins
    where user_id = (select auth.uid())
  )
);
