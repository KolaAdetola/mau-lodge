"use client";

import type { FormEvent } from "react";
import { Field } from "@/components/ui/Field";
import { PLAN_LABEL, type StudentDetails, type StudentErrors } from "@/lib/checkout";
import type { AddonWithPrice } from "@/lib/data";
import { formatNaira } from "@/lib/money";
import type { Plan, PlanPrices } from "@/lib/types";

const PLAN_NOTE: Record<Plan, string> = {
  semester: "Pay for this semester now. You get first refusal on your bed for the next one.",
  year: "Pay once and keep your bed for both semesters.",
};

/** Step 1 of checkout: who is booking, for how long, and which add-ons. */
export function StudentForm({
  student,
  errors,
  onChange,
  plans,
  plan,
  onPlan,
  roomPrices,
  addons,
  addonIds,
  onToggleAddon,
  submitting,
  serverError,
  reserved,
  onSubmit,
}: {
  student: StudentDetails;
  errors: StudentErrors;
  onChange: (key: keyof StudentDetails, value: string) => void;
  plans: Plan[];
  plan: Plan;
  onPlan: (plan: Plan) => void;
  roomPrices: PlanPrices;
  addons: AddonWithPrice[];
  addonIds: string[];
  onToggleAddon: (id: string) => void;
  submitting: boolean;
  serverError: string | null;
  reserved: boolean;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  const text = (key: keyof StudentDetails) => ({
    name: key,
    value: student[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(key, e.target.value),
  });
  const pricedAddons = addons.filter((a) => a.prices[plan]);
  const legend = "mb-3 p-0 font-display text-[22px] font-bold tracking-[-0.01em]";

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-9">
      {reserved && (
        <p className="m-0 rounded-[22px] bg-warn-bg px-[22px] py-4 text-[15px] text-warn">
          This bed is reserved for its current resident. If that’s you, use the same email as your last booking.
        </p>
      )}

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={legend}>Your details</legend>
        <div className="grid gap-4 min-[521px]:grid-cols-2">
          <Field label="Full name" autoComplete="name" className="min-[521px]:col-span-2" required {...text("full_name")} />
          <Field
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            hint="Your receipt goes here."
            required
            {...text("email")}
          />
          <Field label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="08012345678" required {...text("phone")} />
          <Field label="School" optional autoComplete="organization" {...text("school")} />
          <Field label="Level" optional placeholder="e.g. 200 level" {...text("level")} />
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={legend}>Parent or sponsor</legend>
        <div className="grid gap-4 min-[521px]:grid-cols-2">
          <Field label="Their name" optional {...text("sponsor_name")} />
          <Field label="Their phone number" optional type="tel" inputMode="tel" placeholder="08012345678" {...text("sponsor_phone")} />
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={legend}>How long are you paying for?</legend>
        <div className={`grid gap-3 ${plans.length > 1 ? "min-[521px]:grid-cols-2" : ""}`}>
          {plans.map((p) => (
            <label
              key={p}
              className={`flex cursor-pointer flex-col gap-1 rounded-[22px] border px-5 py-4 transition-[border-color,box-shadow] duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky ${
                plan === p ? "border-sky-deep shadow-[0_0_0_3px_rgba(43,142,224,.18)]" : "border-line"
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 font-semibold">
                  <input
                    type="radio"
                    name="plan"
                    value={p}
                    checked={plan === p}
                    onChange={() => onPlan(p)}
                    className="size-5 accent-sky-deep"
                  />
                  {PLAN_LABEL[p]}
                </span>
                <span className="font-display text-xl font-bold tabular-nums">{formatNaira(roomPrices[p])}</span>
              </span>
              <span className="text-sm text-muted">{PLAN_NOTE[p]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={legend}>Add-ons</legend>
        {pricedAddons.length === 0 ? (
          <p className="m-0 text-muted">No add-ons are on offer for this period yet. You can ask the caretaker later.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {pricedAddons.map((a) => {
              const on = addonIds.includes(a.id);
              return (
                <label
                  key={a.id}
                  className={`flex min-h-[60px] cursor-pointer items-center justify-between gap-3 rounded-[22px] border px-5 py-3.5 transition-[border-color,box-shadow] duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky ${
                    on ? "border-sky-deep shadow-[0_0_0_3px_rgba(43,142,224,.18)]" : "border-line"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input type="checkbox" checked={on} onChange={() => onToggleAddon(a.id)} className="size-5 accent-sky-deep" />
                    <span>
                      <span className="block font-semibold">{a.name}</span>
                      {a.description && <span className="block text-sm text-muted">{a.description}</span>}
                    </span>
                  </span>
                  <span className="font-display text-xl font-bold tabular-nums">+{formatNaira(a.prices[plan])}</span>
                </label>
              );
            })}
            <p className="m-0 text-sm text-muted">Add-ons run for the same period as your bed.</p>
          </div>
        )}
      </fieldset>

      {serverError && (
        <p role="alert" className="m-0 rounded-[22px] bg-danger-bg px-[22px] py-4 text-[15px] text-danger">
          {serverError}
        </p>
      )}

      <div>
        <button type="submit" disabled={submitting} className="btn btn-ink w-full min-[521px]:w-auto">
          {submitting ? "Holding your bed…" : "Hold my bed and continue"}
        </button>
        <p className="m-0 mt-3 text-sm text-muted">
          Nothing is charged yet. You’ll see the full total, including the Paystack fee, before you pay.
        </p>
      </div>
    </form>
  );
}
