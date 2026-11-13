// POST { booking_id, amount_kobo?, reason } — caretaker only. Refunds through Paystack. A full refund frees the bed; a partial one does not.
import { corsHeaders, json } from "../_shared/cors.ts";
import { admin, asCaller } from "../_shared/clients.ts";
import { createRefund } from "../_shared/paystack.ts";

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
