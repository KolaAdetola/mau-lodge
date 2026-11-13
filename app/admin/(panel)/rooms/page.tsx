import Link from "next/link";
import { RoomForm } from "@/components/admin/RoomForm";
import { Empty, LoadError, PageHeader } from "@/components/admin/ui";
import { getCurrentSession, getOccupancy, semesterName, type BedBooking } from "@/lib/admin/data";
import { getServerClient } from "@/lib/supabase/server";
import type { RoomAvailability, RoomType } from "@/lib/types";

type Room = {
  id: string;
  room_number: string;
  room_type_id: number;
  floor: string | null;
  in_service: boolean;
  room_types: { name: string; capacity: number } | null;
};

function Bed({ n, booking, reserved }: { n: number; booking?: BedBooking; reserved: boolean }) {
  const base = "flex min-h-[64px] flex-col justify-center rounded-[10px] border px-3 py-2 text-left text-sm no-underline";
  if (booking) {
    const held = booking.status === "held";
    return (
      <Link href={`/admin/bookings/${booking.id}`} className={`${base} ${held ? "border-warn bg-warn-bg text-warn" : "border-ink bg-ink text-white"}`}>
        <span className="text-xs opacity-80">Bed {n}{held ? " · paying now" : booking.plan === "year" ? " · full year" : ""}</span>
        <span className="font-semibold [overflow-wrap:anywhere]">{booking.students?.full_name ?? "Resident"}</span>
      </Link>
    );
  }
  return (
    <div className={`${base} border-dashed ${reserved ? "border-warn text-warn" : "border-line text-muted"}`}>
      <span className="text-xs">Bed {n}</span>
      <span className="font-semibold">{reserved ? "Reserved for renewal" : "Free"}</span>
    </div>
  );
}

export default async function RoomsPage() {
  const db = await getServerClient();
  const session = await getCurrentSession(db);
  const [roomsRes, typesRes, availRes] = await Promise.all([
    db.from("rooms").select("id, room_number, room_type_id, floor, in_service, room_types(name, capacity)").order("room_number"),
    db.from("room_types").select("id, name, capacity, description, sort").order("capacity", { ascending: false }),
    db.from("room_availability").select("room_id, reserved_beds"),
  ]);
  const occupancy = session ? await getOccupancy(db, session) : null;

  const types = (typesRes.data ?? []) as RoomType[];
  const rooms = ((roomsRes.data ?? []) as unknown as Room[]).sort((a, b) =>
    a.room_number.localeCompare(b.room_number, undefined, { numeric: true }),
  );
  const reservedByRoom = new Map(
    ((availRes.data ?? []) as Pick<RoomAvailability, "room_id" | "reserved_beds">[]).map((r) => [r.room_id, r.reserved_beds ?? []]),
  );

  return (
    <>
      <PageHeader
        title="Rooms and occupants"
        sub={session ? `${session.name}, ${semesterName(session.current_semester).toLowerCase()}. Tap a resident to see details.` : "No current session."}
      />

      {roomsRes.error || occupancy?.error ? (
        <LoadError what="the rooms" />
      ) : rooms.length === 0 ? (
        <Empty>No rooms yet. Add your first room below.</Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {rooms.map((room) => {
            const capacity = room.room_types?.capacity ?? 0;
            const reserved = reservedByRoom.get(room.id) ?? [];
            return (
              <section key={room.id} className={`a-card ${room.in_service ? "" : "opacity-70"}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="m-0 text-[17px] font-bold">
                    Room {room.room_number}{" "}
                    <span className="a-muted font-normal">
                      {room.room_types?.name}
                      {room.floor ? ` · ${room.floor}` : ""}
                    </span>
                  </h2>
                  <div className="flex items-center gap-2">
                    {!room.in_service && <span className="a-tag a-tag-warn">Out of service</span>}
                    <Link href={`/admin/rooms/${room.id}`} className="a-btn">Edit</Link>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 min-[521px]:grid-cols-4">
                  {Array.from({ length: capacity }, (_, k) => k + 1).map((n) => (
                    <Bed key={n} n={n} booking={occupancy?.map.get(`${room.id}:${n}`)} reserved={reserved.includes(n)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <section className="a-card mt-7">
        <h2 className="a-h2">Add a room</h2>
        {types.length === 0 ? <LoadError what="the room types" /> : <RoomForm types={types} />}
      </section>
    </>
  );
}
