"use client";

import { useRef } from "react";
import SpotlightCard from "@/components/bits/SpotlightCard";
import { MOTION_OK, gsap, useGSAP } from "@/lib/gsap";
import { BoltIcon, BusIcon, ParkingIcon, ShieldIcon, SofaIcon, WaterIcon, WifiIcon } from "@/components/ui/icons";
import { RevealHeading } from "@/components/ui/RevealHeading";

const FEATURES = [
  { Icon: BoltIcon, title: "Steady electricity", text: "Study at night, charge everything, keep the fan on.", wide: true },
  { Icon: WaterIcon, title: "Constant water", text: "Running taps, every day." },
  { Icon: WifiIcon, title: "Wi‑Fi", text: "Online classes and assignments, sorted." },
  { Icon: ShieldIcon, title: "24/7 security", text: "Someone on watch at all hours." },
  { Icon: SofaIcon, title: "Fully furnished", text: "Move in with just your bags." },
  { Icon: ParkingIcon, title: "Parking", text: "Space for visitors and residents." },
  { Icon: BusIcon, title: "Transportation", text: "A shuttle to campus." },
];

export function Included() {
  const grid = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from("[data-feat]", {
          opacity: 0,
          y: 40,
          duration: 1,
          ease: "expo.out",
          stagger: 0.06,
          scrollTrigger: { trigger: grid.current, start: "top 80%" },
        });
      });
    },
    { scope: grid },
  );

  return (
    <section id="included" className="block-pad relative overflow-hidden bg-night text-white">
      <div className="wrap">
        <RevealHeading text="Everything you need is already here." />
        <p className="sub !text-[#AFC0EE]">No generator money, no water runs. It’s all part of your rent.</p>

        <div
          ref={grid}
          className="grid grid-cols-1 gap-px overflow-hidden rounded-[28px] border border-sky/18 bg-sky/18 min-[521px]:grid-cols-2 min-[901px]:grid-cols-4"
        >
          {FEATURES.map(({ Icon, title, text, wide }) => (
            <div key={title} data-feat className={wide ? "min-[521px]:col-span-2" : ""}>
              <SpotlightCard
                theme="dark"
                spotlightColor="rgba(108, 194, 255, 0.55)"
                spotlightSize={400}
                intensity={0.3}
                borderGlow={0}
                style={
                  {
                    "--spotlight-card-surface": "var(--color-night)",
                    "--spotlight-card-border": "transparent",
                    "--spotlight-card-shadow": "none",
                  } as React.CSSProperties
                }
                className="flex h-full min-h-[210px] flex-col justify-between gap-6 !rounded-none !px-7 !py-8"
              >
                <Icon size={34} strokeWidth={1.6} className="text-sky" />
                <div>
                  <h3 className="m-0 font-display text-2xl font-semibold tracking-[-0.01em]">{title}</h3>
                  <p className="m-0 mt-1.5 text-[15px] text-[#AFC0EE]">{text}</p>
                </div>
              </SpotlightCard>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
