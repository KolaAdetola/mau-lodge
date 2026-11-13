import { ActionForm } from "@/components/admin/ActionForm";
import { Empty, LoadError, PageHeader } from "@/components/admin/ui";
import { createSession, updateSessionSettings } from "@/lib/admin/actions";
import type { AdminSession } from "@/lib/admin/data";
import { formatDate, formatDateTime, toLagosInput } from "@/lib/format";
import { getServerClient } from "@/lib/supabase/server";

export default async function SessionsPage() {
  const db = await getServerClient();
  const { data, error } = await db.from("sessions").select("*").order("created_at", { ascending: false });
  const sessions = (data ?? []) as AdminSession[];
  const current = sessions.find((s) => s.is_current);
  const others = sessions.filter((s) => !s.is_current);

  return (
    <>
      <PageHeader title="Sessions" sub="A session is one academic year. It has two semesters." />

      {error ? (
        <LoadError what="the sessions" />
      ) : (
        <>
          {current ? (
            <section className="a-card">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-[19px] font-bold">{current.name}</h2>
                <div className="flex gap-2">
                  <span className="a-tag a-tag-ok">Current session</span>
                  <span className={current.bookings_open ? "a-tag a-tag-ok" : "a-tag a-tag-warn"}>
                    Bookings {current.bookings_open ? "open" : "closed"}
                  </span>
                </div>
              </div>

              <h3 className="mb-2 mt-0 text-[15px] font-bold">Bookings</h3>
              <ActionForm
                action={updateSessionSettings}
                submit={current.bookings_open ? "Close bookings" : "Open bookings"}
                pending="Saving…"
                variant={current.bookings_open ? "plain" : "primary"}
                confirm={
                  current.bookings_open
                    ? "Close bookings? Students won’t be able to book until you open them again."
                    : "Open bookings? Students will be able to book and pay straight away. Check rooms and prices first."
                }
              >
                <input type="hidden" name="id" value={current.id} />
                <input type="hidden" name="intent" value={current.bookings_open ? "close" : "open"} />
              </ActionForm>

              <h3 className="mb-2 mt-6 text-[15px] font-bold">Semester and renewals</h3>
              <ActionForm action={updateSessionSettings} submit="Save semester settings">
                <input type="hidden" name="id" value={current.id} />
                <input type="hidden" name="intent" value="term" />
                <div className="grid gap-3 min-[521px]:grid-cols-2">
                  <div>
                    <label htmlFor="current_semester" className="a-label">Students are booking for</label>
                    <select id="current_semester" name="current_semester" defaultValue={current.current_semester} className="a-input">
                      <option value={1}>First semester</option>
                      <option value={2}>Second semester</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="renewal_open_until" className="a-label">Keep beds for last semester’s residents until</label>
                    <input id="renewal_open_until" name="renewal_open_until" type="datetime-local" defaultValue={toLagosInput(current.renewal_open_until)} className="a-input" />
                  </div>
                </div>
                <p className="a-muted m-0">
                  Until that date and time, each bed is reserved for the resident who had it last semester, and only he
                  can book it. After it passes, unrenewed beds open to everyone. Leave it empty for no reservations.
                  {current.renewal_open_until ? ` Currently set to ${formatDateTime(current.renewal_open_until)}.` : ""}
                </p>
              </ActionForm>
            </section>
          ) : (
            <Empty>No session is current. Make one current below, or create a new one.</Empty>
          )}

          {others.length > 0 && (
            <section className="mt-7">
              <h2 className="a-h2">Other sessions</h2>
              <div className="flex flex-col gap-3">
                {others.map((s) => (
                  <div key={s.id} className="a-card flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="m-0 font-bold">{s.name}</p>
                      <p className="a-muted m-0">
                        {s.starts_on || s.ends_on ? `${formatDate(s.starts_on)} to ${formatDate(s.ends_on)}` : `Created ${formatDate(s.created_at)}`}
                      </p>
                    </div>
                    <ActionForm
                      action={updateSessionSettings}
                      submit="Make current"
                      pending="Switching…"
                      variant="plain"
                      confirm={`Make ${s.name} the current session? The website will switch to it, starting at first semester with bookings closed. Set its prices first.`}
                    >
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="intent" value="make_current" />
                    </ActionForm>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="a-card mt-7">
            <h2 className="a-h2">Create a session</h2>
            <ActionForm action={createSession} submit="Create session" resetOnSuccess>
              <div className="grid gap-3 min-[521px]:grid-cols-3">
                <div>
                  <label htmlFor="name" className="a-label">Name</label>
                  <input id="name" name="name" placeholder="2027/2028" required className="a-input" />
                </div>
                <div>
                  <label htmlFor="starts_on" className="a-label">Starts <span className="font-normal text-muted">(optional)</span></label>
                  <input id="starts_on" name="starts_on" type="date" className="a-input" />
                </div>
                <div>
                  <label htmlFor="ends_on" className="a-label">Ends <span className="font-normal text-muted">(optional)</span></label>
                  <input id="ends_on" name="ends_on" type="date" className="a-input" />
                </div>
              </div>
            </ActionForm>
          </section>
        </>
      )}
    </>
  );
}
