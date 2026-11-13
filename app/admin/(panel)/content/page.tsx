import { ActionForm } from "@/components/admin/ActionForm";
import { FaqEditor } from "@/components/admin/FaqEditor";
import { GalleryUploader } from "@/components/admin/GalleryUploader";
import { PhotoList } from "@/components/admin/PhotoList";
import { LoadError, PageHeader } from "@/components/admin/ui";
import { saveBanner, saveLocation, saveRules } from "@/lib/admin/actions";
import { getServerClient } from "@/lib/supabase/server";
import type { GalleryItem } from "@/lib/types";

export default async function ContentPage() {
  const db = await getServerClient();
  const [contentRes, galleryRes, typesRes] = await Promise.all([
    db.from("content").select("key, value"),
    db.from("gallery").select("id, url, caption, sort, placement, room_type_id").order("sort").order("created_at"),
    db.from("room_types").select("id, name, capacity").order("capacity", { ascending: false }),
  ]);
  const roomTypes = (typesRes.data ?? []) as { id: number; name: string }[];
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
            <h2 className="a-h2">Photos</h2>
            <p className="a-muted m-0 mb-4">
              Upload photos for the top of the homepage, each room type’s card and the gallery. Until a spot has its
              own uploads, the website shows its built-in photo there.
            </p>
            <GalleryUploader roomTypes={roomTypes} />

            {galleryRes.error ? (
              <div className="mt-6">
                <LoadError what="the uploaded photos" />
                <p className="a-muted m-0 mt-2">If you haven’t yet, run migration 0004 in the Supabase SQL editor.</p>
              </div>
            ) : (
              <>
                <PhotoList
                  title="Top of the homepage"
                  note="The large sliding photos. The first five in order are used."
                  empty="No uploads yet. The website is showing its four built-in photos."
                  photos={gallery.filter((g) => g.placement === "hero")}
                />
                {roomTypes.map((t) => (
                  <PhotoList
                    key={t.id}
                    title={`${t.name} card`}
                    note="Students can swipe through these when they pick this room type."
                    empty="No uploads yet. The website is showing a built-in photo."
                    photos={gallery.filter((g) => g.placement === "room" && g.room_type_id === t.id)}
                  />
                ))}
                <PhotoList
                  title="“Have a look around” gallery"
                  note="The first four form the large mosaic."
                  empty="No uploads yet. The website is showing its four built-in photos."
                  photos={gallery.filter((g) => g.placement === "gallery")}
                />
              </>
            )}
            <p className="a-muted m-0 mt-4">Lower order numbers show first.</p>
          </section>
        </div>
      )}
    </>
  );
}
