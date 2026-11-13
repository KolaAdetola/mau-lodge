-- =====================================================================
-- Mau Lodge — semester and full-year billing
--
-- * A session (e.g. 2026/2027) has two semesters. `sessions.current_semester`
--   is the semester students are booking for right now.
-- * Every room type and add-on has two prices per session: one per semester
--   and one for the full year. The caretaker sets both.
-- * A booking is for one plan: 'semester' (the current semester only) or
--   'year' (both semesters; only on offer during semester 1). Add-ons follow
--   the same plan as the bed.
-- * First refusal: while `sessions.renewal_open_until` is in the future, a
--   bed whose resident lived there last semester is reserved for him. Only
--   his email can book it. After the deadline it opens to everyone.
--
-- Existing prices become the per-semester price. Existing bookings become
-- semester-1, single-semester bookings.
--
-- Run once in the Supabase SQL editor. Safe to run again.
-- =====================================================================

do $$ begin
  create type billing_plan as enum ('semester', 'year');
exception when duplicate_object then null;
end $$;

-- ---------- Sessions: which semester is being booked ----------
alter table sessions
  add column if not exists current_semester smallint not null default 1 check (current_semester in (1, 2));

-- ---------- Prices: one per plan ----------
alter table prices
  add column if not exists plan billing_plan not null default 'semester';

do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.prices'::regclass and contype = 'u' loop
    execute format('alter table public.prices drop constraint %I', c.conname);
  end loop;
end $$;

alter table prices add constraint prices_room_plan_key  unique (session_id, room_type_id, plan);
alter table prices add constraint prices_addon_plan_key unique (session_id, addon_id, plan);

-- ---------- Bookings: plan and starting semester ----------
alter table bookings
  add column if not exists plan billing_plan not null default 'semester';
alter table bookings
  add column if not exists semester smallint not null default 1 check (semester in (1, 2));

-- A bed can have one live booking per semester. (A full-year booking is stored
-- with semester = 1; create_hold also blocks it from clashing with semester 2.)
drop index if exists one_live_booking_per_bed;
create unique index one_live_booking_per_bed
  on bookings (session_id, room_id, bed_number, semester)
  where status in ('held', 'confirmed');

-- ---------- First refusal ----------
-- Beds reserved for last semester's residents, while the renewal window is open.
-- "Last semester" is semester 1 of this session when booking semester 2,
-- or semester 2 of the previous session when booking semester 1.
create or replace function reserved_beds()
returns table (room_id uuid, bed_number smallint, student_id uuid)
language sql stable security definer set search_path = public as $$
  with cur as (
    select id, current_semester, renewal_open_until, created_at
      from sessions where is_current limit 1
  ), prev as (
    select
      case when cur.current_semester = 2 then cur.id
           else (select s.id from sessions s
                  where s.created_at < cur.created_at
                  order by s.created_at desc limit 1)
      end as session_id,
      case when cur.current_semester = 2 then 1 else 2 end as semester
    from cur
    where cur.renewal_open_until > now()
  )
  select b.room_id, b.bed_number, b.student_id
    from prev
    join bookings b on b.session_id = prev.session_id
   where b.status = 'confirmed'
     and (b.plan = 'year' or b.semester = prev.semester);
$$;

-- ---------- Availability view: now per semester, with reserved beds ----------
drop view if exists room_availability;
create view room_availability as
with cur as (
  select id, current_semester from sessions where is_current limit 1
), taken as (
  select b.room_id, b.bed_number
    from bookings b
    join cur on b.session_id = cur.id
   where (b.plan = 'year' or b.semester = cur.current_semester)
     and (b.status = 'confirmed' or (b.status = 'held' and b.hold_expires_at > now()))
), reserved as (
  select r.room_id, r.bed_number
    from reserved_beds() r
   where not exists (select 1 from taken t where t.room_id = r.room_id and t.bed_number = r.bed_number)
)
select
  r.id              as room_id,
  r.room_number,
  rt.id             as room_type_id,
  rt.name           as room_type,
  rt.capacity,
  coalesce((select array_agg(t.bed_number order by t.bed_number)
              from taken t where t.room_id = r.id), '{}')     as taken_beds,
  rt.capacity
    - (select count(*) from taken t    where t.room_id = r.id)
    - (select count(*) from reserved x where x.room_id = r.id) as spaces_left,
  coalesce((select array_agg(x.bed_number order by x.bed_number)
              from reserved x where x.room_id = r.id), '{}')  as reserved_beds
from rooms r
join room_types rt on rt.id = r.room_type_id
where r.in_service;

grant select on room_availability to anon, authenticated;

-- The site should also refresh when the caretaker changes the semester or the renewal deadline
drop trigger if exists sessions_bump on sessions;
create trigger sessions_bump after update on sessions
  for each statement execute function bump_availability();

-- =====================================================================
-- create_hold: now takes the plan. Replaces the 4-argument version.
-- =====================================================================
drop function if exists create_hold(uuid, smallint, jsonb, uuid[]);

create or replace function create_hold(
  p_room_id   uuid,
  p_bed       smallint,
  p_student   jsonb,
  p_addon_ids uuid[] default '{}',
  p_plan      billing_plan default 'semester'
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_session   sessions%rowtype;
  v_room      rooms%rowtype;
  v_capacity  smallint;
  v_student   uuid;
  v_room_kobo bigint;
  v_addons    bigint := 0;
  v_fee       bigint;
  v_hold_min  int := coalesce((select (value->>'minutes')::int from settings where key = 'hold'), 15);
  v_booking   uuid;
  v_email     text := lower(p_student->>'email');
begin
  select * into v_session from sessions where is_current and bookings_open;
  if not found then raise exception 'BOOKINGS_CLOSED'; end if;

  -- A full year can only be bought at the start of the year
  if p_plan = 'year' and v_session.current_semester <> 1 then
    raise exception 'YEAR_NOT_AVAILABLE';
  end if;

  select * into v_room from rooms where id = p_room_id and in_service for update;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;

  select capacity into v_capacity from room_types where id = v_room.room_type_id;
  if p_bed < 1 or p_bed > v_capacity then raise exception 'BAD_BED'; end if;

  -- Release this room's stale holds before checking
  update bookings set status = 'expired'
   where room_id = p_room_id and status = 'held' and hold_expires_at <= now();

  -- Taken for the semester being booked?
  if exists (select 1 from bookings
              where session_id = v_session.id and room_id = p_room_id
                and bed_number = p_bed and status in ('held', 'confirmed')
                and (plan = 'year' or semester = v_session.current_semester)) then
    raise exception 'BED_TAKEN';
  end if;

  -- Reserved for last semester's resident? Only his email may book it.
  if exists (select 1 from reserved_beds() r
               join students s on s.id = r.student_id
              where r.room_id = p_room_id and r.bed_number = p_bed
                and s.email <> v_email) then
    raise exception 'BED_RESERVED';
  end if;

  -- Upsert the student by email
  insert into students (full_name, email, phone, school, level, sponsor_name, sponsor_phone)
  values (p_student->>'full_name', v_email, p_student->>'phone',
          p_student->>'school', p_student->>'level', p_student->>'sponsor_name', p_student->>'sponsor_phone')
  on conflict (email) do update set
    full_name = excluded.full_name, phone = excluded.phone, school = excluded.school,
    level = excluded.level, sponsor_name = excluded.sponsor_name, sponsor_phone = excluded.sponsor_phone
  returning id into v_student;

  -- Prices come from the database, never the browser
  select amount_kobo into v_room_kobo from prices
   where session_id = v_session.id and room_type_id = v_room.room_type_id and plan = p_plan;
  if v_room_kobo is null then raise exception 'PRICE_NOT_SET'; end if;

  select coalesce(sum(p.amount_kobo), 0) into v_addons
    from prices p join addons a on a.id = p.addon_id
   where p.session_id = v_session.id and p.plan = p_plan
     and a.active and p.addon_id = any(p_addon_ids);

  v_fee := paystack_fee_for(v_room_kobo + v_addons);

  insert into bookings (session_id, room_id, bed_number, student_id, status, hold_expires_at,
                        subtotal_kobo, fee_kobo, total_kobo, plan, semester)
  values (v_session.id, p_room_id, p_bed, v_student, 'held', now() + make_interval(mins => v_hold_min),
          v_room_kobo + v_addons, v_fee, v_room_kobo + v_addons + v_fee, p_plan, v_session.current_semester)
  returning id into v_booking;

  insert into booking_addons (booking_id, addon_id, amount_kobo)
  select v_booking, p.addon_id, p.amount_kobo
    from prices p join addons a on a.id = p.addon_id
   where p.session_id = v_session.id and p.plan = p_plan
     and a.active and p.addon_id = any(p_addon_ids);

  return jsonb_build_object(
    'booking_id', v_booking,
    'room_number', v_room.room_number,
    'bed_number', p_bed,
    'email', v_email,
    'plan', p_plan,
    'semester', v_session.current_semester,
    'session_name', v_session.name,
    'room_kobo', v_room_kobo,
    'addons_kobo', v_addons,
    'fee_kobo', v_fee,
    'total_kobo', v_room_kobo + v_addons + v_fee,
    'hold_expires_at', now() + make_interval(mins => v_hold_min)
  );
end $$;

revoke execute on function create_hold(uuid, smallint, jsonb, uuid[], billing_plan) from public, anon, authenticated;
grant  execute on function create_hold(uuid, smallint, jsonb, uuid[], billing_plan) to service_role;

-- =====================================================================
-- confirm_booking: same as before, but two bookings on one bed only clash
-- when they cover the same semester. (Without this, a resident renewing
-- his own bed for semester 2 would be refunded as "bed lost".)
-- =====================================================================
create or replace function confirm_booking(p_reference text, p_amount_kobo bigint, p_paid_at timestamptz)
returns text
language plpgsql security definer set search_path = public as $$
declare
  b bookings%rowtype;
begin
  select * into b from bookings where paystack_reference = p_reference for update;
  if not found then return 'not_found'; end if;
  if b.status = 'confirmed' then return 'already_confirmed'; end if;
  if b.status in ('refunded', 'cancelled') then return 'not_payable'; end if;
  if p_amount_kobo <> b.total_kobo then return 'amount_mismatch'; end if;

  -- Lock the room, then clear stale holds on this bed
  perform 1 from rooms where id = b.room_id for update;
  update bookings set status = 'expired'
   where id <> b.id and room_id = b.room_id and session_id = b.session_id
     and bed_number = b.bed_number and status = 'held' and hold_expires_at <= now();

  -- Hold expired? Only confirm if nobody else has taken the bed for the same semester since
  if exists (select 1 from bookings o
              where o.id <> b.id and o.session_id = b.session_id and o.room_id = b.room_id
                and o.bed_number = b.bed_number and o.status in ('held', 'confirmed')
                and (o.status = 'confirmed' or o.hold_expires_at > now())
                and (o.plan = 'year' or b.plan = 'year' or o.semester = b.semester)) then
    update bookings set status = 'expired' where id = b.id;
    return 'bed_lost';
  end if;

  update bookings set status = 'confirmed', paid_at = p_paid_at, hold_expires_at = null where id = b.id;
  insert into audit_log (action, entity, entity_id, details)
  values ('booking_confirmed', 'booking', b.id::text, jsonb_build_object('reference', p_reference));
  return 'confirmed';
end $$;
