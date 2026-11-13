// Paystack calls this after a payment. Set the URL in Paystack Dashboard > Settings > API Keys & Webhooks.
// Deploy with --no-verify-jwt (Paystack doesn't send a Supabase token).
import { validSignature } from "../_shared/paystack.ts";
import { finalizePayment } from "../_shared/finalize.ts";
import { admin } from "../_shared/clients.ts";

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
