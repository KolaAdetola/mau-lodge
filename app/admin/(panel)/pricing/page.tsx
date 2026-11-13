import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Empty, LoadError, PageHeader } from "@/components/admin/ui";
import { savePrice } from "@/lib/admin/actions";
import { getCurrentSession } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/format";
import { getServerClient } from "@/lib/supabase/server";
import type { Addon, Price, RoomType } from "@/lib/types";

/** Kobo -> plain naira text for an input ("25000000" -> "250000"). */
const toNaira = (kobo: number | undefined) => (kobo == null ? "" : String(kobo / 100));

function PriceRow({
  sessionId,
  kind,
  id,
  name,
  note,
  prices,
}: {
  sessionId: string;
  kind: "room" | "addon";
  id: string;
  name: string;
  note?: string;
  prices: Price[];
}) {
  const semester = prices.find((p) => p.plan === "semester");
  const year = prices.find((p) => p.plan === "year");
  const updated = [semester?.updated_at, year?.updated_at].filter(Boolean).sort().pop();
  const key = `${kind}-${id}`;

  return (
    <div className="a-card">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="m-0 text-[17px] font-bold">
          {name} {note && <span className="a-muted font-normal">{note}</span>}
        </h3>
        <span className="a-muted">{updated ? `Last updated ${formatDateTime(updated)}` : "No price set yet"}</span>
      </div>
      <ActionForm action={savePrice} submit="Save prices" inline>
        <input type="hidden" name="session_id" value={sessionId} />
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <div className="min-w-[140px] flex-1">
          <label htmlFor={`${key}-semester`} className="a-label">Per semester (₦)</label>
          <input id={`${key}-semester`} name="semester" inputMode="decimal" defaultValue={toNaira(semester?.amount_kobo)} placeholder="250000" className="a-input" />
        </div>
        <div className="min-w-[140px] flex-1">
          <label htmlFor={`${key}-year`} className="a-label">Full year (₦)</label>
          <input id={`${key}-year`} name="year" inputMode="decimal" defaultValue={toNaira(year?.amount_kobo)} placeholder="450000" className="a-input" />
        </div>
      </ActionForm>
    </div>
  );
}

export default async function PricingPage() {
  const db = await getServerClient();
  const session = await getCurrentSession(db);

  if (!session) {
    return (
      <>
        <PageHeader title="Pricing" />
        <Empty>
          Prices belong to a session. <Link href="/admin/sessions" className="font-semibold underline">Set a current session</Link> first.
        </Empty>
      </>
    );
  }

  const [typesRes, addonsRes, pricesRes] = await Promise.all([
    db.from("room_types").select("id, name, capacity, description, sort").order("capacity", { ascending: false }),
    db.from("addons").select("id, name, description, active").order("name"),
    db.from("prices").select("*").eq("session_id", session.id),
  ]);
  const prices = (pricesRes.data ?? []) as Price[];

  return (
    <>
      <PageHeader
        title="Pricing"
        sub={`Prices for the ${session.name} session. Type amounts in naira. Leave a box empty to stop offering that option.`}
      />

      {typesRes.error || addonsRes.error || pricesRes.error ? (
        <LoadError what="the prices" />
      ) : (
        <>
          <h2 className="a-h2">Beds</h2>
          <div className="flex flex-col gap-3">
            {((typesRes.data ?? []) as RoomType[]).map((t) => (
              <PriceRow key={t.id} sessionId={session.id} kind="room" id={String(t.id)} name={t.name} note="per bed" prices={prices.filter((p) => p.room_type_id === t.id)} />
            ))}
          </div>

          <h2 className="a-h2 mt-7">Add-ons</h2>
          {(addonsRes.data ?? []).length === 0 ? (
            <Empty>No add-ons exist yet.</Empty>
          ) : (
            <div className="flex flex-col gap-3">
              {((addonsRes.data ?? []) as Addon[]).map((a) => (
                <PriceRow key={a.id} sessionId={session.id} kind="addon" id={a.id} name={a.name} note={a.active ? undefined : "(hidden from the site)"} prices={prices.filter((p) => p.addon_id === a.id)} />
              ))}
            </div>
          )}

          <p className="a-muted mt-5">
            A room with no semester price can’t be booked online. The full-year option only shows to students during
            the first semester. New prices apply to new bookings only; people who already paid are not affected.
          </p>
        </>
      )}
    </>
  );
}
