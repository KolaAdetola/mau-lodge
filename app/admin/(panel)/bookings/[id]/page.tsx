import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { RefundForm } from "@/components/admin/RefundForm";
import { Detail, Empty, PageHeader } from "@/components/admin/ui";
import { moveResident } from "@/lib/admin/actions";
import { getCurrentSession, getOccupancy } from "@/lib/admin/data";
import { periodLabel } from "@/lib/checkout";
import { formatDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/money";
import { prettyPhone, telHref, whatsappHref } from "@/lib/site";
import { getServerClient } from "@/lib/supabase/server";
import type { Plan, RoomAvailability } from "@/lib/types";

type Booking = {
  id: string;
  session_id: string;
  room_id: string;
  bed_number: number;
  status: string;
  plan: Plan;
  semester: number;
  subtotal_kobo: number;
  fee_kobo: number;
  total_kobo: number;
  paid_at: string | null;
  hold_expires_at: string | null;
  paystack_reference: string | null;
  created_at: string;
  students: { full_name: string; email: string; phone: string; school: string | null; level: string | null; sponsor_name: string | null; sponsor_phone: string | null } | null;
  rooms: { room_number: string; room_types: { name: string } | null } | null;
  sessions: { name: string } | null;
  booking_addons: { amount_kobo: number; addons: { name: string } | null }[];
  refunds: { id: string; amount_kobo: number; reason: string | null; status: string; created_at: string; created_by: string | null }[];
};

const STATUS: Record<string, { label: string; tag: string }> = {
  confirmed: { label: "Paid", tag: "a-tag a-tag-ok" },
  held: { label: "Paying now", tag: "a-tag a-tag-warn" },
  refunded: { label: "Refunded", tag: "a-tag a-tag-bad" },
  expired: { label: "Expired, not paid", tag: "a-tag" },
  cancelled: { label: "Cancelled", tag: "a-tag" },
};
const REFUND_STATUS: Record<string, { label: string; tag: string }> = {
  pending: { label: "With Paystack", tag: "a-tag a-tag-warn" },
  processed: { label: "Paid back", tag: "a-tag a-tag-ok" },
  failed: { label: "Failed", tag: "a-tag a-tag-bad" },
};

/** 08012345678 -> 2348012345678 for wa.me links. */
const waNumber = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "234");

function Contact({ phone }: { phone: string }) {
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      {prettyPhone(phone)}
      <a href={telHref(phone)} className="a-btn !min-h-9 !px-3 !text-sm">Call</a>
      <a href={whatsappHref(waNumber(phone))} target="_blank" rel="noopener noreferrer" className="a-btn !min-h-9 !px-3 !text-sm">WhatsApp</a>
    </span>
  );
}

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getServerClient();
  const { data } = await db
    .from("bookings")
    .select(
      "*, students(full_name, email, phone, school, level, sponsor_name, sponsor_phone), rooms(room_number, room_types(name)), sessions(name), booking_addons(amount_kobo, addons(name)), refunds(id, amount_kobo, reason, status, created_at, created_by)",
    )
    .eq("id", id)
    .maybeSingle();
  const b = data as unknown as Booking | null;

  const back = <Link href="/admin/rooms" className="a-btn">Back to rooms</Link>;
  if (!b) {
    return (
      <>
        <PageHeader title="Booking not found" action={back} />
        <Empty>This booking doesn’t exist. It may have been opened from an old link.</Empty>
      </>
    );
  }

  const s = b.students;
  const status = STATUS[b.status] ?? { label: b.status, tag: "a-tag" };
  const refunds = [...(b.refunds ?? [])].sort((x, y) => y.created_at.localeCompare(x.created_at));
  const refunded = refunds.filter((r) => r.status !== "failed").reduce((sum, r) => sum + Number(r.amount_kobo), 0);
  const remaining = Number(b.total_kobo) - refunded;

  // Beds this resident could move to: free for the current semester and not reserved for someone's renewal.
  let freeBeds: { value: string; label: string }[] = [];
  const session = await getCurrentSession(db);
  if (b.status === "confirmed" && session && session.id === b.session_id) {
    const [{ data: avail }, occupancy] = await Promise.all([db.from("room_availability").select("*").order("room_number"), getOccupancy(db, session)]);
    for (const r of (avail ?? []) as RoomAvailability[]) {
      for (let n = 1; n <= r.capacity; n++) {
        if (occupancy.map.has(`${r.room_id}:${n}`) || (r.reserved_beds ?? []).includes(n)) continue;
        freeBeds.push({ value: `${r.room_id}:${n}`, label: `Room ${r.room_number}, Bed ${n} (${r.room_type})` });
      }
    }
  }

  return (
    <>
      <PageHeader
        title={s?.full_name ?? "Resident"}
        sub={`Room ${b.rooms?.room_number}, Bed ${b.bed_number} · ${periodLabel(b.plan, b.semester, b.sessions?.name)}`}
        action={back}
      />

      <div className="grid gap-4 min-[721px]:grid-cols-2">
        <section className="a-card">
          <h2 className="a-h2">Resident</h2>
          <dl className="m-0">
            <Detail label="Status"><span className={status.tag}>{status.label}</span></Detail>
            {s && <Detail label="Phone"><Contact phone={s.phone} /></Detail>}
            {s && <Detail label="Email"><a href={`mailto:${s.email}`}>{s.email}</a></Detail>}
            <Detail label="School">{s?.school || "Not given"}</Detail>
            <Detail label="Level">{s?.level || "Not given"}</Detail>
            <Detail label="Sponsor">{s?.sponsor_name || "Not given"}</Detail>
            {s?.sponsor_phone && <Detail label="Sponsor’s phone"><Contact phone={s.sponsor_phone} /></Detail>}
          </dl>
        </section>

        <section className="a-card">
          <h2 className="a-h2">Payment</h2>
          <dl className="m-0">
            <Detail label="Bed">{formatNaira(Number(b.subtotal_kobo) - b.booking_addons.reduce((sum, a) => sum + Number(a.amount_kobo), 0))}</Detail>
            {b.booking_addons.map((a) => (
              <Detail key={a.addons?.name} label={a.addons?.name ?? "Add-on"}>{formatNaira(a.amount_kobo)}</Detail>
            ))}
            {b.booking_addons.length === 0 && <Detail label="Add-ons">None</Detail>}
            <Detail label="Paystack fee">{formatNaira(b.fee_kobo)}</Detail>
            <Detail label="Total paid">{formatNaira(b.total_kobo)}</Detail>
            {refunded > 0 && <Detail label="Refunded so far">{formatNaira(refunded)}</Detail>}
            <Detail label="Date paid">{formatDateTime(b.paid_at)}</Detail>
            <Detail label="Reference"><span className="font-mono text-sm">{b.paystack_reference ?? "—"}</span></Detail>
          </dl>
        </section>

        {b.status === "confirmed" && (
          <section className="a-card">
            <h2 className="a-h2">Move to another bed</h2>
            {freeBeds.length === 0 ? (
              <p className="a-muted m-0">
                {session?.id === b.session_id ? "There are no free beds to move to right now." : "This booking is from an earlier session, so it can’t be moved."}
              </p>
            ) : (
              <ActionForm action={moveResident} submit="Move resident" pending="Moving…" confirm={`Move ${s?.full_name ?? "this resident"} to the chosen bed?`}>
                <input type="hidden" name="booking_id" value={b.id} />
                <div>
                  <label htmlFor="target" className="a-label">New bed</label>
                  <select id="target" name="target" className="a-input" defaultValue="">
                    <option value="" disabled>Choose a free bed</option>
                    {freeBeds.map((f) => (
                      <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                  </select>
                  <p className="a-muted m-0 mt-1.5">The amount paid stays the same, even if the new room type has a different price.</p>
                </div>
              </ActionForm>
            )}
          </section>
        )}

        <section className="a-card">
          <h2 className="a-h2">Refund</h2>
          {b.status === "confirmed" && remaining > 0 ? (
            <RefundForm bookingId={b.id} remainingKobo={remaining} resident={s?.full_name ?? "this resident"} />
          ) : (
            <p className="a-muted m-0">
              {b.status === "refunded" ? "This booking has been refunded in full." : "Only paid bookings can be refunded."}
            </p>
          )}

          <h3 className="mb-2 mt-5 text-[15px] font-bold">Refund history</h3>
          {refunds.length === 0 ? (
            <p className="a-muted m-0">No refunds on this booking.</p>
          ) : (
            <ul className="m-0 list-none p-0">
              {refunds.map((r) => {
                const rs = REFUND_STATUS[r.status] ?? { label: r.status, tag: "a-tag" };
                return (
                  <li key={r.id} className="border-b border-line py-2.5 last:border-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold tabular-nums">{formatNaira(r.amount_kobo)}</span>
                      <span className={rs.tag}>{rs.label}</span>
                    </div>
                    <p className="a-muted m-0 mt-0.5">
                      {formatDateTime(r.created_at)} · {r.created_by ? "By caretaker" : "Automatic"}
                      {r.reason ? ` · ${r.reason}` : ""}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
