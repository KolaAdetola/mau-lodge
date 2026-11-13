declare module "@paystack/inline-js" {
  export type PaystackCallbacks = {
    onSuccess?: (transaction: { reference: string; status?: string }) => void;
    onCancel?: () => void;
    onLoad?: (response: unknown) => void;
    onError?: (error: { message: string }) => void;
  };

  export default class PaystackPop {
    /** Opens the popup for a transaction already initialised on the server. */
    resumeTransaction(accessCode: string, callbacks?: PaystackCallbacks): unknown;
  }
}
