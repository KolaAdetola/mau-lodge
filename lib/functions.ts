import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./supabase/env";

export type FunctionResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

/**
 * Calls a Supabase Edge Function. All payment logic lives in those functions;
 * the site only sends ids and choices, never prices.
 * `token` is the caretaker's session token, needed for admin-refund only.
 */
export async function callFunction<T>(name: string, body: unknown, token?: string): Promise<FunctionResult<T>> {
  if (!isSupabaseConfigured) {
    return { ok: false, status: 0, error: "The site isn't connected to its database yet." };
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token ?? SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: (data && typeof data.error === "string" && data.error) || "Something went wrong. Please try again.",
      };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, status: 0, error: "Couldn't reach the server. Check your connection and try again." };
  }
}
