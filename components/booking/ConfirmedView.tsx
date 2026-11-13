"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { StateCard } from "@/components/ui/PageShell";
import type { VerifyResponse } from "@/lib/checkout";
import { callFunction } from "@/lib/functions";
import { SITE, whatsappHref } from "@/lib/site";
import { Receipt } from "./Receipt";

const MAX_TRIES = 6; // the webhook or Paystack can lag a few seconds behind the redirect
const WAIT_MS = 3000;

type View =
  | { kind: "checking"; attempt: number }
  | { kind: "done"; result: VerifyResponse }
  | { kind: "error"; message: string };

/** Asks verify-payment about a reference, retrying a few times while the payment settles. */
export function ConfirmedView({ reference }: { reference: string }) {
  const [view, setView] = useState<View>({ kind: "checking", attempt: 1 });
  const run = useRef(0);

  const check = useCallback(async () => {
    const id = ++run.current;
    for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
      if (run.current !== id) return;
      setView({ kind: "checking", attempt });
      const res = await callFunction<VerifyResponse>("verify-payment", { reference });
      if (run.current !== id) return;

      const settled = res.ok && res.data.status !== "not_paid";
      if (settled) return setView({ kind: "done", result: res.data });
      if (attempt === MAX_TRIES) {
        return setView(res.ok ? { kind: "done", result: res.data } : { kind: "error", message: res.error });
      }
      await new Promise((r) => setTimeout(r, WAIT_MS));
    }
  }, [reference]);

  useEffect(() => {
    void check();
    return () => {
      run.current++;
    };
  }, [check]);

  const help = (
    <a
      href={whatsappHref(SITE.whatsapp, `Hello, I need help with my Mau Lodge booking. Reference: ${reference}`)}
      target="_blank"
      rel="noopener noreferrer"
      className="btn btn-outline"
    >
      Message us on WhatsApp
    </a>
  );
  const refLine = (
    <p className="m-0 text-sm">
      Reference: <span className="break-all font-mono">{reference}</span>
    </p>
  );

  if (view.kind === "checking") {
    return (
      <StateCard title="Confirming your payment…">
        <p className="m-0" role="status">
          Hold on while we check with Paystack. This usually takes a few seconds. Please don’t close this page.
        </p>
        <div className="skeleton h-3 w-full rounded-full" />
        {view.attempt > 2 && <p className="m-0 text-sm">Still checking (try {view.attempt} of {MAX_TRIES}).</p>}
      </StateCard>
    );
  }

  if (view.kind === "error") {
    return (
      <StateCard title="We couldn’t check your payment" tone="warn">
        <p className="m-0">{view.message}</p>
        <p className="m-0">If you were charged, your booking is safe: it will confirm as soon as we can reach Paystack.</p>
        {refLine}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => void check()} className="btn btn-ink">Check again</button>
          {help}
        </div>
      </StateCard>
    );
  }

  const { status, booking } = view.result;

  if ((status === "confirmed" || status === "already_confirmed") && booking) {
    return (
      <div className="mx-auto flex max-w-[640px] flex-col gap-6">
        <div className="print:hidden">
          <h1 className="m-0 font-display text-[clamp(36px,6vw,60px)] font-bold leading-none tracking-[-0.03em]">
            Your bed is booked.
          </h1>
          <p className="m-0 mt-4 text-lg text-muted">
            Bed {booking.bed_number} in Room {booking.rooms?.room_number} is yours. Keep this receipt and show it to the
            caretaker when you arrive.
          </p>
        </div>
        <Receipt booking={booking} reference={reference} />
        <div className="flex flex-wrap gap-3 print:hidden">
          <button type="button" onClick={() => window.print()} className="btn btn-ink">Download receipt</button>
          <Link href="/" className="btn btn-outline">Back to home</Link>
        </div>
        <p className="m-0 text-sm text-muted print:hidden">
          “Download receipt” opens your print window. Choose “Save as PDF” to keep a copy.
        </p>
      </div>
    );
  }

  if (status === "bed_lost") {
    return (
      <StateCard title="Your payment came in after the hold ran out" tone="warn">
        <p className="m-0">
          Someone else booked that bed before your payment arrived, so you’ve been refunded in full. Refunds usually
          reach your account within a few working days, depending on your bank.
        </p>
        {refLine}
        <div className="flex flex-wrap gap-3">
          <Link href="/#rooms" className="btn btn-ink">Pick another bed</Link>
          {help}
        </div>
      </StateCard>
    );
  }

  if (status === "not_paid") {
    return (
      <StateCard title="We haven’t received your payment yet" tone="warn">
        <p className="m-0">
          Paystack hasn’t confirmed this payment. If you paid by bank transfer it can take a few minutes. If you closed
          the payment window, nothing was charged.
        </p>
        {refLine}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => void check()} className="btn btn-ink">Check again</button>
          <Link href="/#rooms" className="btn btn-outline">Back to rooms</Link>
        </div>
      </StateCard>
    );
  }

  if (status === "amount_mismatch") {
    return (
      <StateCard title="Your payment needs a quick review" tone="warn">
        <p className="m-0">
          The amount Paystack received doesn’t match the booking total, so the bed hasn’t been confirmed automatically.
          Your money is safe. Message us with the reference below and we’ll sort it out.
        </p>
        {refLine}
        <div className="flex flex-wrap gap-3">{help}</div>
      </StateCard>
    );
  }

  if (status === "not_payable") {
    return (
      <StateCard title="This booking was cancelled or refunded" tone="warn">
        <p className="m-0">This booking is no longer active. If you were charged and haven’t been refunded, message us with the reference below.</p>
        {refLine}
        <div className="flex flex-wrap gap-3">
          <Link href="/#rooms" className="btn btn-ink">Pick a bed</Link>
          {help}
        </div>
      </StateCard>
    );
  }

  // not_found, or anything unexpected
  return (
    <StateCard title="We couldn’t find that booking" tone="warn">
      <p className="m-0">This reference doesn’t match a booking. Check the link in your Paystack email, or message us and we’ll look it up.</p>
      {refLine}
      <div className="flex flex-wrap gap-3">
        <Link href="/#rooms" className="btn btn-ink">Back to rooms</Link>
        {help}
      </div>
    </StateCard>
  );
}
