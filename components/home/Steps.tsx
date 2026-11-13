"use client";

import { useRef } from "react";
import { MOTION_OK, gsap, useGSAP } from "@/lib/gsap";
import { RevealHeading } from "@/components/ui/RevealHeading";

export function Steps({ holdMinutes }: { holdMinutes: number }) {
  const root = useRef<HTMLDivElement>(null);

  const steps = [
    { title: "Pick a bed", text: `Choose your room type and a free bed. We hold it for ${holdMinutes} minutes.` },
    { title: "Pay online", text: "Pay securely with card, transfer or USSD through Paystack. Add laundry or food if you want." },
    { title: "Move in", text: "Your room number and receipt arrive instantly. Show them to the caretaker on arrival." },
  ];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const trigger = { trigger: root.current, start: "top 82%" };
        gsap.from("[data-step]", { opacity: 0, y: 30, duration: 1, ease: "expo.out", stagger: 0.12, scrollTrigger: trigger });
        gsap.from("[data-step-n]", { textContent: 0, snap: { textContent: 1 }, duration: 0.8, stagger: 0.12, scrollTrigger: trigger });
      });
    },
    { scope: root },
  );

  return (
    <section className="block-pad !pt-0">
      <div className="wrap">
        <RevealHeading text="Booked in three steps." />
        <p className="sub">
          No queues at the office, no cash. Every payment goes through Paystack and comes with a receipt.
        </p>
        <div ref={root} className="grid gap-9 min-[901px]:grid-cols-3 min-[901px]:gap-5">
          {steps.map((s, i) => (
            <div key={s.title} data-step className="border-t-2 border-ink pt-6">
              <div
                data-step-n
                aria-hidden="true"
                className="font-display text-[64px] font-bold leading-none tracking-[-0.04em] text-sky-deep"
              >
                {i + 1}
              </div>
              <h3 className="mb-2 mt-4 font-display text-[26px] font-bold tracking-[-0.01em]">
                <span className="sr-only">Step {i + 1}: </span>
                {s.title}
              </h3>
              <p className="m-0 text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
