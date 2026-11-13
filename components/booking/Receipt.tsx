import { Logo } from "@/components/ui/icons";
import { periodLabel, type VerifiedBooking } from "@/lib/checkout";
import { formatNaira } from "@/lib/money";
import { SITE, prettyPhone } from "@/lib/site";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-line py-3 last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 text-right font-semibold text-ink">{children}</dd>
    </div>
  );
}

/** The booking receipt. This is the only part of the confirmation page that prints. */
export function Receipt({ booking, reference }: { booking: VerifiedBooking; reference: string }) {
  const addons = (booking.booking_addons ?? []).map((a) => a.addons?.name).filter(Boolean) as string[];
  const paidAt = booking.paid_at
    ? new Date(booking.paid_at).toLocaleString("en-NG", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Lagos" })
    : null;

  return (
    <section id="receipt" aria-label="Receipt" className="rounded-[28px] border border-line bg-card p-7 min-[521px]:p-9 print:rounded-none print:border-0 print:p-0">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-ink">
          <Logo size={26} />
          <b className="font-display text-[19px] font-bold tracking-[0.14em]">MAU LODGE</b>
        </div>
        <span className="rounded-full bg-chip px-3 py-1.5 text-sm font-semibold text-ink">Payment receipt</span>
      </div>

      <dl className="m-0 text-[15px]">
        {booking.students && <Row label="Resident">{booking.students.full_name}</Row>}
        {booking.students && <Row label="Email">{booking.students.email}</Row>}
        <Row label="Room">
          {booking.rooms ? `Room ${booking.rooms.room_number}` : "—"}
          {booking.rooms?.room_types ? ` (${booking.rooms.room_types.name})` : ""}
        </Row>
        <Row label="Bed">Bed {booking.bed_number}</Row>
        <Row label="Period">{periodLabel(booking.plan, booking.semester, booking.sessions?.name)}</Row>
        <Row label="Add-ons">{addons.length ? addons.join(", ") : "None"}</Row>
        {booking.subtotal_kobo != null && <Row label="Bed and add-ons">{formatNaira(booking.subtotal_kobo)}</Row>}
        {booking.fee_kobo != null && <Row label="Paystack fee">{formatNaira(booking.fee_kobo)}</Row>}
        <Row label="Amount paid">
          <span className="font-display text-2xl font-bold tabular-nums">{formatNaira(booking.total_kobo)}</span>
        </Row>
        {paidAt && <Row label="Paid on">{paidAt}</Row>}
        <Row label="Reference">
          <span className="break-all font-mono text-sm">{reference}</span>
        </Row>
      </dl>

      <p className="m-0 mt-6 text-sm text-muted">
        {SITE.address}. {SITE.phones.map(prettyPhone).join(", ")}. Show this receipt to the caretaker when you arrive.
      </p>
    </section>
  );
}
