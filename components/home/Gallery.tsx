"use client";

import { useRef } from "react";
import Image from "next/image";
import { MOTION_OK, gsap, useGSAP } from "@/lib/gsap";
import { RevealHeading } from "@/components/ui/RevealHeading";
import type { GalleryItem } from "@/lib/types";

type Photo = { key: string; src: string; alt: string; caption: string | null };

// Bundled photos, used until the caretaker uploads a gallery.
const FALLBACK: Photo[] = [
  { key: "building", src: "/images/building.jpg", alt: "Building exterior", caption: "The building" },
  { key: "bedroom", src: "/images/bedroom.jpg", alt: "Furnished bedroom", caption: "Bedroom" },
  { key: "bathroom", src: "/images/bathroom.jpg", alt: "Bathroom", caption: "Bathroom" },
  { key: "lounge", src: "/images/lounge.jpg", alt: "Shared lounge", caption: "Lounge" },
];

// The first four photos form the prototype's mosaic; any more flow into an even grid below.
const MOSAIC = [
  "col-span-2 min-[901px]:col-span-1 min-[901px]:row-span-2",
  "",
  "",
  "min-[901px]:col-span-2",
];

function Figure({ photo, className, sizes }: { photo: Photo; className: string; sizes: string }) {
  return (
    <figure data-figure className={`relative m-0 overflow-hidden rounded-3xl bg-chip ${className}`}>
      <div data-parallax className="absolute inset-x-0 top-0 h-[120%]">
        <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" />
      </div>
      {photo.caption && (
        <figcaption className="absolute bottom-3.5 left-3.5 rounded-full bg-night/75 px-3 py-1.5 text-sm text-white backdrop-blur-[8px]">
          {photo.caption}
        </figcaption>
      )}
    </figure>
  );
}

export function Gallery({ items }: { items: GalleryItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  const photos: Photo[] =
    items.length > 0
      ? items.map((g) => ({ key: g.id, src: g.url, alt: g.caption ?? "Photo of Mau Lodge", caption: g.caption }))
      : FALLBACK;
  const mosaic = photos.slice(0, 4);
  const rest = photos.slice(4);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>("[data-figure]").forEach((figure) => {
          gsap.from(figure, {
            clipPath: "inset(30% 30% 30% 30% round 24px)",
            duration: 1.3,
            ease: "expo.out",
            scrollTrigger: { trigger: figure, start: "top 88%" },
          });
          gsap.fromTo(
            figure.querySelector("[data-parallax]"),
            { yPercent: -10 },
            { yPercent: 0, ease: "none", scrollTrigger: { trigger: figure, start: "top bottom", end: "bottom top", scrub: true } },
          );
        });
      });
    },
    { scope: root, dependencies: [photos.length] },
  );

  return (
    <section id="gallery" className="block-pad !pt-0">
      <div ref={root} className="wrap">
        <RevealHeading text="Have a look around." />
        <p className="sub">Clean rooms, a shared lounge and tiled bathrooms.</p>

        <div className="grid grid-cols-2 gap-4 [grid-auto-rows:180px] min-[901px]:grid-cols-[1.2fr_.8fr_.8fr] min-[901px]:[grid-auto-rows:260px]">
          {mosaic.map((p, i) => (
            <Figure key={p.key} photo={p} className={mosaic.length === 4 ? MOSAIC[i] : ""} sizes="(max-width: 900px) 100vw, 520px" />
          ))}
        </div>

        {rest.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-4 [grid-auto-rows:180px] min-[901px]:grid-cols-3 min-[901px]:[grid-auto-rows:260px]">
            {rest.map((p) => (
              <Figure key={p.key} photo={p} className="" sizes="(max-width: 900px) 50vw, 400px" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
