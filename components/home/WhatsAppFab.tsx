"use client";

import { WhatsAppIcon } from "@/components/ui/icons";
import { useAvailabilityContext } from "@/components/rooms/AvailabilityProvider";
import { whatsappHref } from "@/lib/site";

/** Floating WhatsApp button. Moves up out of the way while the "Continue" bar is showing. */
export function WhatsAppFab({ number }: { number: string }) {
  const { pick } = useAvailabilityContext();

  return (
    <a
      href={whatsappHref(number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Mau Lodge on WhatsApp"
      className={`fixed right-5 z-[45] flex size-[60px] items-center justify-center rounded-full bg-wa text-white shadow-[0_12px_30px_rgba(6,12,46,.35)] transition-[transform,bottom] duration-250 hover:scale-108 ${
        pick
          ? "bottom-[calc(96px+env(safe-area-inset-bottom,0px))] max-[520px]:bottom-[calc(150px+env(safe-area-inset-bottom,0px))]"
          : "bottom-[calc(20px+env(safe-area-inset-bottom,0px))]"
      }`}
    >
      <WhatsAppIcon />
    </a>
  );
}
