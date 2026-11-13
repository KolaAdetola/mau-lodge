"use client";

import { BedIcon } from "@/components/ui/icons";
import type { RoomAvailability } from "@/lib/types";
import type { Pick } from "./AvailabilityProvider";

function StatusChip({ left }: { left: number }) {
  const base = "justify-self-end rounded-full px-3 py-[5px] text-sm font-semibold";
  if (left <= 0) return <span className={`${base} text-muted shadow-[inset_0_0_0_1px_var(--color-line)]`}>Full</span>;
  if (left === 1) return <span className={`${base} bg-warn-bg text-warn`}>1 bed left</span>;
  return <span className={`${base} bg-chip text-ink`}>{left} beds left</span>;
}

/** One room with a button per bed. Taken beds are disabled; free beds can be picked. */
export function RoomCard({
  room,
  pick,
  canBook,
  onPick,
}: {
  room: RoomAvailability;
  pick: Pick | null;
  canBook: boolean;
  onPick: (bed: number) => void;
}) {
  const taken = new Set(room.taken_beds ?? []);
  const reserved = new Set(room.reserved_beds ?? []);
  const hasPick = pick?.roomId === room.room_id;

  return (
    <div
      className={`grid grid-cols-[1fr_auto] items-center gap-3.5 rounded-[22px] border bg-card px-[22px] py-5 transition-[border-color,box-shadow] duration-300 ${
        hasPick ? "border-sky-deep shadow-[0_0_0_3px_rgba(43,142,224,.18)]" : "border-line"
      }`}
    >
      <h4 className="m-0 font-display text-[22px] font-bold tracking-[-0.01em]">Room {room.room_number}</h4>
      <StatusChip left={Number(room.spaces_left)} />

      <div className="col-span-full flex flex-wrap gap-2.5">
        {Array.from({ length: room.capacity }, (_, k) => k + 1).map((bed) => {
          const isTaken = taken.has(bed);
          const isReserved = !isTaken && reserved.has(bed);
          const isPick = hasPick && pick?.bed === bed;
          const disabled = isTaken || !canBook;
          return (
            <button
              key={bed}
              type="button"
              disabled={disabled}
              aria-pressed={isTaken ? undefined : isPick}
              aria-label={`Bed ${bed} in room ${room.room_number}, ${
                isTaken ? "taken" : isReserved ? "reserved for its current resident" : "free"
              }`}
              data-picked={isPick || undefined}
              onClick={() => onPick(bed)}
              className={`flex h-[52px] w-16 flex-col items-center justify-center gap-0.5 rounded-[14px] text-xs font-semibold transition-[background,transform] duration-200 ${
                isTaken
                  ? "cursor-not-allowed border-0 bg-line text-muted"
                  : isPick
                    ? "cursor-pointer border-0 bg-sky-deep text-white"
                    : isReserved && canBook
                      ? "cursor-pointer border-[1.5px] border-solid border-warn bg-warn-bg text-warn"
                      : canBook
                      ? "cursor-pointer border-[1.5px] border-dashed border-sky-deep bg-transparent text-sky-deep hover:bg-chip"
                      : "cursor-not-allowed border-[1.5px] border-dashed border-sky-deep/50 bg-transparent text-sky-deep/60"
              }`}
            >
              <BedIcon size={22} />
              {isReserved && !isPick ? "Reserved" : `Bed ${bed}`}
            </button>
          );
        })}
      </div>
    </div>
  );
}
