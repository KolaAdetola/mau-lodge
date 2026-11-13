"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { PlanPrice } from "@/components/ui/PlanPrice";
import type { Photo, PlanPrices, RoomType } from "@/lib/types";
import { TypePhotos } from "./TypePhotos";
import { useAvailabilityContext } from "./AvailabilityProvider";
import { RoomCard } from "./RoomCard";
import { RoomTabs } from "./RoomTabs";

// Copy and photos from the approved prototype, keyed by room capacity.
const TYPE_COPY: Record<number, string> = {
  4: "Fully furnished and shared by four. The best value at Mau Lodge.",
  3: "Fully furnished and shared by three. A little more room to yourself.",
  2: "Fully furnished and shared by two. Quiet, with the most space.",
};
const TYPE_IMAGE: Record<number, string> = {
  4: "/images/bedroom.jpg",
  3: "/images/lounge.jpg",
  2: "/images/bathroom.jpg",
};

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Notice({ tone = "info", children }: { tone?: "info" | "warn"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "warn" ? "alert" : "status"}
      className={`rounded-[22px] px-[22px] py-4 text-[15px] ${tone === "warn" ? "bg-warn-bg text-warn" : "bg-chip text-ink"}`}
    >
      {children}
    </div>
  );
}

export function RoomPicker({
  roomTypes,
  roomPrices,
  roomPhotos,
  sessionName,
  semester,
  renewalUntil,
  bookingsOpen,
}: {
  roomPhotos: Record<number, Photo[]>;
  roomTypes: RoomType[];
  roomPrices: Record<number, PlanPrices>;
  sessionName: string | null;
  semester: number;
  renewalUntil: string | null;
  bookingsOpen: boolean;
}) {
  const { rooms, loading, error, refresh, pick, setPick } = useAvailabilityContext();
  const [selected, setSelected] = useState(roomTypes[0]?.id ?? 0);
  // `shown` trails `selected` by the length of the fade-out, so content swaps while invisible.
  const [shown, setShown] = useState(selected);
  const [lostBed, setLostBed] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const animateIn = useRef(false);

  const type = roomTypes.find((t) => t.id === shown) ?? roomTypes[0];
  const typeRooms = useMemo(
    () =>
      rooms
        .filter((r) => r.room_type_id === type?.id)
        .sort((a, b) => a.room_number.localeCompare(b.room_number, undefined, { numeric: true })),
    [rooms, type?.id],
  );
  const free = typeRooms.reduce((sum, r) => sum + Math.max(0, Number(r.spaces_left)), 0);
  const prices = type ? roomPrices[type.id] : undefined;
  // Uploaded photos for this room type, or the bundled one until the caretaker adds some.
  const typePhotos: Photo[] =
    type && roomPhotos[type.id]?.length
      ? roomPhotos[type.id]
      : [{ src: TYPE_IMAGE[type?.capacity ?? 4] ?? "/images/bedroom.jpg", alt: "Inside Mau Lodge", caption: null }];
  const hasReserved = typeRooms.some((r) => (r.reserved_beds ?? []).length > 0);
  const renewalDate = renewalUntil
    ? new Date(renewalUntil).toLocaleDateString("en-NG", { day: "numeric", month: "long", timeZone: "Africa/Lagos" })
    : null;

  const selectType = (id: number) => {
    if (id === selected) return;
    setSelected(id);
    if (prefersReducedMotion()) return setShown(id);
    gsap.to([bodyRef.current, listRef.current], {
      opacity: 0,
      y: 12,
      duration: 0.2,
      ease: "power2.in",
      overwrite: true,
      onComplete: () => {
        animateIn.current = true;
        setShown(id);
      },
    });
  };

  useLayoutEffect(() => {
    if (!animateIn.current) return;
    animateIn.current = false;
    gsap.to([bodyRef.current, listRef.current], { opacity: 1, y: 0, duration: 0.5, ease: "expo.out", overwrite: true });
    gsap.fromTo(imgRef.current, { scale: 1.12 }, { scale: 1, duration: 1, ease: "expo.out" });
  }, [shown]);

  // If someone else takes the picked bed while this visitor is deciding, say so and release the pick.
  useEffect(() => {
    if (!pick) return;
    const room = rooms.find((r) => r.room_id === pick.roomId);
    // A reserved bed stays pickable: its resident renews through the same flow.
    if (!room || room.taken_beds?.includes(pick.bed)) {
      setLostBed(`Bed ${pick.bed} in Room ${pick.roomNumber} was just taken. Please pick another one.`);
      setPick(null);
    }
  }, [rooms, pick, setPick]);

  const onPick = (roomId: string, roomNumber: string, bed: number) => {
    setLostBed(null);
    const same = pick?.roomId === roomId && pick.bed === bed;
    setPick(same ? null : { roomId, roomNumber, bed });
    if (!same && !prefersReducedMotion()) {
      requestAnimationFrame(() => {
        const el = listRef.current?.querySelector("[data-picked]");
        if (el) gsap.fromTo(el, { scale: 0.8 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
      });
    }
  };

  const retry = async () => {
    setRetrying(true);
    await refresh();
    setRetrying(false);
  };

  if (!type) {
    return (
      <Notice tone="warn">
        Rooms can’t be shown right now. Please refresh the page in a moment, or message us on WhatsApp to book.
      </Notice>
    );
  }

  return (
    <>
      <RoomTabs types={roomTypes} selected={selected} onSelect={selectType} />

      <div className="grid items-stretch gap-7 min-[901px]:grid-cols-[.9fr_1.1fr]">
        <article className="relative flex flex-col overflow-hidden rounded-[28px] bg-night text-white min-[901px]:min-h-[520px]">
          <div className="relative h-[200px] overflow-hidden min-[901px]:h-[280px]">
            <div ref={imgRef} className="absolute inset-0">
              <TypePhotos key={type.id} photos={typePhotos} label={type.name} />
            </div>
          </div>
          <div ref={bodyRef} className="flex flex-1 flex-col gap-2 p-7">
            <h3 className="m-0 font-display text-[40px] font-bold leading-none tracking-[-0.02em]">{type.name}</h3>
            <div className="font-display text-[26px] font-semibold">
              <PlanPrice prices={prices} yearAvailable={semester === 1} unit="per bed, per semester" mutedClass="text-[#AFC0EE]" />
            </div>
            <p className="m-0 text-[#C3D0F5]">{TYPE_COPY[type.capacity] ?? type.description}</p>
            <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
              <span className="rounded-full bg-sky/14 px-3.5 py-[7px] text-sm text-[#D7E8FF]">
                {loading ? "Checking beds" : `${free} ${free === 1 ? "bed" : "beds"} free`}
              </span>
              <span className="rounded-full bg-sky/14 px-3.5 py-[7px] text-sm text-[#D7E8FF]">Laundry and food optional</span>
            </div>
          </div>
        </article>

        <div id="rooms-panel" role="tabpanel" aria-labelledby={`tab-${selected}`}>
          <div ref={listRef} aria-live="polite" aria-busy={loading} className="flex flex-col gap-3.5">
            {!bookingsOpen && (
              <Notice>
                Bookings{sessionName ? ` for the ${sessionName} session` : ""} aren’t open yet. You can still look
                around, or{" "}
                <Link href="/inspection" className="font-semibold underline">
                  book an inspection
                </Link>
                .
              </Notice>
            )}
            {lostBed && <Notice tone="warn">{lostBed}</Notice>}
            {hasReserved && !loading && (
              <Notice>
                Beds marked Reserved are kept for their current residents{renewalDate ? ` until ${renewalDate}` : ""}. If
                that’s you, tap your bed and use the same email as your last booking.
              </Notice>
            )}
            {error && rooms.length > 0 && (
              <Notice tone="warn">
                {error} Showing the last availability we loaded.{" "}
                <button type="button" onClick={retry} disabled={retrying} className="min-h-11 cursor-pointer border-0 bg-transparent font-semibold underline">
                  {retrying ? "Retrying…" : "Retry"}
                </button>
              </Notice>
            )}

            {loading ? (
              [0, 1, 2].map((k) => <div key={k} className="skeleton h-[136px] rounded-[22px]" />)
            ) : error && rooms.length === 0 ? (
              <Notice tone="warn">
                <p className="m-0 mb-3">{error}</p>
                <button type="button" onClick={retry} disabled={retrying} className="btn btn-ink btn-sm">
                  {retrying ? "Retrying…" : "Try again"}
                </button>
              </Notice>
            ) : typeRooms.length === 0 ? (
              <Notice>No {type.name.toLowerCase()} is listed yet. Try another room type, or message us on WhatsApp.</Notice>
            ) : (
              typeRooms.map((room) => (
                <RoomCard
                  key={room.room_id}
                  room={room}
                  pick={pick}
                  canBook={bookingsOpen}
                  onPick={(bed) => onPick(room.room_id, room.room_number, bed)}
                />
              ))
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-5 text-sm text-muted">
            <span><i className="mr-1.5 inline-block size-3.5 rounded border-[1.5px] border-dashed border-sky-deep align-[-2px]" />Free</span>
            <span><i className="mr-1.5 inline-block size-3.5 rounded bg-line align-[-2px]" />Taken</span>
            {hasReserved && (
              <span><i className="mr-1.5 inline-block size-3.5 rounded bg-warn-bg align-[-2px] shadow-[inset_0_0_0_1.5px_var(--color-warn)]" />Reserved</span>
            )}
            <span><i className="mr-1.5 inline-block size-3.5 rounded bg-sky-deep align-[-2px]" />Your pick</span>
          </div>
        </div>
      </div>
    </>
  );
}
