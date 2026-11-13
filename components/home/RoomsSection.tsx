import { RoomPicker } from "@/components/rooms/RoomPicker";
import { RevealHeading } from "@/components/ui/RevealHeading";
import type { Photo, PlanPrices, RoomType } from "@/lib/types";

export function RoomsSection({
  roomTypes,
  roomPrices,
  roomPhotos,
  sessionName,
  semester,
  renewalUntil,
  bookingsOpen,
  holdMinutes,
}: {
  roomPhotos: Record<number, Photo[]>;
  roomTypes: RoomType[];
  roomPrices: Record<number, PlanPrices>;
  sessionName: string | null;
  semester: number;
  renewalUntil: string | null;
  bookingsOpen: boolean;
  holdMinutes: number;
}) {
  return (
    <section id="rooms" className="block-pad">
      <div className="wrap">
        <RevealHeading text="Pick your room. Then pick your bed." />
        <p className="sub">
          {sessionName ? `Booking for the ${semester === 2 ? "second" : "first"} semester of ${sessionName}. ` : ""}
          Spaces update live. Tap a free bed, then continue to hold it for {holdMinutes} minutes while you pay.
        </p>
        <RoomPicker
          roomTypes={roomTypes}
          roomPrices={roomPrices}
          roomPhotos={roomPhotos}
          sessionName={sessionName}
          semester={semester}
          renewalUntil={renewalUntil}
          bookingsOpen={bookingsOpen}
        />
      </div>
    </section>
  );
}
