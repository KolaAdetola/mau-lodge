import type { Metadata } from "next";
import { Addons } from "@/components/home/Addons";
import { FinalCta } from "@/components/home/FinalCta";
import { Footer } from "@/components/home/Footer";
import { Gallery } from "@/components/home/Gallery";
import { Hero } from "@/components/home/Hero";
import { Included } from "@/components/home/Included";
import { JsonLd } from "@/components/home/JsonLd";
import { Location } from "@/components/home/Location";
import { Nav } from "@/components/home/Nav";
import { RoomsSection } from "@/components/home/RoomsSection";
import { Steps } from "@/components/home/Steps";
import { Ticker } from "@/components/home/Ticker";
import { WhatsAppFab } from "@/components/home/WhatsAppFab";
import { AvailabilityProvider } from "@/components/rooms/AvailabilityProvider";
import { ContinueBar } from "@/components/rooms/ContinueBar";
import { getHomeData } from "@/lib/data";

// Public data (prices, rooms, content) is re-read from Supabase at most once a minute.
// Bed availability is kept live in the browser on top of that.
export const revalidate = 60;

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const data = await getHomeData();
  const bookingsOpen = data.session?.bookings_open ?? false;
  const semester = data.session?.current_semester ?? 1;

  return (
    <AvailabilityProvider initial={data.availability} hasInitial={data.state === "ok"}>
      <JsonLd contact={data.contact} />
      <Nav />
      <main>
        <Hero bookingsOpen={bookingsOpen} banner={data.banner} photos={data.heroPhotos} />
        <Ticker />
        <RoomsSection
          roomTypes={data.roomTypes}
          roomPrices={data.roomPrices}
          roomPhotos={data.roomPhotos}
          sessionName={data.session?.name ?? null}
          semester={semester}
          renewalUntil={data.session?.renewal_open_until ?? null}
          bookingsOpen={bookingsOpen}
          holdMinutes={data.holdMinutes}
        />
        <Included />
        <Addons addons={data.addons} yearAvailable={semester === 1} />
        <Gallery items={data.gallery} />
        <Steps holdMinutes={data.holdMinutes} />
        <Location contact={data.contact} location={data.location} />
        <FinalCta />
      </main>
      <Footer contact={data.contact} />
      <ContinueBar />
      <WhatsAppFab number={data.contact.whatsapp} />
    </AvailabilityProvider>
  );
}
