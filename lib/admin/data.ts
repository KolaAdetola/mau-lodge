import type { SupabaseClient } from "@supabase/supabase-js";
import type { Plan, Session } from "@/lib/types";

export type AdminSession = Session & { starts_on: string | null; ends_on: string | null; created_at: string };

export async function getCurrentSession(db: SupabaseClient) {
  const { data } = await db.from("sessions").select("*").eq("is_current", true).maybeSingle();
  return data as AdminSession | null;
}

export type BedBooking = {
  id: string;
  room_id: string;
  bed_number: number;
  status: "held" | "confirmed";
  plan: Plan;
  semester: number;
  hold_expires_at: string | null;
  students: { full_name: string; phone: string } | null;
};

/** Live bookings (held or confirmed) that cover the semester being booked, keyed by "roomId:bed". */
export async function getOccupancy(db: SupabaseClient, session: AdminSession) {
  const { data, error } = await db
    .from("bookings")
    .select("id, room_id, bed_number, status, plan, semester, hold_expires_at, students(full_name, phone)")
    .eq("session_id", session.id)
    .in("status", ["held", "confirmed"]);
  const now = Date.now();
  const map = new Map<string, BedBooking>();
  for (const b of (data ?? []) as unknown as BedBooking[]) {
    const covers = b.plan === "year" || b.semester === session.current_semester;
    const live = b.status === "confirmed" || (b.hold_expires_at != null && new Date(b.hold_expires_at).getTime() > now);
    if (covers && live) map.set(`${b.room_id}:${b.bed_number}`, b);
  }
  return { map, error };
}

export const semesterName = (n: number) => (n === 2 ? "Second semester" : "First semester");
