"use client";

import { useActionState, useRef, useState } from "react";
import { refundBooking } from "@/lib/admin/actions";
import { formatNaira, nairaToKobo } from "@/lib/money";

/** Refund form with a confirm dialog. Money only moves after the caretaker confirms the exact amount. */
export function RefundForm({ bookingId, remainingKobo, resident }: { bookingId: string; remainingKobo: number; resident: string }) {
  const [state, action, pending] = useActionState(refundBooking, null);
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const kobo = amount.trim() ? nairaToKobo(amount) : remainingKobo;
  const full = kobo === remainingKobo;

  const review = () => {
    if (kobo == null || kobo <= 0) return setError("Enter the amount in naira, like 50000, or leave it empty to refund everything.");
    if (kobo > remainingKobo) return setError(`You can refund up to ${formatNaira(remainingKobo)} on this booking.`);
    if (reason.trim().length < 3) return setError("Give a short reason. It’s kept in the records.");
    setError(null);
    dialogRef.current?.showModal();
  };

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-3.5">
      <input type="hidden" name="booking_id" value={bookingId} />
      <div>
        <label htmlFor="refund-amount" className="a-label">Amount in naira</label>
        <input
          id="refund-amount"
          name="amount"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={`Leave empty for the full ${formatNaira(remainingKobo)}`}
          className="a-input"
        />
        <p className="a-muted m-0 mt-1.5">A full refund frees the bed. A partial refund leaves the resident in the bed.</p>
      </div>
      <div>
        <label htmlFor="refund-reason" className="a-label">Reason</label>
        <input id="refund-reason" name="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Student withdrew before resumption" className="a-input" />
      </div>

      {error && <p role="alert" className="m-0 rounded-[10px] bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
      {state && (
        <p role={state.ok ? "status" : "alert"} className={`m-0 rounded-[10px] px-3 py-2 text-sm ${state.ok ? "bg-[#e3f4ea] text-[#14613a]" : "bg-danger-bg text-danger"}`}>
          {state.message}
        </p>
      )}

      <div>
        <button type="button" onClick={review} disabled={pending} className="a-btn a-btn-danger">
          {pending ? "Sending refund…" : "Refund…"}
        </button>
      </div>

      <dialog ref={dialogRef} aria-labelledby="refund-confirm-title" className="m-auto w-[min(420px,calc(100%-32px))] rounded-2xl border border-line p-5 backdrop:bg-night/50">
        <h3 id="refund-confirm-title" className="m-0 text-lg font-bold">Refund {formatNaira(kobo)} to {resident}?</h3>
        <p className="a-muted mb-4 mt-2">
          {full
            ? "This is a full refund. The booking will be cancelled and the bed will be free for someone else."
            : "This is a partial refund. The resident keeps the bed."}{" "}
          The money goes back through Paystack and this can’t be undone.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => dialogRef.current?.close()} className="a-btn">Don’t refund</button>
          <button
            type="button"
            className="a-btn a-btn-primary"
            onClick={() => {
              dialogRef.current?.close();
              formRef.current?.requestSubmit();
            }}
          >
            Yes, refund {formatNaira(kobo)}
          </button>
        </div>
      </dialog>
    </form>
  );
}
