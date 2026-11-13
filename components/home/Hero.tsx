"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MOTION_OK, gsap, useGSAP } from "@/lib/gsap";
import { PinIcon } from "@/components/ui/icons";
import { MagnetButton } from "@/components/ui/MagnetButton";
import type { Photo } from "@/lib/types";
import { BedsOpenBadge } from "./BedsOpenBadge";

// Bundled photos, used until the caretaker uploads hero photos in the admin.
const FALLBACK_SLIDES = [
  { src: "/images/building.jpg", alt: "The Mau Lodge building", label: "The building" },
  { src: "/images/lounge.jpg", alt: "The shared lounge", label: "Lounge" },
  { src: "/images/bedroom.jpg", alt: "A furnished bedroom", label: "Bedroom" },
  { src: "/images/bathroom.jpg", alt: "A tiled bathroom", label: "Bathroom" },
];
const HOLD = 6; // seconds each photo stays up
const TITLE = "A room worth coming home to.";

export function Hero({ bookingsOpen, banner, photos }: { bookingsOpen: boolean; banner: string | null; photos: Photo[] }) {
  // The caption doubles as the short label under the progress bar.
  const SLIDES =
    photos.length > 0
      ? photos.map((p, i) => ({ src: p.src, alt: p.alt, label: p.caption ?? `Photo ${i + 1}` }))
      : FALLBACK_SLIDES;
  const root = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(0);
  // Replaced by the animated version when motion is allowed.
  const goRef = useRef<(n: number) => void>((n) => setCurrent(n));

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const el = root.current!;
        const slides = gsap.utils.toArray<HTMLElement>("[data-slide]", el);
        const fills = gsap.utils.toArray<HTMLElement>("[data-fill]", el);
        const wrap = el.querySelector<HTMLElement>("[data-slides]")!;
        let i = 0;

        // ----- Photo carousel: crossfade, slow zoom, progress bar under each label -----
        gsap.set(slides, { autoAlpha: 0, zIndex: 1 });
        gsap.set(slides[0], { autoAlpha: 1 });

        const go = (n: number) => {
          const next = slides[n];
          const old = i;
          i = n;
          setCurrent(n);
          gsap.killTweensOf(fills);
          fills.forEach((f, k) => gsap.set(f, { scaleX: k < n ? 1 : 0 }));
          if (old !== n) {
            gsap.set(slides, { zIndex: 1 });
            gsap.set(next, { zIndex: 2 });
            gsap.fromTo(
              next,
              { autoAlpha: 0 },
              {
                autoAlpha: 1,
                duration: 1.4,
                ease: "power2.inOut",
                overwrite: true,
                onComplete: () => slides.forEach((s) => s !== next && gsap.set(s, { autoAlpha: 0 })),
              },
            );
          }
          gsap.fromTo(
            next.querySelector("img"),
            { scale: 1.14, xPercent: old < n ? 2 : -2 },
            { scale: 1, xPercent: 0, duration: HOLD + 1.6, ease: "none", overwrite: true },
          );
          gsap.fromTo(
            fills[n],
            { scaleX: 0 },
            { scaleX: 1, duration: HOLD, ease: "none", onComplete: () => go((i + 1) % slides.length) },
          );
        };
        goRef.current = go;
        go(0);

        // ----- One orchestrated load sequence: nav, headline words, supporting copy, photo -----
        const navItems = document.querySelectorAll("[data-nav-item]");
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.fromTo(navItems, { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.06 })
          .fromTo(
            "[data-word]",
            { y: 0, yPercent: 110, rotate: 4 },
            { yPercent: 0, rotate: 0, duration: 1.2, stagger: 0.07 },
            "-=.6",
          )
          .fromTo(
            "[data-hero-in]",
            { y: 24, opacity: 0, filter: "blur(8px)" },
            { y: 0, opacity: 1, filter: "blur(0px)", duration: 1, stagger: 0.1, clearProps: "filter" },
            "-=.9",
          )
          .fromTo(wrap, { scale: 1.15 }, { scale: 1, duration: 2.4 }, 0);

        gsap.to(wrap, {
          yPercent: 12,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
        });

        return () => {
          goRef.current = (n) => setCurrent(n);
        };
      });
    },
    { scope: root, dependencies: [SLIDES.map((s) => s.src).join("|")], revertOnUpdate: true },
  );

  return (
    <header
      ref={root}
      id="top"
      aria-roledescription="carousel"
      aria-label="Photos of Mau Lodge"
      className="relative flex min-h-svh items-end overflow-hidden bg-night pb-8 pt-[120px] text-white min-[901px]:pb-12 min-[901px]:pt-[140px]"
    >
      <div data-slides className="absolute inset-0">
        {SLIDES.map((s, i) => (
          <div
            key={s.src}
            data-slide
            className={`absolute inset-0 ${i === current ? "visible opacity-100" : "invisible opacity-0"}`}
          >
            <Image
              src={s.src}
              alt={s.alt}
              fill
              priority={i === 0}
              quality={85}
              sizes="100vw"
              className="origin-[60%_50%] object-cover"
            />
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(90deg,rgba(6,12,46,.9)_0%,rgba(6,12,46,.62)_48%,rgba(6,12,46,.28)_100%),linear-gradient(0deg,rgba(6,12,46,.92)_0%,rgba(6,12,46,0)_50%)]"
      />

      <div className="wrap relative z-[4]">
        {banner && (
          <p
            data-hero-in
            role="status"
            className="intro m-0 mb-5 inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[15px] text-white backdrop-blur-[14px]"
          >
            <span aria-hidden="true" className="size-2 flex-none rounded-full bg-sky" />
            {banner}
          </p>
        )}
        <div data-hero-in className="intro mb-6 flex items-center gap-2.5 text-[15px] text-[#BFD0F5]">
          <PinIcon size={18} className="flex-none text-sky" />
          Boys hostel in Ochacho Estate, Idu
        </div>

        <h1
          aria-label={TITLE}
          className="m-0 mb-7 max-w-[11ch] font-display text-[clamp(52px,8vw,124px)] font-bold leading-[0.93] tracking-[-0.04em] [font-variation-settings:'opsz'_96]"
        >
          {TITLE.split(" ").map((word, i) => (
            <span key={i} aria-hidden="true">
              <span className="-mb-[0.08em] inline-block overflow-hidden pb-[0.08em] align-top">
                <span data-word className="intro-word inline-block will-change-transform">
                  {word}
                </span>
              </span>{" "}
            </span>
          ))}
        </h1>

        <p data-hero-in className="intro m-0 mb-9 max-w-[520px] text-[clamp(17px,1.5vw,20px)] text-[#D3DCF7]">
          Fully furnished rooms for male students, with steady electricity, constant water, Wi‑Fi and security around
          the clock. Pick your bed, pay online, and it’s yours.
        </p>

        <div data-hero-in className="intro flex flex-wrap gap-3.5 max-[520px]:flex-col">
          <MagnetButton>
            <Link href="#rooms" className="btn btn-sky max-[520px]:w-full">
              See available beds
            </Link>
          </MagnetButton>
          <Link href="/inspection" className="btn btn-ghost max-[520px]:w-full">
            Book an inspection
          </Link>
        </div>

        <div
          data-hero-in
          className="intro mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-white/18 pt-6 min-[901px]:mt-16"
        >
          <BedsOpenBadge bookingsOpen={bookingsOpen} />

          <div role="group" aria-label="Choose a photo" className="flex gap-2.5 max-[900px]:w-full max-[900px]:justify-between">
            {SLIDES.map((s, i) => (
              <button
                key={s.src}
                type="button"
                aria-current={i === current}
                aria-label={`Show photo: ${s.label}`}
                onClick={() => goRef.current(i)}
                className={`flex min-h-11 w-[110px] cursor-pointer flex-col justify-center gap-2.5 border-0 bg-transparent py-2.5 text-left text-sm font-medium max-[900px]:w-auto max-[900px]:min-w-0 max-[900px]:flex-1 max-[900px]:text-[13px] ${
                  i === current ? "text-white" : "text-[#BFD0F5]"
                }`}
              >
                <span className="block truncate">{s.label}</span>
                <span className="block h-0.5 overflow-hidden rounded-sm bg-white/25">
                  <span
                    data-fill
                    className={`block h-full w-full origin-left bg-sky ${i === current ? "scale-x-100" : "scale-x-0"}`}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
