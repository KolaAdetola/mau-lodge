// Row shapes for the tables and views the site reads. Mirrors supabase/migrations/0001_init.sql.

export type RoomAvailability = {
  room_id: string;
  room_number: string;
  room_type_id: number;
  room_type: string;
  capacity: number;
  taken_beds: number[];
  /** Held for last semester's residents until the renewal deadline. Only they can book these. */
  reserved_beds: number[];
  spaces_left: number;
};

export type RoomType = {
  id: number;
  name: string;
  capacity: number;
  description: string | null;
  sort: number;
};

export type Addon = {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
};

export type Price = {
  id: string;
  session_id: string;
  room_type_id: number | null;
  addon_id: string | null;
  plan: Plan;
  amount_kobo: number;
  updated_at: string;
};

export type Session = {
  id: string;
  name: string;
  bookings_open: boolean;
  is_current: boolean;
  /** The semester being booked right now: 1 or 2. */
  current_semester: number;
  /** While this is in the future, last semester's residents have first refusal on their beds. */
  renewal_open_until: string | null;
};

export type Plan = "semester" | "year";

/** Price in kobo for each plan the caretaker has set. */
export type PlanPrices = Partial<Record<Plan, number>>;

export type Placement = "gallery" | "hero" | "room";

export type GalleryItem = {
  id: string;
  url: string;
  caption: string | null;
  sort: number;
  /** Where the photo shows: the homepage gallery, the hero carousel, or a room type's card. */
  placement: Placement;
  room_type_id: number | null;
};

/** A photo ready to render, whether uploaded or bundled with the site. */
export type Photo = { src: string; alt: string; caption: string | null };

/** Optional `content` row with key "location": extra facts for the location card. */
export type LocationContent = { to_campus?: string; shuttle?: string };
