-- =====================================================================
-- Mau Lodge — where each uploaded photo is shown
--
-- Until now every row in `gallery` was a homepage gallery photo. This adds
-- a placement so the caretaker can also manage:
--   * 'hero'  — the big carousel at the top of the homepage
--   * 'room'  — the photos on a room type's card (Room of 4, 3, 2),
--               with room_type_id saying which type
--   * 'gallery' — the "Have a look around" section (the default; existing
--                 photos stay here)
--
-- Files keep going to the same public "gallery" storage bucket.
-- Run once in the Supabase SQL editor. Safe to run again.
-- =====================================================================

alter table gallery
  add column if not exists placement text not null default 'gallery';
alter table gallery
  add column if not exists room_type_id smallint references room_types (id) on delete cascade;

alter table gallery drop constraint if exists gallery_placement_check;
alter table gallery add constraint gallery_placement_check check (
  (placement in ('gallery', 'hero') and room_type_id is null)
  or (placement = 'room' and room_type_id is not null)
);

create index if not exists gallery_placement_sort on gallery (placement, room_type_id, sort);
