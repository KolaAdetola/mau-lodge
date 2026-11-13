"use client";

import { useRef, useState } from "react";
import { addGalleryItem } from "@/lib/admin/actions";
import { getBrowserClient } from "@/lib/supabase/client";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Uploads a photo straight from the caretaker's phone to the "gallery" storage
 * bucket (as him, so storage rules apply), then adds it to the gallery list.
 */
export function GalleryUploader({ roomTypes }: { roomTypes: { id: number; name: string }[] }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [where, setWhere] = useState("hero");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const upload = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return setMessage({ ok: false, text: "Choose a photo first." });
    if (!TYPES.includes(file.type)) return setMessage({ ok: false, text: "Use a JPG, PNG or WebP photo." });
    if (file.size > MAX_BYTES) return setMessage({ ok: false, text: "That photo is over 5 MB. Choose a smaller one or lower the camera quality." });

    const db = getBrowserClient();
    if (!db) return setMessage({ ok: false, text: "The site isn’t connected to its database." });

    setBusy(true);
    setMessage(null);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await db.storage.from("gallery").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) {
      setBusy(false);
      return setMessage({
        ok: false,
        text: error.message.toLowerCase().includes("bucket")
          ? "Photo storage isn’t set up yet. Run migration 0002 in the Supabase SQL editor, then try again."
          : `Couldn’t upload the photo. ${error.message}`,
      });
    }

    const url = db.storage.from("gallery").getPublicUrl(path).data.publicUrl;
    const result = await addGalleryItem(url, caption, where);
    setBusy(false);
    if (result && !result.ok) {
      // Don't leave an orphan file behind if the photo couldn't be listed.
      await db.storage.from("gallery").remove([path]);
      return setMessage({ ok: false, text: result.message });
    }

    setCaption("");
    if (fileRef.current) fileRef.current.value = "";
    setMessage({ ok: true, text: "Photo added. It shows on the website within a minute." });
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <label htmlFor="gallery-where" className="a-label">Where should it show?</label>
        <select id="gallery-where" value={where} onChange={(e) => setWhere(e.target.value)} className="a-input">
          <option value="hero">Top of the homepage (large sliding photos)</option>
          {roomTypes.map((t) => (
            <option key={t.id} value={`room:${t.id}`}>{t.name} card</option>
          ))}
          <option value="gallery">“Have a look around” gallery</option>
        </select>
      </div>
      <div>
        <label htmlFor="gallery-file" className="a-label">Photo</label>
        <input id="gallery-file" ref={fileRef} type="file" accept={TYPES.join(",")} className="a-input !py-2.5" />
        <p className="a-muted m-0 mt-1.5">JPG, PNG or WebP, up to 5 MB. Landscape photos at least 1600 pixels wide look best.</p>
      </div>
      <div>
        <label htmlFor="gallery-caption" className="a-label">Caption <span className="font-normal text-muted">(optional)</span></label>
        <input id="gallery-caption" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={where === "hero" ? 16 : 40} placeholder="e.g. Bedroom" className="a-input" />
        {where === "hero" && <p className="a-muted m-0 mt-1.5">For top-of-page photos, keep it to one or two words. It becomes the label under the photo.</p>}
      </div>
      <div>
        <button type="button" onClick={upload} disabled={busy} className="a-btn a-btn-primary">
          {busy ? "Uploading…" : "Upload photo"}
        </button>
      </div>
      {message && (
        <p role={message.ok ? "status" : "alert"} className={`m-0 rounded-[10px] px-3 py-2 text-sm ${message.ok ? "bg-[#e3f4ea] text-[#14613a]" : "bg-danger-bg text-danger"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
