import Link from "next/link";
import { RoomForm } from "@/components/admin/RoomForm";
import { Empty, PageHeader } from "@/components/admin/ui";
import { getServerClient } from "@/lib/supabase/server";
import type { RoomType } from "@/lib/types";

export default async function EditRoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const db = await getServerClient();
  const [{ data: room }, { data: types }] = await Promise.all([
    db.from("rooms").select("id, room_number, room_type_id, floor, in_service").eq("id", roomId).maybeSingle(),
    db.from("room_types").select("id, name, capacity, description, sort").order("capacity", { ascending: false }),
  ]);

  const back = <Link href="/admin/rooms" className="a-btn">Back to rooms</Link>;

  if (!room) {
    return (
      <>
        <PageHeader title="Room not found" action={back} />
        <Empty>This room doesn’t exist any more. Go back to the rooms list.</Empty>
      </>
    );
  }

  return (
    <>
      <PageHeader title={`Edit Room ${room.room_number}`} action={back} />
      <section className="a-card">
        <RoomForm types={(types ?? []) as RoomType[]} room={room} />
        <p className="a-muted m-0 mt-4">
          Changing the type changes how many beds the room has. Move residents out of any bed you’re removing first.
          Marking a room out of service hides it from the website but keeps its residents and records.
        </p>
      </section>
    </>
  );
}
