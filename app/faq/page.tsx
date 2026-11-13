import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/ui/PageShell";
import { DEFAULT_CONTACT, whatsappHref, type Contact } from "@/lib/site";
import { getPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "FAQ and house rules",
  description: "Answers to common questions about living at Mau Lodge, plus the house rules every resident agrees to.",
  alternates: { canonical: "/faq" },
};

export const revalidate = 60;

type Faq = { q: string; a: string };

async function getContent() {
  const db = getPublicClient();
  if (!db) return { ok: false, faq: [] as Faq[], rules: [] as string[], contact: DEFAULT_CONTACT };
  const [content, settings] = await Promise.all([
    db.from("content").select("key, value").in("key", ["faq", "rules"]),
    db.from("settings").select("value").eq("key", "contact").maybeSingle(),
  ]);
  const byKey = Object.fromEntries((content.data ?? []).map((c) => [c.key, c.value])) as Record<string, any>;
  return {
    ok: !content.error,
    faq: ((byKey.faq?.items ?? []) as Faq[]).filter((i) => i?.q && i?.a),
    rules: ((byKey.rules?.items ?? []) as string[]).filter(Boolean),
    contact: { ...DEFAULT_CONTACT, ...(settings.data?.value as Partial<Contact> | undefined) },
  };
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="m-0 rounded-[22px] border border-line bg-card px-[22px] py-5 text-muted">{children}</p>;
}

export default async function FaqPage() {
  const { ok, faq, rules, contact } = await getContent();
  const ask = (
    <a href={whatsappHref(contact.whatsapp, "Hello, I have a question about Mau Lodge.")} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline">
      ask us on WhatsApp
    </a>
  );
  const heading = "m-0 mb-5 font-display text-[clamp(28px,4vw,40px)] font-bold leading-[1.05] tracking-[-0.02em]";

  return (
    <PageShell contact={contact}>
      <div className="max-w-[760px]">
        <h1 className="m-0 mb-4 font-display text-[clamp(38px,6vw,68px)] font-bold leading-none tracking-[-0.03em]">
          Questions, answered.
        </h1>
        <p className="m-0 mb-12 max-w-[540px] text-lg text-muted">
          What to expect when you live at Mau Lodge. Can’t find what you need? You can always {ask}.
        </p>

        {!ok && (
          <p role="alert" className="mb-8 mt-0 rounded-[22px] bg-warn-bg px-[22px] py-4 text-[15px] text-warn">
            We couldn’t load this page’s content just now. Refresh in a moment.
          </p>
        )}

        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading" className={heading}>Frequently asked questions</h2>
          {faq.length === 0 ? (
            <EmptyNote>Answers are being written. In the meantime, {ask}.</EmptyNote>
          ) : (
            <div className="flex flex-col gap-3">
              {faq.map((item, i) => (
                <details key={i} className="group rounded-[22px] border border-line bg-card open:border-sky-deep">
                  <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 px-[22px] py-3.5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span aria-hidden="true" className="flex-none text-2xl leading-none text-sky-deep transition-transform duration-200 group-open:rotate-45">+</span>
                  </summary>
                  <p className="m-0 whitespace-pre-line px-[22px] pb-5 text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          )}
        </section>

        <section id="rules" aria-labelledby="rules-heading" className="mt-16 scroll-mt-28">
          <h2 id="rules-heading" className={heading}>House rules</h2>
          {rules.length === 0 ? (
            <EmptyNote>The house rules will be posted here soon. The caretaker will also go through them with you when you move in.</EmptyNote>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              {rules.map((rule, i) => (
                <li key={i} className="flex gap-4 rounded-[22px] border border-line bg-card px-[22px] py-4">
                  <span aria-hidden="true" className="flex-none font-display text-2xl font-bold leading-tight text-sky-deep tabular-nums">{i + 1}</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="mt-14 flex flex-wrap gap-3">
          <Link href="/#rooms" className="btn btn-ink">See available beds</Link>
          <Link href="/inspection" className="btn btn-outline">Book an inspection</Link>
        </div>
      </div>
    </PageShell>
  );
}
