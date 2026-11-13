"use client";

import ScrollVelocity from "@/components/bits/ScrollVelocity";
import { BoltIcon, BusIcon, ParkingIcon, ShieldIcon, SofaIcon, WaterIcon, WifiIcon } from "@/components/ui/icons";

const ITEMS = [
  { Icon: BoltIcon, label: "Steady electricity" },
  { Icon: WaterIcon, label: "Constant water" },
  { Icon: WifiIcon, label: "Wi‑Fi" },
  { Icon: ShieldIcon, label: "24/7 security" },
  { Icon: SofaIcon, label: "Fully furnished" },
  { Icon: BusIcon, label: "Campus shuttle" },
  { Icon: ParkingIcon, label: "Parking" },
];

/** Amenities ticker. Drifts on its own and speeds up with the scroll. */
export function Ticker() {
  const row = (
    <span className="inline-flex items-center gap-14 pr-14">
      {ITEMS.map(({ Icon, label }) => (
        <span key={label} className="inline-flex items-center gap-3.5">
          <Icon size={26} className="text-sky-deep" />
          {label}
        </span>
      ))}
    </span>
  );

  return (
    <div className="overflow-hidden border-b border-line bg-paper py-[22px] text-ink">
      {/* Screen readers get a plain list; the moving copies are decorative. */}
      <ul className="sr-only">
        {ITEMS.map((i) => (
          <li key={i.label}>{i.label}</li>
        ))}
      </ul>
      <div aria-hidden="true">
        <ScrollVelocity
          texts={[row]}
          velocity={55}
          numCopies={4}
          fontSize="clamp(22px, 2.6vw, 34px)"
          fontWeight={500}
          scrollerClassName="!font-display !tracking-[-0.01em] !drop-shadow-none"
          scrollerStyle={{ lineHeight: 1.2 }}
        />
      </div>
    </div>
  );
}
