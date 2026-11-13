"use client";

/**
 * Opens the Paystack popup for a transaction that start-checkout already
 * initialised on the server. Throws if the popup library can't load, so the
 * caller can fall back to redirecting to Paystack's hosted page.
 */
export async function openPaystackPopup(
  accessCode: string,
  handlers: { onSuccess: () => void; onCancel: () => void; onError: (message: string) => void },
) {
  const { default: PaystackPop } = await import("@paystack/inline-js");
  const popup = new PaystackPop();
  popup.resumeTransaction(accessCode, {
    onSuccess: () => handlers.onSuccess(),
    onCancel: () => handlers.onCancel(),
    onError: (e) => handlers.onError(e?.message ?? "Paystack couldn't load this payment."),
  });
}
