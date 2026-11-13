"use client";

import { useEffect, useRef, useState } from "react";

/** Counts down to the moment the bed hold runs out, then calls onExpire once. */
export function HoldCountdown({ expiresAt, onExpire }: { expiresAt: string; onExpire: () => void }) {
  const end = new Date(expiresAt).getTime();
  const [left, setLeft] = useState(() => Math.max(0, end - Date.now()));
  const fired = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, end - Date.now());
      setLeft(ms);
      if (ms === 0 && !fired.current) {
        fired.current = true;
        onExpireRef.current();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [end]);

  const total = Math.ceil(left / 1000);
  const mm = Math.floor(total / 60);
  const ss = String(total % 60).padStart(2, "0");
  const low = total <= 120;

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-[22px] px-[22px] py-4 ${low ? "bg-warn-bg text-warn" : "bg-chip text-ink"}`}
    >
      <span className="text-[15px]">Your bed is held for</span>
      {/* The visible clock ticks every second; screen readers get a calm summary instead. */}
      <span aria-hidden="true" className="font-display text-[28px] font-bold tabular-nums leading-none">
        {mm}:{ss}
      </span>
      <span className="sr-only" role="timer">
        {mm} minutes left to pay
      </span>
    </div>
  );
}
