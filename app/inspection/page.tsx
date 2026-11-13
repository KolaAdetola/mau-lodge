import type { Metadata } from "next";
import { InspectionForm } from "@/components/inspection/InspectionForm";
import { PageShell } from "@/components/ui/PageShell";
import { getHomeData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Book an inspection",
  description: "Come and see Mau Lodge before you book. Pick a day and time and the caretaker will confirm your visit.",
  alternates: { canonical: "/inspection" },
};

export const revalidate = 300;

export default async function InspectionPage() {
  const { contact } = await getHomeData();

  return (
    <PageShell contact={contact}>
      <h1 className="m-0 mb-4 max-w-[14ch] font-display text-[clamp(38px,6vw,68px)] font-bold leading-none tracking-[-0.03em]">
        Come and see it first.
      </h1>
      <p className="m-0 mb-9 max-w-[540px] text-lg text-muted">
        Tell us when you’d like to visit. The caretaker will confirm the time and show you the rooms. We’re at{" "}
        {contact.address}.
      </p>
      <InspectionForm whatsapp={contact.whatsapp} />
    </PageShell>
  );
}
