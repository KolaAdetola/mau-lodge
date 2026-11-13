-- =====================================================================
-- Mau Lodge — initial schema
-- Money is always stored in kobo (₦1 = 100 kobo) as bigint.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Types ----------
create type booking_status as enum ('held', 'confirmed', 'refunded', 'expired', 'cancelled');
create type refund_status  as enum ('pending', 'processed', 'failed');
create type inspection_status as enum ('requested', 'confirmed', 'done', 'cancelled');

-- ---------- Admins ----------
create table admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

-- ---------- Sessions ----------
create table sessions (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null unique,            -- e.g. 2026/2027
  starts_on           date,
  ends_on             date,
  bookings_open       boolean not null default false,
  renewal_open_until  timestamptz,                     -- returning residents only until this time
  is_current          boolean not null default false,
  created_at          timestamptz not null default now()
);
create unique index one_current_session on sessions ((true)) where is_current;

create or replace function current_session_id() returns uuid
language sql stable as $$ select id from sessions where is_current limit 1; $$;

-- ---------- Rooms ----------
create table room_types (
  id          smallint primary key,                    -- 2, 3, 4 = capacity
  name        text not null,
  capacity    smallint not null check (capacity between 1 and 8),
  description text,
  sort        smallint not null default 0
);

create table rooms (
  id           uuid primary key default gen_random_uuid(),
  room_number  text not null unique,
  room_type_id smallint not null references room_types (id),
  floor        text,
  in_service   boolean not null default true,
  created_at   timestamptz not null default now()
);

create table addons (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  description text,
  active      boolean not null default true
);

-- One price per room type and per add-on, per session
create table prices (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references sessions (id) on delete cascade,
  room_type_id  smallint references room_types (id),
  addon_id      uuid references addons (id),
  amount_kobo   bigint not null check (amount_kobo > 0),
  updated_at    timestamptz not null default now(),
  updated_by    uuid references auth.users (id),
  check ((room_type_id is null) <> (addon_id is null)),
  unique (session_id, room_type_id),
  unique (session_id, addon_id)
);

-- ---------- People & bookings ----------
create table students (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null,
  email          text not null unique,
  phone          text not null,
  school         text,
  level          text,
  sponsor_name   text,
  sponsor_phone  text,
  created_at     timestamptz not null default now()
);

create table bookings (
  id                 uuid primary key default gen_random_uuid(),
  session_id         uuid not null references sessions (id),
  room_id            uuid not null references rooms (id),
  bed_number         smallint not null check (bed_number >= 1),
  student_id         uuid not null references students (id),
  status             booking_status not null default 'held',
  hold_expires_at    timestamptz,
  paystack_reference text unique,
  subtotal_kobo      bigint not null,
  fee_kobo           bigint not null,
  total_kobo         bigint not null,
  paid_at            timestamptz,
  created_at         timestamptz not null default now()
);
-- A bed can only have one live (held or confirmed) booking per session
create unique index one_live_booking_per_bed
  on bookings (session_id, room_id, bed_number)
  where status in ('held', 'confirmed');
create index bookings_room_session on bookings (room_id, session_id);

create table booking_addons (
  booking_id  uuid not null references bookings (id) on delete cascade,
  addon_id    uuid not null references addons (id),
  amount_kobo bigint not null,
  primary key (booking_id, addon_id)
);

create table refunds (
  id                 uuid primary key default gen_random_uuid(),
  booking_id         uuid not null references bookings (id),
  amount_kobo        bigint not null check (amount_kobo > 0),
  reason             text,
  paystack_refund_id text,
  status             refund_status not null default 'pending',
  created_by         uuid references auth.users (id),   -- null = automatic refund
  created_at         timestamptz not null default now()
);

create table inspections (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  phone        text not null,
  school       text,
  preferred_at timestamptz,
  status       inspection_status not null default 'requested',
  notes        text,
  created_at   timestamptz not null default now()
);

-- ---------- Site settings & content ----------
create table settings (
  key   text primary key,
  value jsonb not null
);

create table content (
  key        text primary key,            -- 'banner', 'faq', 'rules', ...
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table gallery (
  id         uuid primary key default gen_random_uuid(),
  url        text not null,
  caption    text,
  sort       int not null default 0,
  created_at timestamptz not null default now()
);

create table audit_log (
  id         bigserial primary key,
  actor      uuid references auth.users (id),
  action     text not null,
  entity     text,
  entity_id  text,
  details    jsonb,
  created_at timestamptz not null default now()
);

-- Tiny public table the site subscribes to via Realtime; bumped whenever bookings change
create table availability_ticks (
  id        smallint primary key default 1 check (id = 1),
  bumped_at timestamptz not null default now()
);
insert into availability_ticks default values;

create or replace function bump_availability() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update availability_ticks set bumped_at = now() where id = 1;
  return null;
end $$;

create trigger bookings_bump after insert or update or delete on bookings
  for each statement execute function bump_availability();

-- =====================================================================
-- Availability view (public): spaces left per room, current session
-- =====================================================================
create or replace view room_availability as
select
  r.id              as room_id,
  r.room_number,
  rt.id             as room_type_id,
  rt.name           as room_type,
  rt.capacity,
  coalesce(array_agg(b.bed_number order by b.bed_number)
           filter (where b.id is not null), '{}')       as taken_beds,
  rt.capacity - count(b.id)                             as spaces_left
from rooms r
join room_types rt on rt.id = r.room_type_id
left join bookings b
  on b.room_id = r.id
 and b.session_id = current_session_id()
 and (b.status = 'confirmed' or (b.status = 'held' and b.hold_expires_at > now()))
where r.in_service
group by r.id, r.room_number, rt.id, rt.name, rt.capacity;

-- =====================================================================
-- Fee calculation (student pays the Paystack fee)
-- Gross-up so Mau Lodge receives the full subtotal after Paystack's cut.
-- =====================================================================
create or replace function paystack_fee_for(p_subtotal bigint) returns bigint
language plpgsql stable as $$
declare
  cfg   jsonb := (select value from settings where key = 'paystack_fee');
  rate  numeric := (cfg->>'rate')::numeric;
  flat  bigint  := (cfg->>'flat_kobo')::bigint;
  waive bigint  := (cfg->>'flat_waived_below_kobo')::bigint;
  cap   bigint  := (cfg->>'cap_kobo')::bigint;
  total bigint;
  fee   bigint;
begin
  if p_subtotal < waive then flat := 0; end if;
  total := ceil((p_subtotal + flat) / (1 - rate));
  fee := total - p_subtotal;
  if fee > cap then fee := cap; end if;
  return fee;
end $$;

-- =====================================================================
-- create_hold: called only by the start-checkout Edge Function
-- Locks the room so two students can't grab the same bed.
-- =====================================================================
create or replace function create_hold(
  p_room_id   uuid,
  p_bed       smallint,
  p_student   jsonb,
  p_addon_ids uuid[] default '{}'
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
begin
  select * into v_session from sessions where is_current and bookings_open;
  if not found then raise exception 'BOOKINGS_CLOSED'; end if;

  select * into v_room from rooms where id = p_room_id and in_service for update;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;

  select capacity into v_capacity from room_types where id = v_room.room_type_id;
  if p_bed < 1 or p_bed > v_capacity then raise exception 'BAD_BED'; end if;

  -- Release this room's stale holds before checking
  update bookings set status = 'expired'
   where room_id = p_room_id and status = 'held' and hold_expires_at <= now();

  if exists (select 1 from bookings
              where session_id = v_session.id and room_id = p_room_id
                and bed_number = p_bed and status in ('held', 'confirmed')) then
    raise exception 'BED_TAKEN';
  end if;

  -- Upsert the student by email
  insert into students (full_name, email, phone, school, level, sponsor_name, sponsor_phone)
  values (p_student->>'full_name', lower(p_student->>'email'), p_student->>'phone',
          p_student->>'school', p_student->>'level', p_student->>'sponsor_name', p_student->>'sponsor_phone')
  on conflict (email) do update set
    full_name = excluded.full_name, phone = excluded.phone, school = excluded.school,
    level = excluded.level, sponsor_name = excluded.sponsor_name, sponsor_phone = excluded.sponsor_phone
  returning id into v_student;

  -- Prices come from the database, never the browser
  select amount_kobo into v_room_kobo from prices
   where session_id = v_session.id and room_type_id = v_room.room_type_id;
  if v_room_kobo is null then raise exception 'PRICE_NOT_SET'; end if;

  select coalesce(sum(p.amount_kobo), 0) into v_addons
    from prices p join addons a on a.id = p.addon_id
   where p.session_id = v_session.id and a.active and p.addon_id = any(p_addon_ids);

  v_fee := paystack_fee_for(v_room_kobo + v_addons);

  insert into bookings (session_id, room_id, bed_number, student_id, status, hold_expires_at,
                        subtotal_kobo, fee_kobo, total_kobo)
  values (v_session.id, p_room_id, p_bed, v_student, 'held', now() + make_interval(mins => v_hold_min),
          v_room_kobo + v_addons, v_fee, v_room_kobo + v_addons + v_fee)
  returning id into v_booking;

  insert into booking_addons (booking_id, addon_id, amount_kobo)
  select v_booking, p.addon_id, p.amount_kobo
    from prices p join addons a on a.id = p.addon_id
   where p.session_id = v_session.id and a.active and p.addon_id = any(p_addon_ids);

  return jsonb_build_object(
    'booking_id', v_booking,
    'room_number', v_room.room_number,
    'bed_number', p_bed,
    'email', lower(p_student->>'email'),
    'room_kobo', v_room_kobo,
    'addons_kobo', v_addons,
    'fee_kobo', v_fee,
    'total_kobo', v_room_kobo + v_addons + v_fee,
    'hold_expires_at', now() + make_interval(mins => v_hold_min)
  );
end $$;

-- =====================================================================
-- confirm_booking: called by the webhook / verify functions after
-- Paystack confirms payment. Returns a status string.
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

  -- Hold expired? Only confirm if nobody else has taken the bed since
  if exists (select 1 from bookings
              where id <> b.id and session_id = b.session_id and room_id = b.room_id
                and bed_number = b.bed_number and status in ('held', 'confirmed')
                and (status = 'confirmed' or hold_expires_at > now())) then
    update bookings set status = 'expired' where id = b.id;
    return 'bed_lost';
  end if;

  update bookings set status = 'confirmed', paid_at = p_paid_at, hold_expires_at = null where id = b.id;
  insert into audit_log (action, entity, entity_id, details)
  values ('booking_confirmed', 'booking', b.id::text, jsonb_build_object('reference', p_reference));
  return 'confirmed';
end $$;

-- Only Edge Functions (service role) may call these
revoke execute on function create_hold(uuid, smallint, jsonb, uuid[]) from public, anon, authenticated;
revoke execute on function confirm_booking(text, bigint, timestamptz) from public, anon, authenticated;

-- =====================================================================
-- Row-level security
-- =====================================================================
alter table admins             enable row level security;
alter table sessions           enable row level security;
alter table room_types         enable row level security;
alter table rooms              enable row level security;
alter table addons             enable row level security;
alter table prices             enable row level security;
alter table students           enable row level security;
alter table bookings           enable row level security;
alter table booking_addons     enable row level security;
alter table refunds            enable row level security;
alter table inspections        enable row level security;
alter table settings           enable row level security;
alter table content            enable row level security;
alter table gallery            enable row level security;
alter table audit_log          enable row level security;
alter table availability_ticks enable row level security;

-- Public can read what the website shows
create policy "public read" on sessions           for select using (true);
create policy "public read" on room_types         for select using (true);
create policy "public read" on rooms              for select using (in_service or is_admin());
create policy "public read" on addons             for select using (active or is_admin());
create policy "public read" on prices             for select using (true);
create policy "public read" on settings           for select using (true);
create policy "public read" on content            for select using (true);
create policy "public read" on gallery            for select using (true);
create policy "public read" on availability_ticks for select using (true);

-- Public can request an inspection, nothing else
create policy "public request" on inspections for insert with check (status = 'requested');

-- Admins (the caretaker) manage everything
create policy "admin all" on admins         for all using (is_admin()) with check (is_admin());
create policy "admin all" on sessions       for all using (is_admin()) with check (is_admin());
create policy "admin all" on room_types     for all using (is_admin()) with check (is_admin());
create policy "admin all" on rooms          for all using (is_admin()) with check (is_admin());
create policy "admin all" on addons         for all using (is_admin()) with check (is_admin());
create policy "admin all" on prices         for all using (is_admin()) with check (is_admin());
create policy "admin all" on students       for all using (is_admin()) with check (is_admin());
create policy "admin all" on bookings       for all using (is_admin()) with check (is_admin());
create policy "admin all" on booking_addons for all using (is_admin()) with check (is_admin());
create policy "admin read" on refunds       for select using (is_admin());
create policy "admin all" on inspections    for all using (is_admin()) with check (is_admin());
create policy "admin all" on settings       for all using (is_admin()) with check (is_admin());
create policy "admin all" on content        for all using (is_admin()) with check (is_admin());
create policy "admin all" on gallery        for all using (is_admin()) with check (is_admin());
create policy "admin read" on audit_log     for select using (is_admin());

grant select on room_availability to anon, authenticated;

-- Realtime: the site listens to this table and refetches availability
alter publication supabase_realtime add table availability_ticks;

-- =====================================================================
-- Audit trail for caretaker changes
-- =====================================================================
create or replace function audit_admin_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    insert into audit_log (actor, action, entity, entity_id, details)
    values (auth.uid(), lower(tg_op), tg_table_name,
            coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id'), (to_jsonb(new)->>'key')),
            jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new)));
  end if;
  return coalesce(new, old);
end $$;

create trigger audit after insert or update or delete on prices   for each row execute function audit_admin_change();
create trigger audit after insert or update or delete on rooms    for each row execute function audit_admin_change();
create trigger audit after update or delete on bookings           for each row execute function audit_admin_change();
create trigger audit after insert or update or delete on settings for each row execute function audit_admin_change();
create trigger audit after insert or update or delete on sessions for each row execute function audit_admin_change();

-- =====================================================================
-- Expire unpaid holds every minute (enable pg_cron in the dashboard first)
-- =====================================================================
create extension if not exists pg_cron;
select cron.schedule('expire-holds', '* * * * *',
  $$update public.bookings set status = 'expired' where status = 'held' and hold_expires_at <= now()$$);

-- =====================================================================
-- Seed data (edit to match Mau Lodge)
-- =====================================================================
insert into room_types (id, name, capacity, description, sort) values
  (2, 'Room of 2', 2, 'Fully furnished, shared by two.',   1),
  (3, 'Room of 3', 3, 'Fully furnished, shared by three.', 2),
  (4, 'Room of 4', 4, 'Fully furnished, shared by four.',  3);

insert into addons (name, description) values
  ('Laundry', 'Washed, dried and folded'),
  ('Food',    'Meal subscription');

-- Verify these against paystack.com/pricing before going live
insert into settings (key, value) values
  ('paystack_fee', '{"rate": 0.015, "flat_kobo": 10000, "flat_waived_below_kobo": 250000, "cap_kobo": 200000}'),
  ('hold',         '{"minutes": 15}'),
  ('contact',      '{"phones": ["08159823947", "08124739923"], "whatsapp": "2348159823947", "address": "67 Alhaji Ibrahim Suleiman Street, Ochacho Estate, Idu"}');

insert into sessions (name, bookings_open, is_current) values ('2026/2027', false, true);
