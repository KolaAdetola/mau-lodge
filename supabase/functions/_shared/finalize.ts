import { admin } from "./clients.ts";
import { createRefund, verifyTransaction } from "./paystack.ts";

/**
 * Re-verifies a payment with Paystack and confirms the booking.
 * Safe to call more than once (webhook + callback page both use it).
 */
export async function finalizePayment(reference: string) {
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
