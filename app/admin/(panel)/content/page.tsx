import Image from "next/image";
import { ActionForm } from "@/components/admin/ActionForm";
import { FaqEditor } from "@/components/admin/FaqEditor";
import { GalleryUploader } from "@/components/admin/GalleryUploader";
import { LoadError, PageHeader } from "@/components/admin/ui";
import { saveBanner, saveLocation, saveRules, updateGalleryItem } from "@/lib/admin/actions";
import { getServerClient } from "@/lib/supabase/server";
import type { GalleryItem } from "@/lib/types";

export default async function ContentPage() {
  const db = await getServerClient();
  const [contentRes, galleryRes] = await Promise.all([
    db.from("content").select("key, value"),
    db.from("gallery").select("id, url, caption, sort").order("sort").order("created_at"),
  ]);
  const content = Object.fromEntries((contentRes.data ?? []).map((c) => [c.key, c.value])) as Record<string, any>;
  const gallery = (galleryRes.data ?? []) as GalleryItem[];

  return (
    <>
      <PageHeader title="Content" sub="What the website says. Changes show on the site within a minute." />
      {contentRes.error ? (
        <LoadError what="the content" />
      ) : (
        <div className="flex flex-col gap-4">
          <section className="a-card">
            <h2 className="a-h2">Announcement banner</h2>
            <ActionForm action={saveBanner} submit="Save announcement">
              <div>
                <label htmlFor="banner-text" className="a-label">Message</label>
                <input id="banner-text" name="text" defaultValue={content.banner?.text ?? ""} maxLength={140} placeholder="e.g. Second semester bookings open on 5 January" className="a-input" />
                <p className="a-muted m-0 mt-1.5">One short line, shown at the top of the homepage.</p>
              </div>
              <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
                <input type="checkbox" name="active" defaultChecked={content.banner?.active ?? false} className="size-5 accent-ink" />
                Show the announcement on the website
              </label>
            </ActionForm>
          </section>

          <section className="a-card">
            <h2 className="a-h2">Location details</h2>
            <ActionForm action={saveLocation} submit="Save location details">
              <div className="grid gap-3 min-[521px]:grid-cols-2">
                <div>
                  <label htmlFor="to_campus" className="a-label">Distance to campus</label>
                  <input id="to_campus" name="to_campus" defaultValue={content.location?.to_campus ?? ""} placeholder="e.g. 10 minutes’ drive to the main gate" className="a-input" />
                </div>
                <div>
                  <label htmlFor="shuttle" className="a-label">Shuttle times</label>
                  <input id="shuttle" name="shuttle" defaultValue={content.location?.shuttle ?? ""} placeholder="e.g. Weekdays, 7 am and 4 pm" className="a-input" />
                </div>
              </div>
              <p className="a-muted m-0">Shown on the “Find us in Idu” card. Leave a box empty to hide that line.</p>
            </ActionForm>
          </section>

          <section className="a-card">
            <h2 className="a-h2">Frequently asked questions</h2>
            <FaqEditor initial={content.faq?.items ?? []} />
          </section>

          <section className="a-card">
            <h2 className="a-h2">House rules</h2>
            <ActionForm action={saveRules} submit="Save house rules">
              <div>
                <label htmlFor="rules" className="a-label">One rule per line</label>
                <textarea id="rules" name="rules" rows={8} defaultValue={(content.rules?.items ?? []).join("\n")} placeholder={"No visitors after 9 pm\nKeep noise down after 10 pm"} className="a-input" />
              </div>
            </ActionForm>
          </section>

          <section className="a-card">
            <h2 className="a-h2">Gallery photos</h2>
            <GalleryUploader />

            <h3 className="mb-2 mt-6 text-[15px] font-bold">Photos on the site</h3>
            {galleryRes.error ? (
              <LoadError what="the gallery" />
            ) : gallery.length === 0 ? (
              <p className="a-muted m-0">No uploads yet, so the website is showing its four built-in photos. Your first upload replaces them.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {gallery.map((g) => (
                  <li key={g.id} className="flex flex-wrap gap-3 rounded-[10px] border border-line p-3">
                    <div className="relative h-[84px] w-[112px] flex-none overflow-hidden rounded-lg bg-chip">
                      <Image src={g.url} alt={g.caption ?? "Gallery photo"} fill sizes="112px" className="object-cover" />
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
            <p className="a-muted m-0 mt-3">Lower order numbers show first. The first four photos form the large mosaic on the homepage.</p>
          </section>
        </div>
      )}
    </>
  );
}
