// Single-file copy of supabase/functions/admin-refund for pasting into the Supabase dashboard editor.
// Source of truth: supabase/functions/admin-refund/index.ts + _shared/. Keep the two in step.
// Dashboard settings: name = admin-refund, Verify JWT = ON (caretaker must be logged in).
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

// ---------- shared: clients ----------
// Service-role client: bypasses RLS. Only ever used inside Edge Functions.
const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

// Client that acts as the logged-in caller (respects RLS)
function asCaller(req: Request) {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } },
  );
}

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

const createRefund = (p: { transaction: string; amount?: number; merchant_note?: string }) =>
  call("/refund", { method: "POST", body: JSON.stringify(p) });

// ---------- function ----------
// POST { booking_id, amount_kobo?, reason } — caretaker only. Refunds through Paystack. A full refund frees the bed; a partial one does not.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const caller = asCaller(req);
  const { data: { user } } = await caller.auth.getUser();
  const { data: isAdmin } = await caller.rpc("is_admin");
  if (!user || !isAdmin) return json({ error: "Not allowed" }, 403);

  const { booking_id, amount_kobo, reason } = await req.json().catch(() => ({}));
  const { data: b } = await admin.from("bookings").select("*").eq("id", booking_id).single();
  if (!b) return json({ error: "Booking not found" }, 404);
  if (b.status !== "confirmed") return json({ error: "Only paid bookings can be refunded." }, 400);

  // Refunds can add up to the amount paid, never more. Failed refunds don't count.
  const { data: prior } = await admin.from("refunds").select("amount_kobo, status").eq("booking_id", booking_id);
  const already = (prior ?? []).filter((r) => r.status !== "failed").reduce((sum, r) => sum + Number(r.amount_kobo), 0);
  const remaining = Number(b.total_kobo) - already;
  const amount = amount_kobo ?? remaining;
  if (!Number.isInteger(amount) || amount <= 0 || amount > remaining) {
    return json({ error: `Refund amount is out of range. Up to ₦${(remaining / 100).toLocaleString("en-NG")} can still be refunded.` }, 400);
  }
  // Only a full refund ends the booking. A partial refund leaves the resident in the bed.
  const full = amount === remaining;

  try {
    const refund = await createRefund({ transaction: b.paystack_reference, amount, merchant_note: reason ?? "" });
    await admin.from("refunds").insert({
      booking_id, amount_kobo: amount, reason, paystack_refund_id: String(refund.id ?? ""),
      status: "pending", created_by: user.id,
    });
    if (full) await admin.from("bookings").update({ status: "refunded" }).eq("id", booking_id); // frees the bed
    await admin.from("audit_log").insert({
      actor: user.id, action: full ? "refund" : "partial_refund", entity: "booking", entity_id: booking_id, details: { amount, reason, full },
    });
    return json({ ok: true, full });
  } catch (e) {
    console.error(e);
    return json({ error: "Paystack couldn't process the refund. Nothing was changed." }, 502);
  }
});
