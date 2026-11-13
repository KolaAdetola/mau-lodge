import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getServerClient } from "@/lib/supabase/server";

export type ActionState = { ok: boolean; message: string } | null;

export const fail = (message: string): ActionState => ({ ok: false, message });
export const done = (message: string): ActionState => ({ ok: true, message });

/**
 * For Server Actions: returns the caretaker's client, or an error state to hand back to the form.
 * Row-level security would block a non-admin anyway; this gives a clear message first.
 */
export async function adminClient(): Promise<{ db: SupabaseClient; user: User } | { error: ActionState }> {
  const db = await getServerClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return { error: fail("Your session has ended. Sign in again to continue.") };
  const { data: isAdmin } = await db.rpc("is_admin");
  if (!isAdmin) return { error: fail("This account isn’t an admin, so nothing was changed.") };
  return { db, user };
}

/** Turns a database error into something the caretaker can act on. */
export function explain(error: { message: string; code?: string } | null, fallback: string) {
  if (!error) return fallback;
  if (error.code === "23505") return "That already exists. Use a different name or number.";
  if (error.code === "23503") return "This is still in use elsewhere, so it can’t be removed.";
  if (error.code === "42501") return "You don’t have permission to do that.";
  return `${fallback} (${error.message})`;
}
