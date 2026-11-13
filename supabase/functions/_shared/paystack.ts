const BASE = "https://api.paystack.co";
const SECRET = () => Deno.env.get("PAYSTACK_SECRET_KEY")!;

async function call(path: string, init: RequestInit = {}) {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { Authorization: `Bearer ${SECRET()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await res.json();
  if (!res.ok || body.status === false) throw new Error(`Paystack ${path}: ${body.message ?? res.status}`);
  return body.data;
}

export const initializeTransaction = (p: {
  email: string; amount: number; reference: string; callback_url?: string; metadata?: Record<string, unknown>;
}) => call("/transaction/initialize", { method: "POST", body: JSON.stringify(p) });

export const verifyTransaction = (reference: string) =>
  call(`/transaction/verify/${encodeURIComponent(reference)}`);

export const createRefund = (p: { transaction: string; amount?: number; merchant_note?: string }) =>
  call("/refund", { method: "POST", body: JSON.stringify(p) });

// Webhook signature: HMAC-SHA512 of the raw body with the secret key
export async function validSignature(raw: string, signature: string | null) {
  if (!signature) return false;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(SECRET()), { name: "HMAC", hash: "SHA-512" }, false, ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}
