"use client";

import Link from "next/link";
import CountUp from "@/components/bits/CountUp";
import { useAvailabilityContext } from "@/components/rooms/AvailabilityProvider";

/** The live "beds open this session" pill in the hero. */
export function BedsOpenBadge({ bookingsOpen }: { bookingsOpen: boolean }) {
  const { bedsOpen, loading, error, rooms } = useAvailabilityContext();
  const unknown = loading || (error !== null && rooms.length === 0);

  const shell =
    "flex min-h-[60px] items-center gap-3.5 rounded-full border border-white/20 bg-white/10 py-2.5 pl-5 pr-2.5 backdrop-blur-[14px]";

  if (!bookingsOpen) {
    return (
      <div className={shell}>
        <span aria-hidden="true" className="size-2.5 rounded-full bg-[#FFC670]" />
        <small className="text-sm text-[#D3DCF7]">Bookings open soon</small>
        <Link href="/inspection" className="btn btn-light !h-11 !px-4 !text-sm">
          Visit first
        </Link>
      </div>
    );
  }

  return (
    <div className={shell} aria-live="polite">
      <span aria-hidden="true" className="pulse-dot size-2.5 rounded-full bg-[#3EE08A]" />
      <span className="mr-1 font-display text-[26px] font-bold leading-none">
        {unknown ? "—" : <CountUp to={bedsOpen} duration={1.6} delay={1.2} trigger="load" />}
      </span>
      <small className="text-sm text-[#D3DCF7]">
        {unknown ? "checking beds" : bedsOpen === 1 ? "bed open this session" : "beds open this session"}
      </small>
      <Link href="#rooms" className="btn btn-light !h-11 !px-4 !text-sm">
        Choose
      </Link>
    </div>
  );
}
