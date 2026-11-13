export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// Supabase calls this the "publishable" key on newer projects and the "anon" key on older ones. Either name works.
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** False until .env.local is filled in. Pages then show a clear message instead of crashing. */
export const isSupabaseConfigured =
  /^https?:\/\//.test(SUPABASE_URL) && !SUPABASE_URL.includes("your-project-ref") && SUPABASE_ANON_KEY.length > 20;
