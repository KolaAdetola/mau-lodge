"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useAvailability, type AvailabilityState } from "@/lib/useAvailability";
import type { RoomAvailability } from "@/lib/types";

export type Pick = { roomId: string; roomNumber: string; bed: number };

type Ctx = AvailabilityState & {
  bedsOpen: number;
  pick: Pick | null;
  setPick: (p: Pick | null) => void;
};

const AvailabilityContext = createContext<Ctx | null>(null);

/** Shares one live availability subscription between the hero counter and the room picker. */
export function AvailabilityProvider({
  initial,
  hasInitial,
  children,
}: {
  initial: RoomAvailability[];
  hasInitial: boolean;
  children: ReactNode;
}) {
  const availability = useAvailability(initial, hasInitial);
  const [pick, setPick] = useState<Pick | null>(null);

  const value = useMemo<Ctx>(
    () => ({
      ...availability,
      bedsOpen: availability.rooms.reduce((sum, r) => sum + Math.max(0, Number(r.spaces_left)), 0),
      pick,
      setPick,
    }),
    [availability, pick],
  );

  return <AvailabilityContext.Provider value={value}>{children}</AvailabilityContext.Provider>;
}

export function useAvailabilityContext() {
  const ctx = useContext(AvailabilityContext);
  if (!ctx) throw new Error("useAvailabilityContext must be used inside <AvailabilityProvider>");
  return ctx;
}
