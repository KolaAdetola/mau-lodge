// Single-file copy of supabase/functions/paystack-webhook for pasting into the Supabase dashboard editor.
// Source of truth: supabase/functions/paystack-webhook/index.ts + _shared/. Keep the two in step.
// Dashboard settings: name = paystack-webhook, Verify JWT = OFF (Paystack doesn't send a Supabase token).
import { createClient } from "jsr:@supabase/supabase-js@2";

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

// Webhook signature: HMAC-SHA512 of the raw body with the secret key
async function validSignature(raw: string, signature: string | null) {
  if (!signature) return false;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(SECRET()), { name: "HMAC", hash: "SHA-512" }, false, ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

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
// Paystack calls this after a payment. Set the URL in Paystack Dashboard > Settings > API Keys & Webhooks.
Deno.serve(async (req) => {
  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get("x-paystack-signature")))) {
    return new Response("Invalid signature", { status: 401 });
  }

  const event = JSON.parse(raw);
  try {
    if (event.event === "charge.success") {
      await finalizePayment(event.data.reference);
    } else if (event.event === "refund.processed" || event.event === "refund.failed") {
      const ref = event.data?.transaction_reference;
      const status = event.event === "refund.processed" ? "processed" : "failed";
      const { data: b } = await admin.from("bookings").select("id").eq("paystack_reference", ref).maybeSingle();
      if (b) await admin.from("refunds").update({ status }).eq("booking_id", b.id).eq("status", "pending");
    }
  } catch (e) {
    console.error(e);
    return new Response("Error", { status: 500 }); // Paystack will retry
  }
  return new Response("ok");
});
