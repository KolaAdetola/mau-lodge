"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { useAvailabilityContext, type Pick } from "./AvailabilityProvider";

/** Slides up from the bottom once a free bed is picked: "Bed X, Room Y — Continue". */
export function ContinueBar() {
  const { pick } = useAvailabilityContext();
  const ref = useRef<HTMLDivElement>(null);
  // Keep the last pick on screen while the bar slides away.
  const [shown, setShown] = useState<Pick | null>(pick);

  useEffect(() => {
    if (pick) setShown(pick);
  }, [pick]);

  // Start parked below the screen. GSAP owns the transform from here on.
  useLayoutEffect(() => {
    gsap.set(ref.current, { yPercent: 160, autoAlpha: 0 });
  }, []);

  useEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (pick) {
      gsap.to(bar, { yPercent: 0, autoAlpha: 1, duration: reduce ? 0 : 0.6, ease: "expo.out", overwrite: true });
    } else {
      gsap.to(bar, {
        yPercent: 160,
        autoAlpha: 0,
        duration: reduce ? 0 : 0.4,
        ease: "power3.in",
        overwrite: true,
        onComplete: () => setShown(null),
      });
    }
  }, [pick]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(20px+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4">
      <div
        ref={ref}
        role="status"
        aria-live="polite"
        style={{ visibility: "hidden" }}
        className="pointer-events-auto flex w-max max-w-full items-center gap-5 rounded-full border border-sky/25 bg-night py-2.5 pl-[26px] pr-2.5 text-white shadow-[0_20px_50px_rgba(6,12,46,.45)] max-[520px]:w-full max-[520px]:flex-col max-[520px]:gap-3 max-[520px]:rounded-3xl max-[520px]:p-4 max-[520px]:text-center"
      >
        {shown && (
          <>
            <span className="text-[15px]">
              <b className="font-display font-semibold">
                Bed {shown.bed}, Room {shown.roomNumber}
              </b>
            </span>
            <Link
              href={`/book/${shown.roomId}/${shown.bed}`}
              tabIndex={pick ? 0 : -1}
              className="btn btn-sky !h-[46px] max-[520px]:w-full"
            >
              Continue
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
