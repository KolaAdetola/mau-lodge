"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import type { Photo } from "@/lib/types";

/**
 * The photo strip on a room type's card. One photo shows as a plain image;
 * several become a swipeable strip with arrows and dots.
 */
export function TypePhotos({ photos, label }: { photos: Photo[]; label: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const many = photos.length > 1;

  const go = (n: number) => {
    const el = strip.current;
    if (!el) return;
    const next = (n + photos.length) % photos.length;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? "instant" : "smooth" });
  };

  const arrow =
    "absolute top-1/2 z-[2] flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-night/70 text-white backdrop-blur-[8px] hover:bg-night";

  return (
    <div
      role={many ? "group" : undefined}
      aria-roledescription={many ? "carousel" : undefined}
      aria-label={many ? `Photos of ${label}` : undefined}
      className="absolute inset-0"
    >
      <div
        ref={strip}
        tabIndex={many ? 0 : undefined}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(index + 1);
          if (e.key === "ArrowLeft") go(index - 1);
        }}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((p, i) => (
          <div key={p.src} className="relative size-full flex-none snap-start" aria-hidden={many && i !== index ? true : undefined}>
            <Image src={p.src} alt={p.alt} fill sizes="(max-width: 900px) 100vw, 540px" className="object-cover" />
            {p.caption && (
              <span className="absolute left-3.5 top-3.5 rounded-full bg-night/75 px-3 py-1.5 text-sm text-white backdrop-blur-[8px]">
                {p.caption}
              </span>
            )}
          </div>
        ))}
      </div>

      {many && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous photo" className={`${arrow} left-3`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next photo" className={`${arrow} right-3`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-[2] flex justify-center gap-1.5" aria-hidden="true">
            {photos.map((p, i) => (
              <span key={p.src} className={`h-1.5 rounded-full transition-[width,background] duration-300 ${i === index ? "w-5 bg-white" : "w-1.5 bg-white/50"}`} />
            ))}
          </div>
          <span className="sr-only" aria-live="polite">Photo {index + 1} of {photos.length}</span>
        </>
      )}
    </div>
  );
}
