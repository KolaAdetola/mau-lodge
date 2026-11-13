import type { ComponentType } from "react";
import { FoodIcon, LaundryIcon, PlusIcon } from "@/components/ui/icons";
import { RevealHeading } from "@/components/ui/RevealHeading";
import type { AddonWithPrice } from "@/lib/data";
import { PlanPrice } from "@/components/ui/PlanPrice";

// Icon and copy from the approved prototype for the two launch add-ons; others fall back to the database text.
const KNOWN: Record<string, { Icon: ComponentType<{ size?: number }>; text: string }> = {
  laundry: { Icon: LaundryIcon, text: "Hand in your clothes, get them back clean and folded." },
  food: { Icon: FoodIcon, text: "A meal subscription so you can focus on school, not on cooking." },
};

export function Addons({ addons, yearAvailable }: { addons: AddonWithPrice[]; yearAvailable: boolean }) {
  return (
    <section id="addons" className="block-pad">
      <div className="wrap">
        <RevealHeading text="Less to worry about." />
        <p className="sub">
          Add these when you pay for your bed. They run for the same period as your bed: one semester or the full
          year.
        </p>

        {addons.length === 0 ? (
          <p className="m-0 rounded-[28px] border border-line bg-card p-9 text-muted">
            Add-ons for this session will be listed here soon. Ask us on WhatsApp if you need laundry or meals.
          </p>
        ) : (
          <div className="grid gap-5 min-[901px]:grid-cols-2">
            {addons.map((a) => {
              const known = KNOWN[a.name.trim().toLowerCase()];
              const Icon = known?.Icon ?? PlusIcon;
              return (
                <div
                  key={a.id}
                  className="flex min-h-[260px] flex-col gap-3 rounded-[28px] border border-line bg-card p-9"
                >
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-chip text-sky-deep">
                    <Icon size={28} />
                  </div>
                  <h3 className="m-0 mt-3 font-display text-[32px] font-bold tracking-[-0.02em]">{a.name}</h3>
                  <p className="m-0 text-muted">{known?.text ?? a.description}</p>
                  <div className="mt-auto font-display text-[26px] font-semibold text-ink">
                    <PlanPrice prices={a.prices} yearAvailable={yearAvailable} mutedClass="text-muted" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
