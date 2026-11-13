"use client";

import { useCallback, useEffect, useRef, type KeyboardEvent } from "react";
import { gsap } from "@/lib/gsap";
import type { RoomType } from "@/lib/types";

/** Pill tabs with an indicator that slides to the selected room type. */
export function RoomTabs({
  types,
  selected,
  onSelect,
}: {
  types: RoomType[];
  selected: number;
  onSelect: (id: number) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const first = useRef(true);

  const moveIndicator = useCallback((instant: boolean) => {
    const list = listRef.current;
    const ind = indRef.current;
    const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !ind || !tab) return;
    const props = { x: tab.offsetLeft - 5, width: tab.offsetWidth };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (instant || reduce) gsap.set(ind, props);
    else gsap.to(ind, { ...props, duration: 0.5, ease: "expo.out", overwrite: true });
  }, []);

  useEffect(() => {
    moveIndicator(first.current);
    first.current = false;
  }, [selected, moveIndicator]);

  useEffect(() => {
    const onResize = () => moveIndicator(true);
    window.addEventListener("resize", onResize);
    // Tab widths change once the web font arrives.
    void document.fonts?.ready.then(onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [moveIndicator]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = types.findIndex((t) => t.id === selected);
    const next =
      e.key === "ArrowRight" ? (i + 1) % types.length
      : e.key === "ArrowLeft" ? (i - 1 + types.length) % types.length
      : e.key === "Home" ? 0
      : e.key === "End" ? types.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    onSelect(types[next].id);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Room type"
      onKeyDown={onKeyDown}
      className="relative mb-7 inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-chip p-[5px] max-[900px]:flex"
    >
      <span ref={indRef} aria-hidden="true" className="absolute bottom-[5px] left-[5px] top-[5px] z-0 w-0 rounded-full bg-ink" />
      {types.map((t) => {
        const active = t.id === selected;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={active}
            aria-controls="rooms-panel"
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(t.id)}
            className={`relative z-[1] h-11 flex-none cursor-pointer rounded-full border-0 bg-transparent px-5 text-[15px] font-semibold transition-colors duration-300 max-[900px]:px-3.5 max-[900px]:text-sm ${
              active ? "text-paper" : "text-muted"
            }`}
          >
            {t.name}
          </button>
        );
      })}
    </div>
  );
}
