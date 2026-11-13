-- =====================================================================
-- Mau Lodge — gallery photo storage
-- Public bucket "gallery": anyone can view, only admins can upload,
-- replace or delete. No table changes.
-- Run this once in the Supabase SQL editor. Safe to run again.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery', 'gallery', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "gallery public read"  on storage.objects;
drop policy if exists "gallery admin insert" on storage.objects;
drop policy if exists "gallery admin update" on storage.objects;
drop policy if exists "gallery admin delete" on storage.objects;

create policy "gallery public read" on storage.objects
  for select using (bucket_id = 'gallery');

create policy "gallery admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'gallery' and public.is_admin());

create policy "gallery admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'gallery' and public.is_admin())
  with check (bucket_id = 'gallery' and public.is_admin());

create policy "gallery admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'gallery' and public.is_admin());
