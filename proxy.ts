import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Next.js 16 calls this file proxy.ts (it was middleware.ts in earlier versions).
// It protects every /admin page: no login, no entry.
export function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/admin/:path*"],
};
