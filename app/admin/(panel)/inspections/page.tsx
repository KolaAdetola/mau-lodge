import { ActionForm } from "@/components/admin/ActionForm";
import { Empty, LoadError, PageHeader } from "@/components/admin/ui";
import { updateInspection } from "@/lib/admin/actions";
import { formatDateTime } from "@/lib/format";
import { prettyPhone, telHref, whatsappHref } from "@/lib/site";
import { getServerClient } from "@/lib/supabase/server";

type Inspection = {
  id: string;
  name: string;
  phone: string;
  school: string | null;
  preferred_at: string | null;
  status: "requested" | "confirmed" | "done" | "cancelled";
  notes: string | null;
  created_at: string;
};

const TAG: Record<Inspection["status"], { label: string; cls: string }> = {
  requested: { label: "New", cls: "a-tag a-tag-warn" },
  confirmed: { label: "Confirmed", cls: "a-tag a-tag-ok" },
  done: { label: "Done", cls: "a-tag" },
  cancelled: { label: "Cancelled", cls: "a-tag a-tag-bad" },
};

const waNumber = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "234");

function StatusButton({ item, status, label, variant, confirm }: { item: Inspection; status: Inspection["status"]; label: string; variant?: "primary" | "plain" | "danger"; confirm?: string }) {
  return (
    <ActionForm action={updateInspection} submit={label} pending="Saving…" variant={variant ?? "plain"} confirm={confirm}>
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="notes" value={item.notes ?? ""} />
    </ActionForm>
  );
}

function Card({ item }: { item: Inspection }) {
  const tag = TAG[item.status];
  const when = item.preferred_at ? formatDateTime(item.preferred_at) : "No time given";
  const message = `Hello ${item.name}, this is Mau Lodge. About your inspection request${item.preferred_at ? ` for ${when}` : ""}: `;

  return (
    <li className="a-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="m-0 text-[17px] font-bold">{item.name}</p>
          <p className="a-muted m-0">
            {item.school ? `${item.school} · ` : ""}Asked {formatDateTime(item.created_at)}
          </p>
        </div>
        <span className={tag.cls}>{tag.label}</span>
      </div>
      <p className="m-0 mt-3">
        <span className="a-muted">Wants to come: </span>
        <b>{when}</b>
      </p>
      {item.notes && <p className="a-muted m-0 mt-1">Notes: {item.notes}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        <a href={telHref(item.phone)} className="a-btn">Call {prettyPhone(item.phone)}</a>
        <a href={whatsappHref(waNumber(item.phone), message)} target="_blank" rel="noopener noreferrer" className="a-btn">WhatsApp</a>
      </div>

      {(item.status === "requested" || item.status === "confirmed") && (
        <div className="mt-3 flex flex-wrap items-start gap-2 border-t border-line pt-3">
          {item.status === "requested" && <StatusButton item={item} status="confirmed" label="Confirm visit" variant="primary" />}
          {item.status === "confirmed" && <StatusButton item={item} status="done" label="Mark as done" variant="primary" />}
          <StatusButton item={item} status="cancelled" label="Cancel" variant="danger" confirm={`Cancel ${item.name}’s inspection? Let them know by phone or WhatsApp.`} />
        </div>
      )}
    </li>
  );
}

export default async function InspectionsPage() {
  const db = await getServerClient();
  const { data, error } = await db.from("inspections").select("*").order("created_at", { ascending: false }).limit(200);
  const all = (data ?? []) as Inspection[];
  const open = all.filter((i) => i.status === "requested" || i.status === "confirmed");
  const closed = all.filter((i) => i.status === "done" || i.status === "cancelled");

  return (
    <>
      <PageHeader title="Inspections" sub="People who asked to come and see the lodge." />
      {error ? (
        <LoadError what="the inspection requests" />
      ) : (
        <>
          {open.length === 0 ? (
            <Empty>No open requests. New ones appear here as soon as someone asks.</Empty>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {open.map((i) => <Card key={i.id} item={i} />)}
            </ul>
          )}

          {closed.length > 0 && (
            <details className="mt-7">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Done and cancelled ({closed.length})</summary>
              <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
                {closed.map((i) => <Card key={i.id} item={i} />)}
              </ul>
            </details>
          )}
        </>
      )}
    </>
  );
}
