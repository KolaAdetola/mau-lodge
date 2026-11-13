import { Empty, LoadError, PageHeader } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/money";
import { getServerClient } from "@/lib/supabase/server";

type Entry = {
  id: number;
  actor: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  details: Record<string, any> | null;
  created_at: string;
};

const ENTITY: Record<string, string> = {
  prices: "a price",
  rooms: "a room",
  bookings: "a booking",
  settings: "a setting",
  sessions: "a session",
  booking: "a booking",
};
const VERB: Record<string, string> = { insert: "Added", update: "Changed", delete: "Removed" };

/** Fields that changed between the old and new row, e.g. "bed_number: 2 → 3". */
function changes(details: Entry["details"]) {
  const before = details?.old as Record<string, unknown> | null;
  const after = details?.new as Record<string, unknown> | null;
  if (!before || !after) return [];
  return Object.keys(after)
    .filter((k) => !["updated_at", "updated_by"].includes(k) && JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .map((k) => {
      const show = (v: unknown) => (k.endsWith("_kobo") && typeof v === "number" ? formatNaira(v) : v == null ? "empty" : String(v));
      return `${k.replace(/_kobo$/, "").replace(/_/g, " ")}: ${show(before[k])} → ${show(after[k])}`;
    });
}

function describe(e: Entry) {
  if (e.action === "refund" || e.action === "partial_refund") {
    return `${e.action === "refund" ? "Full refund" : "Partial refund"} of ${formatNaira(e.details?.amount)}${e.details?.reason ? ` (${e.details.reason})` : ""}`;
  }
  if (e.action === "booking_confirmed") return `Payment confirmed for a booking (${e.details?.reference ?? "no reference"})`;
  if (e.action === "amount_mismatch") return `Payment amount didn’t match the booking total (paid ${formatNaira(e.details?.paid)})`;
  return `${VERB[e.action] ?? e.action} ${ENTITY[e.entity ?? ""] ?? e.entity ?? "a record"}`;
}

export default async function AuditPage() {
  const db = await getServerClient();
  const [{ data, error }, { data: admins }] = await Promise.all([
    db.from("audit_log").select("*").order("created_at", { ascending: false }).limit(150),
    db.from("admins").select("user_id, full_name"),
  ]);
  const names = new Map((admins ?? []).map((a) => [a.user_id, a.full_name || "Caretaker"]));
  const entries = (data ?? []) as Entry[];

  return (
    <>
      <PageHeader title="Audit log" sub="A record of payments, refunds and every change made in this admin. It can’t be edited. Showing the latest 150." />
      {error ? (
        <LoadError what="the audit log" />
      ) : entries.length === 0 ? (
        <Empty>Nothing recorded yet. Changes and payments will be listed here.</Empty>
      ) : (
        <ul className="a-card m-0 list-none !p-0">
          {entries.map((e) => {
            const diff = changes(e.details);
            return (
              <li key={e.id} className="border-b border-line px-4 py-3 last:border-0">
                <p className="m-0 font-semibold">{describe(e)}</p>
                {diff.length > 0 && <p className="a-muted m-0 mt-0.5 [overflow-wrap:anywhere]">{diff.join(" · ")}</p>}
                <p className="a-muted m-0 mt-0.5">
                  {formatDateTime(e.created_at)} · {e.actor ? names.get(e.actor) ?? "An admin" : "System"}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
