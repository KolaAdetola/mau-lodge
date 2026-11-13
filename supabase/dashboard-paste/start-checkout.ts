// Single-file copy of supabase/functions/start-checkout for pasting into the Supabase dashboard editor.
// Source of truth: supabase/functions/start-checkout/index.ts + _shared/. Keep the two in step.
// Dashboard settings: name = start-checkout, Verify JWT = OFF.
import { createClient } from "jsr:@supabase/supabase-js@2";

// ---------- shared: cors ----------
const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("SITE_URL") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ---------- shared: service-role client (bypasses RLS, Edge Functions only) ----------
const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

// ---------- shared: paystack ----------
const BASE = "https://api.paystack.co";
const SECRET = () => Deno.env.get("PAYSTACK_SECRET_KEY")!;

async function call(path: string, init: RequestInit = {}) {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { Authorization: `Bearer ${SECRET()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await res.json();
  if (!res.ok || body.status === false) throw new Error(`Paystack ${path}: ${body.message ?? res.status}`);
  return body.data;
}

const initializeTransaction = (p: {
  email: string; amount: number; reference: string; callback_url?: string; metadata?: Record<string, unknown>;
}) => call("/transaction/initialize", { method: "POST", body: JSON.stringify(p) });

// ---------- function ----------
// POST { room_id, bed_number, student: {...}, addon_ids: [], plan: "semester" | "year" }
// Holds the bed, then starts a Paystack transaction for the server-calculated total.
const FRIENDLY: Record<string, string> = {
  BOOKINGS_CLOSED: "Bookings are closed right now.",
  ROOM_NOT_FOUND: "That room isn't available.",
  BAD_BED: "That bed doesn't exist in this room.",
  BED_TAKEN: "Someone just took that bed. Please pick another one.",
  PRICE_NOT_SET: "Prices for this room haven't been set yet.",
  YEAR_NOT_AVAILABLE: "Full-year booking is only available in the first semester. Please choose one semester.",
  BED_RESERVED: "This bed is reserved for its current resident. If that's you, use the same email as your last booking. Otherwise please pick another bed.",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Invalid request" }, 400); }

  const { room_id, bed_number, student, addon_ids = [], plan = "semester" } = body ?? {};
  if (plan !== "semester" && plan !== "year") return json({ error: "Choose one semester or the full year." }, 400);
  const required = ["full_name", "email", "phone"];
  if (!room_id || !Number.isInteger(bed_number) || !student || required.some((k) => !String(student[k] ?? "").trim())) {
    return json({ error: "Please fill in your name, email and phone." }, 400);
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(student.email)) return json({ error: "Enter a valid email address." }, 400);

  const { data: hold, error } = await admin.rpc("create_hold", {
    p_room_id: room_id, p_bed: bed_number, p_student: student, p_addon_ids: addon_ids, p_plan: plan,
  });
  if (error) {
    const code = Object.keys(FRIENDLY).find((k) => error.message.includes(k));
    return json({ error: code ? FRIENDLY[code] : "Couldn't hold the bed. Try again." }, code === "BED_TAKEN" || code === "BED_RESERVED" ? 409 : 400);
  }

  const reference = `ML-${hold.booking_id.slice(0, 8)}-${Date.now()}`;
  await admin.from("bookings").update({ paystack_reference: reference }).eq("id", hold.booking_id);

  try {
    const tx = await initializeTransaction({
      email: hold.email,
      amount: hold.total_kobo,
      reference,
      callback_url: `${Deno.env.get("SITE_URL")}/booking/confirmed`,
      metadata: { booking_id: hold.booking_id, room: hold.room_number, bed: hold.bed_number, plan: hold.plan, semester: hold.semester },
    });
    return json({
      reference,
      access_code: tx.access_code,
      authorization_url: tx.authorization_url,
      hold_expires_at: hold.hold_expires_at,
      plan: hold.plan,
      semester: hold.semester,
      session_name: hold.session_name,
      breakdown: {
        room_kobo: hold.room_kobo, addons_kobo: hold.addons_kobo, fee_kobo: hold.fee_kobo, total_kobo: hold.total_kobo,
      },
    });
  } catch (e) {
    // Couldn't reach Paystack: release the bed straight away
    await admin.from("bookings").update({ status: "cancelled" }).eq("id", hold.booking_id);
    console.error(e);
    return json({ error: "Payment couldn't start. Please try again." }, 502);
  }
});
