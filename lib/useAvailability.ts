"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getBrowserClient } from "./supabase/client";
import type { RoomAvailability } from "./types";

export type AvailabilityState = {
  rooms: RoomAvailability[];
  /** True only while there is nothing to show yet. */
  loading: boolean;
  /** Set when the latest refresh failed. Older data, if any, stays on screen. */
  error: string | null;
  /** True once the Realtime channel is connected. */
  live: boolean;
  refresh: () => Promise<void>;
};

/**
 * Live bed availability for the current session.
 * Starts from the server-rendered rows, then refetches `room_availability`
 * whenever the `availability_ticks` row is bumped (any booking change).
 */
export function useAvailability(initial: RoomAvailability[], hasInitial: boolean): AvailabilityState {
  const [rooms, setRooms] = useState(initial);
  const [loading, setLoading] = useState(!hasInitial);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const inFlight = useRef<Promise<void> | null>(null);

  const refresh = useCallback(() => {
    const db = getBrowserClient();
    if (!db) {
      setLoading(false);
      setError("The site isn't connected to its database yet.");
      return Promise.resolve();
    }
    inFlight.current ??= (async () => {
      const { data, error: err } = await db.from("room_availability").select("*").order("room_number");
      if (err) {
        setError("Couldn't refresh bed availability. Check your connection and try again.");
      } else {
        setRooms((data ?? []) as RoomAvailability[]);
        setError(null);
      }
      setLoading(false);
      inFlight.current = null;
    })();
    return inFlight.current;
  }, []);

  useEffect(() => {
    const db = getBrowserClient();
    void refresh();
    if (!db) return;

    const channel = db
      .channel("availability")
      .on("postgres_changes", { event: "*", schema: "public", table: "availability_ticks" }, () => void refresh())
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    // Safety net for missed events: refetch when the tab comes back, and once a minute.
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => document.visibilityState === "visible" && void refresh(), 60_000);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
      void db.removeChannel(channel);
    };
  }, [refresh]);

  return { rooms, loading, error, live, refresh };
}
