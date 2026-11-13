"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { StateCard } from "@/components/ui/PageShell";
import {
  EMPTY_STUDENT,
  cleanStudent,
  periodLabel,
  validateStudent,
  type StartCheckoutResponse,
  type StudentDetails,
  type StudentErrors,
} from "@/lib/checkout";
import type { AddonWithPrice } from "@/lib/data";
import { callFunction } from "@/lib/functions";
import { getBrowserClient } from "@/lib/supabase/client";
import type { Plan, PlanPrices, RoomAvailability } from "@/lib/types";
import { OrderSummary, type SummaryLine } from "./OrderSummary";
import { PaymentPanel } from "./PaymentPanel";
import { StudentForm } from "./StudentForm";

type Saved = { checkout: StartCheckoutResponse; email: string; addonNames: string[] };
type Conflict = { message: string; freeBeds: number[] };

export function CheckoutFlow({
  roomId,
  roomNumber,
  roomType,
  bed,
  sessionName,
  semester,
  roomPrices,
  addons,
  reserved,
  taken,
}: {
  roomId: string;
  roomNumber: string;
  roomType: string;
  bed: number;
  sessionName: string;
  semester: number;
  roomPrices: PlanPrices;
  addons: AddonWithPrice[];
  reserved: boolean;
  /** The bed showed as taken when the page loaded. That may be this visitor's own hold from a moment ago. */
  taken: boolean;
}) {
  const plans = useMemo<Plan[]>(
    () => (["semester", "year"] as Plan[]).filter((p) => roomPrices[p] && (p === "semester" || semester === 1)),
    [roomPrices, semester],
  );
  const storageKey = `ml-checkout:${roomId}:${bed}`;

  const [step, setStep] = useState<"form" | "pay" | "expired">("form");
  const [student, setStudent] = useState<StudentDetails>(EMPTY_STUDENT);
  const [errors, setErrors] = useState<StudentErrors>({});
  const [plan, setPlan] = useState<Plan>(plans[0] ?? "semester");
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [ready, setReady] = useState(false);

  // Coming back to this tab mid-payment (refresh, or returning from Paystack's page): pick up the same hold.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (!raw) return setReady(true);
      const s = JSON.parse(raw) as Saved;
      if (new Date(s.checkout.hold_expires_at).getTime() > Date.now()) {
        setSaved(s);
        setStep("pay");
      } else {
        sessionStorage.removeItem(storageKey);
      }
    } catch {
      /* storage unavailable: start fresh */
    }
    setReady(true);
  }, [storageKey]);

  const forget = () => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* nothing to clear */
    }
  };

  const choosePlan = (next: Plan) => {
    setPlan(next);
    // Drop any add-on that has no price for the new period.
    setAddonIds((ids) => ids.filter((id) => addons.find((a) => a.id === id)?.prices[next]));
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validateStudent(student);
    setErrors(found);
    const firstBad = Object.keys(found)[0];
    if (firstBad) {
      document.getElementById(firstBad)?.focus();
      return;
    }

    setSubmitting(true);
    setServerError(null);
    const details = cleanStudent(student);
    // Only ids and choices go to the server. It works out every price itself.
    const res = await callFunction<StartCheckoutResponse>("start-checkout", {
      room_id: roomId,
      bed_number: bed,
      student: details,
      addon_ids: addonIds,
      plan,
    });
    setSubmitting(false);

    if (res.ok) {
      const next: Saved = {
        checkout: res.data,
        email: details.email,
        addonNames: addons.filter((a) => addonIds.includes(a.id)).map((a) => a.name),
      };
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* storage unavailable: the flow still works in this tab */
      }
      setSaved(next);
      setStep("pay");
      window.scrollTo({ top: 0 });
      return;
    }

    if (res.status === 409) {
      // The bed went to someone else (or is reserved): fetch fresh availability and offer what's left in this room.
      let freeBeds: number[] = [];
      const db = getBrowserClient();
      if (db) {
        const { data } = await db.from("room_availability").select("*").eq("room_id", roomId).maybeSingle();
        const room = data as RoomAvailability | null;
        if (room) {
          const blocked = new Set([...(room.taken_beds ?? []), ...(room.reserved_beds ?? []), bed]);
          freeBeds = Array.from({ length: room.capacity }, (_, k) => k + 1).filter((b) => !blocked.has(b));
        }
      }
      setConflict({ message: res.error, freeBeds });
      window.scrollTo({ top: 0 });
      return;
    }

    setServerError(res.error);
  };

  if (plans.length === 0) {
    return (
      <StateCard title="This room isn’t priced yet" tone="warn">
        <p className="m-0">
          Prices for this room haven’t been set for the {sessionName} session, so it can’t be booked online yet. Message
          us on WhatsApp or pick another room.
        </p>
        <Link href="/#rooms" className="btn btn-ink self-start">See other rooms</Link>
      </StateCard>
    );
  }

  if (!ready) return <div className="skeleton h-[420px] rounded-[28px]" aria-busy="true" aria-label="Loading your booking" />;

  if (taken && step === "form" && !conflict) {
    return (
      <StateCard title="That bed has been taken" tone="warn">
        <p className="m-0">
          Bed {bed} in Room {roomNumber} is no longer free. Pick another bed and we’ll hold it while you pay.
        </p>
        <p className="m-0 text-sm">
          If you started paying for this bed a moment ago in another tab, finish there. Otherwise an unpaid hold clears
          itself within 15 minutes.
        </p>
        <Link href="/#rooms" className="btn btn-ink self-start">Back to rooms</Link>
      </StateCard>
    );
  }

  if (conflict) {
    return (
      <StateCard title="That bed is no longer free" tone="warn">
        <p className="m-0">{conflict.message}</p>
        <p className="m-0 text-sm">
          If you started paying for this bed a moment ago in another tab, finish there. Otherwise the hold clears itself
          within 15 minutes.
        </p>
        {conflict.freeBeds.length > 0 && (
          <div>
            <p className="m-0 mb-2 font-semibold text-ink">Still free in Room {roomNumber}:</p>
            <div className="flex flex-wrap gap-2.5">
              {conflict.freeBeds.map((b) => (
                <Link key={b} href={`/book/${roomId}/${b}`} className="btn btn-outline btn-sm">
                  Bed {b}
                </Link>
              ))}
            </div>
          </div>
        )}
        <Link href="/#rooms" className="btn btn-ink self-start">See all rooms</Link>
      </StateCard>
    );
  }

  if (step === "expired") {
    return (
      <StateCard title="Your hold ran out" tone="warn">
        <p className="m-0">
          The time to pay for Bed {bed} in Room {roomNumber} has passed, so the bed has been released. Nothing was
          charged. Pick a bed again to start over.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/#rooms" className="btn btn-ink">Pick a bed again</Link>
          {saved && (
            <Link href={`/booking/confirmed?reference=${encodeURIComponent(saved.checkout.reference)}`} className="btn btn-outline">
              I already paid
            </Link>
          )}
        </div>
      </StateCard>
    );
  }

  const paying = step === "pay" && saved;
  const lines: SummaryLine[] = paying
    ? [
        { label: "Bed", amount: saved.checkout.breakdown.room_kobo },
        ...(saved.checkout.breakdown.addons_kobo > 0
          ? [{ label: saved.addonNames.join(" + ") || "Add-ons", amount: saved.checkout.breakdown.addons_kobo }]
          : []),
        { label: "Paystack fee", amount: saved.checkout.breakdown.fee_kobo },
      ]
    : [
        { label: "Bed", amount: roomPrices[plan] ?? null },
        ...addons
          .filter((a) => addonIds.includes(a.id))
          .map((a) => ({ label: a.name, amount: a.prices[plan] ?? null })),
        { label: "Paystack fee", amount: null, note: "shown at the next step" },
      ];
  const estimate =
    (roomPrices[plan] ?? 0) +
    addons.filter((a) => addonIds.includes(a.id)).reduce((sum, a) => sum + (a.prices[plan] ?? 0), 0);

  return (
    <div className="grid items-start gap-9 min-[901px]:grid-cols-[1.15fr_.85fr]">
      {/* On phones: summary first while filling the form, pay button first once the bed is held. */}
      <div className={paying ? "" : "max-[900px]:order-2"}>
        {paying ? (
          <PaymentPanel
            checkout={saved.checkout}
            email={saved.email}
            onPaid={forget}
            onExpire={() => {
              forget();
              setStep("expired");
            }}
          />
        ) : (
          <StudentForm
            student={student}
            errors={errors}
            onChange={(key, value) => {
              setStudent((s) => ({ ...s, [key]: value }));
              if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
            }}
            plans={plans}
            plan={plan}
            onPlan={choosePlan}
            roomPrices={roomPrices}
            addons={addons}
            addonIds={addonIds}
            onToggleAddon={(id) => setAddonIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))}
            submitting={submitting}
            serverError={serverError}
            reserved={reserved}
            onSubmit={submit}
          />
        )}
      </div>

      <OrderSummary
        roomNumber={roomNumber}
        bed={bed}
        roomType={roomType}
        period={
          paying
            ? periodLabel(saved.checkout.plan ?? plan, saved.checkout.semester ?? semester, saved.checkout.session_name ?? sessionName)
            : periodLabel(plan, semester, sessionName)
        }
        lines={lines}
        totalLabel={paying ? "Total to pay" : "Subtotal"}
        total={paying ? saved.checkout.breakdown.total_kobo : estimate}
        footnote={
          paying
            ? "The Paystack fee covers the cost of processing your payment."
            : "Final prices are confirmed by our server at the next step."
        }
      />
    </div>
  );
}
