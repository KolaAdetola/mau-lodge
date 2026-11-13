import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow";
import { PageShell, StateCard } from "@/components/ui/PageShell";
import { getHomeData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Book your bed",
  robots: { index: false },
};

// Prices and room details are re-read at most every 30 seconds. The bed itself is
// checked and locked by the server when the student submits the form.
export const revalidate = 30;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function BookPage({ params }: { params: Promise<{ roomId: string; bed: string }> }) {
  const { roomId, bed: bedParam } = await params;
  const bed = Number(bedParam);
  const data = await getHomeData();
  const room = UUID.test(roomId) ? data.availability.find((r) => r.room_id === roomId) : undefined;

  const back = (
    <Link href="/#rooms" className="btn btn-ink self-start">
      Back to rooms
    </Link>
  );

  let problem: React.ReactNode = null;
  if (data.state !== "ok") {
    problem = (
      <StateCard title="We can’t load this bed right now" tone="warn">
        <p className="m-0">The booking system didn’t respond. Refresh the page in a moment, or message us on WhatsApp to book.</p>
        {back}
      </StateCard>
    );
  } else if (!data.session?.bookings_open) {
    problem = (
      <StateCard title="Bookings aren’t open yet">
        <p className="m-0">
          Online booking{data.session ? ` for the ${data.session.name} session` : ""} hasn’t opened. You can book an
          inspection in the meantime.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/inspection" className="btn btn-ink">Book an inspection</Link>
          <Link href="/#rooms" className="btn btn-outline">Back to rooms</Link>
        </div>
      </StateCard>
    );
  } else if (!room || !Number.isInteger(bed) || bed < 1 || bed > room.capacity) {
    problem = (
      <StateCard title="We couldn’t find that bed" tone="warn">
        <p className="m-0">This link doesn’t match a bed at Mau Lodge. Pick a bed from the rooms list instead.</p>
        {back}
      </StateCard>
    );
  }

  return (
    <PageShell contact={data.contact}>
      {problem ?? (
        <>
          <p className="m-0 mb-2 text-sm text-muted">
            <Link href="/#rooms" className="inline-flex min-h-11 items-center underline">
              Rooms
            </Link>{" "}
            / Book your bed
          </p>
          <h1 className="m-0 mb-9 max-w-[16ch] font-display text-[clamp(34px,5vw,56px)] font-bold leading-none tracking-[-0.03em]">
            Almost yours. Tell us who’s moving in.
          </h1>
          <CheckoutFlow
            roomId={room!.room_id}
            roomNumber={room!.room_number}
            roomType={room!.room_type}
            bed={bed}
            sessionName={data.session!.name}
            semester={data.session!.current_semester}
            roomPrices={data.roomPrices[room!.room_type_id] ?? {}}
            addons={data.addons}
            reserved={(room!.reserved_beds ?? []).includes(bed)}
            taken={(room!.taken_beds ?? []).includes(bed)}
          />
        </>
      )}
    </PageShell>
  );
}
