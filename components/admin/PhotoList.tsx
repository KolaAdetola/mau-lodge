import Image from "next/image";
import { ActionForm } from "@/components/admin/ActionForm";
import { updateGalleryItem } from "@/lib/admin/actions";
import type { GalleryItem } from "@/lib/types";

/** One group of uploaded photos (hero, a room type, or the gallery) with caption, order and remove controls. */
export function PhotoList({ title, note, empty, photos }: { title: string; note?: string; empty: string; photos: GalleryItem[] }) {
  return (
    <div className="mt-6">
      <h3 className="m-0 text-[15px] font-bold">
        {title} <span className="a-muted font-normal">({photos.length})</span>
      </h3>
      {note && <p className="a-muted m-0 mt-0.5">{note}</p>}
      {photos.length === 0 ? (
        <p className="a-muted m-0 mt-2 rounded-[10px] border border-dashed border-line p-3">{empty}</p>
      ) : (
        <ul className="m-0 mt-2 flex list-none flex-col gap-3 p-0">
          {photos.map((g) => (
            <li key={g.id} className="flex flex-wrap gap-3 rounded-[10px] border border-line p-3">
              <div className="relative h-[84px] w-[112px] flex-none overflow-hidden rounded-lg bg-chip">
                <Image src={g.url} alt={g.caption ?? "Uploaded photo"} fill sizes="112px" className="object-cover" />
              </div>
              <div className="min-w-[220px] flex-1">
                <ActionForm action={updateGalleryItem} submit="Save" inline variant="plain">
                  <input type="hidden" name="id" value={g.id} />
                  <div className="min-w-[140px] flex-1">
                    <label htmlFor={`cap-${g.id}`} className="a-label">Caption</label>
                    <input id={`cap-${g.id}`} name="caption" defaultValue={g.caption ?? ""} className="a-input" />
                  </div>
                  <div className="w-[84px]">
                    <label htmlFor={`sort-${g.id}`} className="a-label">Order</label>
                    <input id={`sort-${g.id}`} name="sort" type="number" defaultValue={g.sort} className="a-input" />
                  </div>
                </ActionForm>
                <ActionForm action={updateGalleryItem} submit="Remove photo" pending="Removing…" variant="danger" confirm="Remove this photo from the website? This can’t be undone." className="mt-2">
                  <input type="hidden" name="id" value={g.id} />
                  <input type="hidden" name="url" value={g.url} />
                  <input type="hidden" name="intent" value="delete" />
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
