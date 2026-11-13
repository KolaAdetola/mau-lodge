"use client";

import { useRef } from "react";
import { MOTION_OK, gsap, useGSAP } from "@/lib/gsap";
import { HomeIcon } from "@/components/ui/icons";
import { RevealHeading } from "@/components/ui/RevealHeading";
import { mapsHref, prettyPhone, telHref, type Contact } from "@/lib/site";
import type { LocationContent } from "@/lib/types";

export function Location({ contact, location }: { contact: Contact; location: LocationContent }) {
  const map = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from("[data-pin]", {
          y: -60,
          opacity: 0,
          duration: 1.2,
          ease: "bounce.out",
          scrollTrigger: { trigger: map.current, start: "top 75%" },
        });
        gsap.from("path", {
          strokeDasharray: 800,
          strokeDashoffset: 800,
          duration: 2,
          ease: "power2.out",
          stagger: 0.08,
          scrollTrigger: { trigger: map.current, start: "top 80%" },
        });
      });
    },
    { scope: map },
  );

  return (
    <section id="location" className="block-pad !pt-0">
      <div className="wrap grid items-stretch gap-7 min-[901px]:grid-cols-2">
        <div ref={map} aria-hidden="true" className="relative min-h-[380px] overflow-hidden rounded-[28px] bg-night">
          <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
            <g stroke="rgba(108,194,255,.18)" strokeWidth="1.2" fill="none">
              <path d="M-20 90 C150 70 300 140 620 110" />
              <path d="M-20 210 C180 230 380 170 620 220" />
              <path d="M-20 330 C200 300 400 360 620 320" />
              <path d="M120 -20 C140 120 90 260 130 420" />
              <path d="M300 -20 C280 140 330 280 300 420" />
              <path d="M470 -20 C500 120 450 260 480 420" />
            </g>
            <g stroke="rgba(108,194,255,.4)" strokeWidth="3" fill="none">
              <path d="M-20 210 C180 230 380 170 620 220" />
            </g>
          </svg>
          <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-full">
            <div data-pin className="flex flex-col items-center gap-2">
              <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-night">Mau Lodge</span>
              <span className="flex size-14 items-center justify-center rounded-full bg-sky text-night shadow-[0_0_0_12px_rgba(108,194,255,.18),0_0_0_26px_rgba(108,194,255,.08)]">
                <HomeIcon size={24} />
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 rounded-[28px] border border-line bg-card p-9">
          <RevealHeading text="Find us in Idu." className="h2 !mb-0" />
          <address className="font-display text-[30px] not-italic leading-[1.15] tracking-[-0.02em]">
            {contact.address}
          </address>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-muted">
            {location.to_campus && (
              <>
                <dt className="font-semibold text-ink">To campus</dt>
                <dd className="m-0">{location.to_campus}</dd>
              </>
            )}
            {location.shuttle && (
              <>
                <dt className="font-semibold text-ink">Shuttle</dt>
                <dd className="m-0">{location.shuttle}</dd>
              </>
            )}
            <dt className="self-center font-semibold text-ink">Call</dt>
            <dd className="m-0 flex flex-wrap gap-x-4">
              {contact.phones.map((p) => (
                <a key={p} href={telHref(p)} className="inline-flex min-h-11 items-center">
                  {prettyPhone(p)}
                </a>
              ))}
            </dd>
          </dl>
          <div className="mt-auto flex flex-wrap gap-3.5">
            <a href={mapsHref(contact.address)} target="_blank" rel="noopener noreferrer" className="btn btn-ink max-[520px]:w-full">
              Get directions
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
