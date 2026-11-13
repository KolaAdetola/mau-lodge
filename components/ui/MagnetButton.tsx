"use client";

import type { ReactNode } from "react";
import Magnet from "@/components/bits/Magnet";

/** Wraps a primary button so it leans toward the pointer. Full width on small phones, like the buttons inside. */
export function MagnetButton({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <Magnet padding={40} magnetStrength={4} wrapperClassName={`max-[520px]:!block max-[520px]:w-full ${className}`}>
      {children}
    </Magnet>
  );
}
