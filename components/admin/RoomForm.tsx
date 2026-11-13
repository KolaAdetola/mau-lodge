import { ActionForm } from "@/components/admin/ActionForm";
import { saveRoom } from "@/lib/admin/actions";
import type { RoomType } from "@/lib/types";

type Room = { id: string; room_number: string; room_type_id: number; floor: string | null; in_service: boolean };

/** Add a room (no `room`) or edit one. */
export function RoomForm({ types, room }: { types: RoomType[]; room?: Room }) {
  const p = room ? `room-${room.id}` : "new-room";
  return (
    <ActionForm action={saveRoom} submit={room ? "Save room" : "Add room"} resetOnSuccess={!room}>
      {room && <input type="hidden" name="id" value={room.id} />}
      <div className="grid gap-3 min-[521px]:grid-cols-3">
        <div>
          <label htmlFor={`${p}-number`} className="a-label">Room number</label>
          <input id={`${p}-number`} name="room_number" defaultValue={room?.room_number} placeholder="A1" required className="a-input" />
        </div>
        <div>
          <label htmlFor={`${p}-type`} className="a-label">Type</label>
          <select id={`${p}-type`} name="room_type_id" defaultValue={room?.room_type_id ?? types[0]?.id} className="a-input">
            {types.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${p}-floor`} className="a-label">Floor <span className="font-normal text-muted">(optional)</span></label>
          <input id={`${p}-floor`} name="floor" defaultValue={room?.floor ?? ""} placeholder="Ground" className="a-input" />
        </div>
      </div>
      {room && (
        <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
          <input type="checkbox" name="in_service" defaultChecked={room.in_service} className="size-5 accent-ink" />
          In service (untick to hide this room from the website)
        </label>
      )}
    </ActionForm>
  );
}
