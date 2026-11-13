import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmedView } from "@/components/booking/ConfirmedView";
import { PageShell, StateCard } from "@/components/ui/PageShell";

export const metadata: Metadata = {
  title: "Booking confirmation",
  robots: { index: false },
};

type Search = Promise<{ reference?: string | string[]; trxref?: string | string[] }>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Paystack sends students back here with ?reference=... (and ?trxref=...) after they pay.
export default async function ConfirmedPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const reference = (first(params.reference) ?? first(params.trxref) ?? "").trim();

  return (
    <PageShell>
      {reference ? (
        <ConfirmedView reference={reference} />
      ) : (
        <StateCard title="No booking reference" tone="warn">
          <p className="m-0">
            This page needs the reference from your payment. Open the link in your Paystack receipt email, or go back and
            pick a bed.
          </p>
          <Link href="/#rooms" className="btn btn-ink self-start">Back to rooms</Link>
        </StateCard>
      )}
    </PageShell>
  );
}
