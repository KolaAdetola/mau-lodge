import type { ReactNode } from "react";
import { Footer } from "@/components/home/Footer";
import { Nav } from "@/components/home/Nav";
import { DEFAULT_CONTACT, type Contact } from "@/lib/site";

/** Frame for the inner pages (checkout, confirmation, inspection, FAQ): solid nav, content, footer. */
export function PageShell({ children, contact = DEFAULT_CONTACT }: { children: ReactNode; contact?: Contact }) {
  return (
    <>
      <div className="print:hidden">
        <Nav solid />
      </div>
      <main className="min-h-[70svh] pb-20 pt-[calc(76px+env(safe-area-inset-top,0px)+40px)] print:min-h-0 print:p-0">
        <div className="wrap">{children}</div>
      </main>
      <div className="print:hidden">
        <Footer contact={contact} />
      </div>
    </>
  );
}

/** A plain message card with next steps, used for empty, error and dead-end states. */
export function StateCard({
  title,
  children,
  tone = "info",
}: {
  title: string;
  children: ReactNode;
  tone?: "info" | "warn" | "success";
}) {
  const bar = tone === "warn" ? "bg-warn" : tone === "success" ? "bg-wa" : "bg-sky-deep";
  return (
    <div className="mx-auto max-w-[640px] overflow-hidden rounded-[28px] border border-line bg-card">
      <div className={`h-1.5 ${bar}`} />
      <div className="p-7 min-[521px]:p-9">
        <h1 className="m-0 mb-3 font-display text-[clamp(28px,4vw,40px)] font-bold leading-[1.05] tracking-[-0.02em]">
          {title}
        </h1>
        <div className="flex flex-col gap-4 text-muted">{children}</div>
      </div>
    </div>
  );
}
