// Single-file copy of supabase/functions/verify-payment for pasting into the Supabase dashboard editor.
// Source of truth: supabase/functions/verify-payment/index.ts + _shared/. Keep the two in step.
// Dashboard settings: name = verify-payment, Verify JWT = OFF.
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

const verifyTransaction = (reference: string) =>
  call(`/transaction/verify/${encodeURIComponent(reference)}`);

const createRefund = (p: { transaction: string; amount?: number; merchant_note?: string }) =>
  call("/refund", { method: "POST", body: JSON.stringify(p) });

// ---------- shared: finalize ----------
// Re-verifies a payment with Paystack and confirms the booking.
// Safe to call more than once (webhook + callback page both use it).
async function finalizePayment(reference: string) {
  const tx = await verifyTransaction(reference);
  if (tx.status !== "success") return { status: "not_paid" as const };

  const { data: result, error } = await admin.rpc("confirm_booking", {
    p_reference: reference,
    p_amount_kobo: tx.amount,
    p_paid_at: tx.paid_at ?? new Date().toISOString(),
  });
  if (error) throw error;

  if (result === "bed_lost") {
    // Paid after the hold ran out and someone else got the bed: refund in full
    const { data: b } = await admin.from("bookings").select("id").eq("paystack_reference", reference).single();
    const refund = await createRefund({ transaction: reference, merchant_note: "Bed no longer available" });
    await admin.from("refunds").insert({
      booking_id: b!.id, amount_kobo: tx.amount, reason: "Bed taken after hold expired (automatic)",
      paystack_refund_id: String(refund.id ?? ""), status: "pending",
    });
    await admin.from("bookings").update({ status: "refunded" }).eq("id", b!.id);
  }

  if (result === "amount_mismatch") {
    await admin.from("audit_log").insert({ action: "amount_mismatch", entity: "booking", entity_id: reference, details: { paid: tx.amount } });
  }

  const { data: booking } = await admin
    .from("bookings")
    .select("status, plan, semester, bed_number, subtotal_kobo, fee_kobo, total_kobo, paid_at, paystack_reference, rooms(room_number, room_types(name)), students(full_name, email), sessions(name), booking_addons(addons(name))")
    .eq("paystack_reference", reference)
    .single();

  return { status: result as string, booking };
}

// ---------- function ----------
// The confirmation page calls this with { reference } in case the webhook is slow.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const { reference } = await req.json().catch(() => ({}));
  if (!reference || typeof reference !== "string") return json({ error: "Missing reference" }, 400);
  try {
    const result = await finalizePayment(reference);
    return json(result);
  } catch (e) {
    console.error(e);
    return json({ error: "Couldn't check the payment yet. Refresh in a moment." }, 502);
  }
});
