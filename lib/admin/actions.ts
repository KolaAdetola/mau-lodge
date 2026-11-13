"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callFunction } from "@/lib/functions";
import { fromLagosInput } from "@/lib/format";
import { formatNaira, nairaToKobo } from "@/lib/money";
import { getServerClient } from "@/lib/supabase/server";
import { adminClient, done, explain, fail, type ActionState } from "./auth";

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** Public pages cache their data for up to a minute; refresh them straight away after a change. */
function refresh(...adminPaths: string[]) {
  revalidatePath("/");
  revalidatePath("/admin", "layout");
  adminPaths.forEach((p) => revalidatePath(p));
}

// ---------------------------------------------------------------- Auth
export async function signIn(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = text(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return fail("Enter your email and password.");

  const db = await getServerClient();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    return fail(
      error.message.toLowerCase().includes("invalid")
        ? "That email or password is wrong. Check them and try again."
        : `Couldn’t sign you in. ${error.message}`,
    );
  }
  redirect("/admin");
}

export async function signOut() {
  const db = await getServerClient();
  await db.auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------- Rooms
export async function saveRoom(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;

  const id = text(fd, "id");
  const room_number = text(fd, "room_number");
  const room_type_id = Number(text(fd, "room_type_id"));
  const floor = text(fd, "floor") || null;
  if (!room_number) return fail("Enter a room number, like A1.");
  if (!Number.isInteger(room_type_id) || room_type_id < 1) return fail("Choose a room type.");

  if (id) {
    const in_service = fd.get("in_service") === "on";
    const { error } = await ctx.db.from("rooms").update({ room_number, room_type_id, floor, in_service }).eq("id", id);
    if (error) return fail(explain(error, "Couldn’t save the room."));
    refresh();
    return done(in_service ? "Room saved." : "Room saved and marked out of service. It’s hidden from the website.");
  }

  const { error } = await ctx.db.from("rooms").insert({ room_number, room_type_id, floor });
  if (error) return fail(explain(error, "Couldn’t add the room."));
  refresh();
  return done(`Room ${room_number} added.`);
}

// ---------------------------------------------------------------- Residents
export async function moveResident(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;

  const bookingId = text(fd, "booking_id");
  const [roomId, bedText] = text(fd, "target").split(":");
  const bed = Number(bedText);
  if (!roomId || !Number.isInteger(bed)) return fail("Choose the bed to move the resident to.");

  const { data: booking } = await ctx.db
    .from("bookings")
    .select("id, session_id, plan, semester, status")
    .eq("id", bookingId)
    .maybeSingle();
  if (!booking) return fail("That booking no longer exists. Go back and refresh.");
  if (booking.status !== "confirmed") return fail("Only a paid booking can be moved.");

  const { data: room } = await ctx.db.from("rooms").select("room_number, room_types(capacity)").eq("id", roomId).maybeSingle();
  const capacity = (room?.room_types as unknown as { capacity: number } | null)?.capacity ?? 0;
  if (!room || bed < 1 || bed > capacity) return fail("That bed doesn’t exist.");

  // The target must be free for every semester this booking covers.
  const { data: others } = await ctx.db
    .from("bookings")
    .select("id, plan, semester, status, hold_expires_at")
    .eq("session_id", booking.session_id)
    .eq("room_id", roomId)
    .eq("bed_number", bed)
    .in("status", ["held", "confirmed"])
    .neq("id", bookingId);
  const clash = (others ?? []).some(
    (o) =>
      (o.status === "confirmed" || (o.hold_expires_at && new Date(o.hold_expires_at).getTime() > Date.now())) &&
      (o.plan === "year" || booking.plan === "year" || o.semester === booking.semester),
  );
  if (clash) return fail("That bed has just been taken. Choose another one.");

  const { error } = await ctx.db.from("bookings").update({ room_id: roomId, bed_number: bed }).eq("id", bookingId);
  if (error) return fail(explain(error, "Couldn’t move the resident."));
  refresh();
  return done(`Moved to Bed ${bed}, Room ${room.room_number}.`);
}

export async function refundBooking(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;

  const booking_id = text(fd, "booking_id");
  const reason = text(fd, "reason");
  const amountText = text(fd, "amount");
  if (reason.length < 3) return fail("Give a short reason for the refund. It’s kept in the records.");

  let amount_kobo: number | undefined;
  if (amountText) {
    const kobo = nairaToKobo(amountText);
    if (!kobo) return fail("Enter the amount in naira, like 50000, or leave it empty to refund everything.");
    amount_kobo = kobo;
  }

  const {
    data: { session },
  } = await ctx.db.auth.getSession();
  if (!session) return fail("Your session has ended. Sign in again to continue.");

  // The refund itself runs in the admin-refund Edge Function, which holds the Paystack key.
  const res = await callFunction<{ ok: boolean; full?: boolean }>(
    "admin-refund",
    { booking_id, amount_kobo, reason },
    session.access_token,
  );
  if (!res.ok) {
    return fail(
      res.status === 401 || res.status === 403
        ? "The refund service refused this login. Sign out, sign in again and retry."
        : res.error,
    );
  }
  refresh();
  return done(
    res.data.full === false
      ? `Partial refund of ${formatNaira(amount_kobo)} sent to Paystack. The resident keeps the bed.`
      : "Full refund sent to Paystack. The bed is free again.",
  );
}

// ---------------------------------------------------------------- Pricing
export async function savePrice(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;

  const sessionId = text(fd, "session_id");
  const kind = text(fd, "kind"); // "room" | "addon"
  const id = text(fd, "id");
  const column = kind === "room" ? "room_type_id" : "addon_id";
  const target = kind === "room" ? Number(id) : id;

  for (const plan of ["semester", "year"] as const) {
    const raw = text(fd, plan);
    if (!raw) {
      // Empty box = no price for this period.
      const { error } = await ctx.db.from("prices").delete().eq("session_id", sessionId).eq(column, target).eq("plan", plan);
      if (error) return fail(explain(error, "Couldn’t clear the price."));
      continue;
    }
    const kobo = nairaToKobo(raw);
    if (!kobo) return fail(`Enter the ${plan === "year" ? "full-year" : "semester"} price in naira, like 250000.`);
    const { error } = await ctx.db.from("prices").upsert(
      { session_id: sessionId, [column]: target, plan, amount_kobo: kobo, updated_at: new Date().toISOString(), updated_by: ctx.user.id },
      { onConflict: `session_id,${column},plan` },
    );
    if (error) return fail(explain(error, "Couldn’t save the price."));
  }
  refresh();
  return done("Prices saved.");
}

// ---------------------------------------------------------------- Sessions
export async function createSession(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;

  const name = text(fd, "name");
  if (!name) return fail("Enter a session name, like 2027/2028.");
  const { error } = await ctx.db.from("sessions").insert({
    name,
    starts_on: text(fd, "starts_on") || null,
    ends_on: text(fd, "ends_on") || null,
  });
  if (error) return fail(explain(error, "Couldn’t create the session."));
  refresh();
  return done(`Session ${name} created. Set its prices, then make it current when you’re ready.`);
}

export async function updateSessionSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;

  const id = text(fd, "id");
  const intent = text(fd, "intent");

  if (intent === "make_current") {
    // Only one session can be current, so switch the old one off first.
    const { error: offError } = await ctx.db.from("sessions").update({ is_current: false }).eq("is_current", true);
    if (offError) return fail(explain(offError, "Couldn’t switch sessions."));
    const { error } = await ctx.db.from("sessions").update({ is_current: true, bookings_open: false, current_semester: 1 }).eq("id", id);
    if (error) return fail(explain(error, "The old session was switched off but the new one couldn’t be made current. Try again now."));
    refresh();
    return done("This is now the current session. Bookings are closed until you open them.");
  }

  if (intent === "open" || intent === "close") {
    const { error } = await ctx.db.from("sessions").update({ bookings_open: intent === "open" }).eq("id", id);
    if (error) return fail(explain(error, "Couldn’t change bookings."));
    refresh();
    return done(intent === "open" ? "Bookings are open." : "Bookings are closed.");
  }

  if (intent === "term") {
    const semester = Number(text(fd, "current_semester"));
    if (semester !== 1 && semester !== 2) return fail("Choose first or second semester.");
    const { error } = await ctx.db
      .from("sessions")
      .update({ current_semester: semester, renewal_open_until: fromLagosInput(text(fd, "renewal_open_until")) })
      .eq("id", id);
    if (error) return fail(explain(error, "Couldn’t save the semester settings."));
    refresh();
    return done("Semester settings saved.");
  }

  return fail("Nothing to do.");
}

// ---------------------------------------------------------------- Inspections
export async function updateInspection(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;

  const status = text(fd, "status");
  if (!["requested", "confirmed", "done", "cancelled"].includes(status)) return fail("Unknown status.");
  const { error } = await ctx.db
    .from("inspections")
    .update({ status, notes: text(fd, "notes") || null })
    .eq("id", text(fd, "id"));
  if (error) return fail(explain(error, "Couldn’t update the request."));
  refresh();
  return done(status === "confirmed" ? "Marked as confirmed." : status === "cancelled" ? "Cancelled." : "Saved.");
}

// ---------------------------------------------------------------- Content
async function saveContent(key: string, value: unknown, okMessage: string): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;
  const { error } = await ctx.db.from("content").upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) return fail(explain(error, "Couldn’t save."));
  refresh();
  revalidatePath("/faq");
  return done(okMessage);
}

export async function saveBanner(_: ActionState, fd: FormData) {
  return saveContent("banner", { text: text(fd, "text"), active: fd.get("active") === "on" }, "Announcement saved.");
}

export async function saveFaq(_: ActionState, fd: FormData) {
  let items: { q: string; a: string }[] = [];
  try {
    items = (JSON.parse(text(fd, "items")) as { q: string; a: string }[])
      .map((i) => ({ q: String(i.q ?? "").trim(), a: String(i.a ?? "").trim() }))
      .filter((i) => i.q && i.a);
  } catch {
    return fail("Couldn’t read the questions. Refresh the page and try again.");
  }
  return saveContent("faq", { items }, `FAQ saved (${items.length} ${items.length === 1 ? "question" : "questions"}).`);
}

export async function saveRules(_: ActionState, fd: FormData) {
  const items = text(fd, "rules").split("\n").map((l) => l.trim()).filter(Boolean);
  return saveContent("rules", { items }, `House rules saved (${items.length}).`);
}

export async function saveLocation(_: ActionState, fd: FormData) {
  return saveContent("location", { to_campus: text(fd, "to_campus"), shuttle: text(fd, "shuttle") }, "Location details saved.");
}

// ---------------------------------------------------------------- Gallery
/** `where` is "gallery", "hero" or "room:<room type id>". */
export async function addGalleryItem(url: string, caption: string, where: string): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;

  const [placement, typeId] = where.split(":");
  if (!["gallery", "hero", "room"].includes(placement)) return fail("Choose where the photo should show.");
  const room_type_id = placement === "room" ? Number(typeId) : null;
  if (placement === "room" && !Number.isInteger(room_type_id)) return fail("Choose which room type the photo is for.");

  const { data: last } = await ctx.db.from("gallery").select("sort").order("sort", { ascending: false }).limit(1);
  const { error } = await ctx.db
    .from("gallery")
    .insert({ url, caption: caption.trim() || null, sort: (last?.[0]?.sort ?? 0) + 1, placement, room_type_id });
  if (error) {
    return fail(
      error.message.includes("placement")
        ? "The photo uploaded, but the database isn’t ready for hero and room photos yet. Run migration 0004 in the Supabase SQL editor, then upload again."
        : explain(error, "The photo uploaded but couldn’t be added to the site."),
    );
  }
  refresh("/admin/content");
  return done("Photo added.");
}

export async function updateGalleryItem(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await adminClient();
  if ("error" in ctx) return ctx.error;
  const id = text(fd, "id");

  if (text(fd, "intent") === "delete") {
    const url = text(fd, "url");
    const { error } = await ctx.db.from("gallery").delete().eq("id", id);
    if (error) return fail(explain(error, "Couldn’t remove the photo."));
    const path = url.split("/storage/v1/object/public/gallery/")[1];
    if (path) await ctx.db.storage.from("gallery").remove([decodeURIComponent(path)]);
    refresh("/admin/content");
    return done("Photo removed.");
  }

  const sort = Number(text(fd, "sort"));
  const { error } = await ctx.db
    .from("gallery")
    .update({ caption: text(fd, "caption") || null, sort: Number.isFinite(sort) ? sort : 0 })
    .eq("id", id);
  if (error) return fail(explain(error, "Couldn’t save the photo."));
  refresh("/admin/content");
  return done("Saved.");
}
