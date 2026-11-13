import Link from "next/link";
import { Empty, LoadError, PageHeader, Stat } from "@/components/admin/ui";
import { getCurrentSession, semesterName } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/money";
import { getServerClient } from "@/lib/supabase/server";
import type { RoomAvailability } from "@/lib/types";

type Payment = {
  id: string;
  bed_number: number;
  total_kobo: number;
  paid_at: string | null;
  students: { full_name: string } | null;
  rooms: { room_number: string } | null;
};

export default async function DashboardPage() {
  const db = await getServerClient();
  const session = await getCurrentSession(db);

  if (!session) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <Empty>
          No session is set as current yet. <Link href="/admin/sessions" className="font-semibold underline">Create or choose one</Link> to start.
        </Empty>
      </>
    );
  }

  const nowIso = new Date().toISOString();
  const [availability, revenue, holds, inspections, payments] = await Promise.all([
    db.from("room_availability").select("*"),
    db.from("bookings").select("subtotal_kobo").eq("session_id", session.id).eq("status", "confirmed"),
    db.from("bookings").select("id", { count: "exact", head: true }).eq("session_id", session.id).eq("status", "held").gt("hold_expires_at", nowIso),
    db.from("inspections").select("id", { count: "exact", head: true }).eq("status", "requested"),
    db
      .from("bookings")
      .select("id, bed_number, total_kobo, paid_at, students(full_name), rooms(room_number)")
      .eq("session_id", session.id)
      .eq("status", "confirmed")
      .order("paid_at", { ascending: false })
      .limit(8),
  ]);

  if (availability.error || revenue.error) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <LoadError what="the dashboard" />
      </>
    );
  }

  const rooms = (availability.data ?? []) as RoomAvailability[];
  const totalBeds = rooms.reduce((s, r) => s + r.capacity, 0);
  const filled = rooms.reduce((s, r) => s + (r.taken_beds?.length ?? 0), 0);
  const reserved = rooms.reduce((s, r) => s + (r.reserved_beds?.length ?? 0), 0);
  const revenueKobo = (revenue.data ?? []).reduce((s, b) => s + Number(b.subtotal_kobo), 0);
  const latest = (payments.data ?? []) as unknown as Payment[];

  return (
    <>
      <PageHeader
        title="Dashboard"
        sub={`${session.name}, ${semesterName(session.current_semester).toLowerCase()}. Bookings are ${session.bookings_open ? "open" : "closed"}.`}
      />

      <div className="grid grid-cols-2 gap-3 min-[721px]:grid-cols-4">
        <Stat
          label="Beds filled"
          value={`${filled} of ${totalBeds}`}
          sub={reserved > 0 ? `${reserved} reserved for renewals` : `${Math.max(0, totalBeds - filled)} free`}
        />
        <Stat label="Revenue this session" value={formatNaira(revenueKobo)} sub="Paid bookings, before Paystack fees" />
        <Stat label="Active holds" value={String(holds.count ?? 0)} sub="Students paying right now" />
        <Stat label="New inspection requests" value={String(inspections.count ?? 0)} />
      </div>

      <section className="mt-7">
        <h2 className="a-h2">Latest payments</h2>
        {payments.error ? (
          <LoadError what="recent payments" />
        ) : latest.length === 0 ? (
          <Empty>No payments yet this session. They’ll appear here as students book.</Empty>
        ) : (
          <ul className="a-card m-0 list-none !p-0">
            {latest.map((p) => (
              <li key={p.id} className="border-b border-line last:border-0">
                <Link href={`/admin/bookings/${p.id}`} className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5 text-ink no-underline hover:bg-[#F5F7FB]">
                  <span>
                    <span className="block font-semibold">{p.students?.full_name ?? "Unknown"}</span>
                    <span className="a-muted block">
                      Room {p.rooms?.room_number}, Bed {p.bed_number} · {formatDateTime(p.paid_at)}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatNaira(p.total_kobo)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
