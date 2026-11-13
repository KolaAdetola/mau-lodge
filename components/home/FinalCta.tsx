"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { MagnetButton } from "@/components/ui/MagnetButton";
import { RevealHeading } from "@/components/ui/RevealHeading";

// WebGL background: client only, loaded after the rest of the page.
const Threads = dynamic(() => import("@/components/bits/Threads"), { ssr: false });

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-night py-[clamp(100px,14vw,180px)] text-center text-white">
      <div aria-hidden="true" className="absolute inset-0 opacity-70">
        <Threads color="#6CC2FF" accentColor="#2B8EE0" amplitude={1} distance={0.2} enableMouseInteraction />
      </div>
      <div className="wrap relative z-[2]">
        <RevealHeading
          text="Your bed is one tap away."
          className="mx-auto mb-6 max-w-[12ch] font-display text-[clamp(44px,7vw,104px)] font-bold leading-[0.95] tracking-[-0.035em] [font-variation-settings:'opsz'_96] !text-center"
        />
        <p className="mx-auto mb-10 mt-0 max-w-[480px] text-[#C3D0F5]">
          Beds go fast before resumption. Grab yours now, or come see the place first.
        </p>
        <div className="flex flex-wrap justify-center gap-3.5 max-[520px]:flex-col">
          <MagnetButton>
            <Link href="#rooms" className="btn btn-sky max-[520px]:w-full">
              See available beds
            </Link>
          </MagnetButton>
          <Link href="/inspection" className="btn btn-ghost max-[520px]:w-full">
            Book an inspection
          </Link>
        </div>
      </div>
    </section>
  );
}
