import { getPublicClient } from "./supabase/public";
import { DEFAULT_CONTACT, type Contact } from "./site";
import type { Addon, GalleryItem, LocationContent, Plan, PlanPrices, RoomAvailability, RoomType, Session } from "./types";

export type AddonWithPrice = Addon & { prices: PlanPrices };

export type HomeData = {
  /** "ok" = live data. "unconfigured" = .env.local missing. "error" = Supabase couldn't be reached. */
  state: "ok" | "unconfigured" | "error";
  session: Session | null;
  roomTypes: RoomType[];
  /** room_type_id -> price per bed in kobo, per plan */
  roomPrices: Record<number, PlanPrices>;
  addons: AddonWithPrice[];
  availability: RoomAvailability[];
  gallery: GalleryItem[];
  contact: Contact;
  holdMinutes: number;
  location: LocationContent;
  /** Announcement line for the top of the homepage, or null when switched off. */
  banner: string | null;
};

const EMPTY: Omit<HomeData, "state"> = {
  session: null,
  roomTypes: [],
  roomPrices: {},
  addons: [],
  availability: [],
  gallery: [],
  contact: DEFAULT_CONTACT,
  holdMinutes: 15,
  location: {},
  banner: null,
};

/** Everything the public pages need, fetched on the server with the anon key. */
export async function getHomeData(): Promise<HomeData> {
  const db = getPublicClient();
  if (!db) return { state: "unconfigured", ...EMPTY };

  try {
    const [sessionRes, typesRes, addonsRes, availRes, galleryRes, settingsRes, contentRes] = await Promise.all([
      db.from("sessions").select("id, name, bookings_open, is_current, current_semester, renewal_open_until").eq("is_current", true).maybeSingle(),
      db.from("room_types").select("id, name, capacity, description, sort"),
      db.from("addons").select("id, name, description, active").eq("active", true).order("name"),
      db.from("room_availability").select("*").order("room_number"),
      db.from("gallery").select("id, url, caption, sort").order("sort").order("created_at"),
      db.from("settings").select("key, value").in("key", ["contact", "hold"]),
      db.from("content").select("key, value").in("key", ["location", "banner"]),
    ]);

    const failed = [sessionRes, typesRes, addonsRes, availRes].find((r) => r.error);
    if (failed?.error) throw failed.error;

    const session = (sessionRes.data as Session | null) ?? null;

    const roomPrices: Record<number, PlanPrices> = {};
    const addonPrices: Record<string, PlanPrices> = {};
    if (session) {
      const { data: prices } = await db
        .from("prices")
        .select("room_type_id, addon_id, plan, amount_kobo")
        .eq("session_id", session.id);
      for (const p of prices ?? []) {
        const plan = p.plan as Plan;
        if (p.room_type_id != null) (roomPrices[p.room_type_id] ??= {})[plan] = Number(p.amount_kobo);
        if (p.addon_id != null) (addonPrices[p.addon_id] ??= {})[plan] = Number(p.amount_kobo);
      }
    }

    const settings = Object.fromEntries((settingsRes.data ?? []).map((s) => [s.key, s.value]));
    const content = Object.fromEntries((contentRes.data ?? []).map((c) => [c.key, c.value]));
    const contact = { ...DEFAULT_CONTACT, ...(settings.contact as Partial<Contact> | undefined) };

    return {
      state: "ok",
      session,
      roomTypes: ((typesRes.data ?? []) as RoomType[]).sort((a, b) => b.capacity - a.capacity),
      roomPrices,
      addons: ((addonsRes.data ?? []) as Addon[]).map((a) => ({ ...a, prices: addonPrices[a.id] ?? {} })),
      availability: (availRes.data ?? []) as RoomAvailability[],
      gallery: (galleryRes.data ?? []) as GalleryItem[],
      contact,
      holdMinutes: Number((settings.hold as { minutes?: number } | undefined)?.minutes ?? 15),
      location: (content.location as LocationContent | undefined) ?? {},
      banner: (() => {
        const b = content.banner as { text?: string; active?: boolean } | undefined;
        return b?.active && b.text?.trim() ? b.text.trim() : null;
      })(),
    };
  } catch (e) {
    console.error("getHomeData failed:", e);
    return { state: "error", ...EMPTY };
  }
}
