"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { StartCheckoutResponse } from "@/lib/checkout";
import { formatNaira } from "@/lib/money";
import { HoldCountdown } from "./HoldCountdown";
import { openPaystackPopup } from "./paystack";

/** Step 2 of checkout: the bed is held; pay through the Paystack popup before the hold runs out. */
export function PaymentPanel({
  checkout,
  email,
  onExpire,
  onPaid,
}: {
  checkout: StartCheckoutResponse;
  email: string;
  onExpire: () => void;
  onPaid: () => void;
}) {
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const confirmUrl = `/booking/confirmed?reference=${encodeURIComponent(checkout.reference)}`;

  const pay = async () => {
    setOpening(true);
    setMessage(null);
    try {
      await openPaystackPopup(checkout.access_code, {
        onSuccess: () => {
          onPaid();
          router.push(confirmUrl);
        },
        onCancel: () => {
          setOpening(false);
          setMessage("You closed the payment window. Your bed is still held, so you can try again.");
        },
        onError: (m) => {
          setOpening(false);
          setMessage(`${m} Try again, or use the Paystack page link below.`);
        },
      });
    } catch {
      // The popup script couldn't load (blocked or offline): use Paystack's hosted page instead.
      window.location.assign(checkout.authorization_url);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="m-0 font-display text-[28px] font-bold leading-tight tracking-[-0.02em]">Your bed is held. Pay to keep it.</h2>
        <p className="m-0 mt-2 text-muted">
          Check the total, then pay with card, bank transfer or USSD through Paystack. Your receipt goes to {email}.
        </p>
      </div>

      <HoldCountdown expiresAt={checkout.hold_expires_at} onExpire={onExpire} />

      {message && (
        <p role="status" className="m-0 rounded-[22px] bg-warn-bg px-[22px] py-4 text-[15px] text-warn">
          {message}
        </p>
      )}

      <button type="button" onClick={pay} disabled={opening} className="btn btn-sky w-full">
        {opening ? "Opening Paystack…" : `Pay ${formatNaira(checkout.breakdown.total_kobo)}`}
      </button>

      <p className="m-0 text-sm text-muted">
        Payment window not opening?{" "}
        <a href={checkout.authorization_url} className="inline-flex min-h-11 items-center font-semibold text-ink underline">
          Pay on Paystack’s page instead
        </a>
        . Already paid?{" "}
        <a href={confirmUrl} className="inline-flex min-h-11 items-center font-semibold text-ink underline">
          Check your booking
        </a>
        .
      </p>
      <p className="m-0 text-sm text-muted">Reference: {checkout.reference}</p>
    </div>
  );
}
