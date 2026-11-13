import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/ui/icons";
import { signOut } from "@/lib/admin/actions";
import { getServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s — Mau Lodge admin" },
  robots: { index: false, follow: false },
};

// Every admin page reads live data as the signed-in caretaker.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const db = await getServerClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/admin/login");

  // Signed in is not enough: the account must be in the admins table.
  const { data: isAdmin } = await db.rpc("is_admin");

  const signOutButton = (
    <form action={signOut}>
      <button type="submit" className="a-btn">Sign out</button>
    </form>
  );

  if (!isAdmin) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-[#F5F7FB] p-4">
        <div className="a-card max-w-[440px] !p-6">
          <h1 className="a-h1">This account isn’t an admin</h1>
          <p className="a-muted mb-4 mt-2">
            You’re signed in as {user.email}, but that account hasn’t been given access to the Mau Lodge admin. Ask the
            owner to add it, or sign in with a different account.
          </p>
          {signOutButton}
        </div>
      </main>
    );
  }

  const { count } = await db.from("inspections").select("id", { count: "exact", head: true }).eq("status", "requested");

  return (
    <div className="min-h-svh bg-[#F5F7FB] text-[16px] text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-[#F5F7FB]/95 backdrop-blur">
        <div className="mx-auto max-w-[960px] px-4 pt-3">
          <div className="mb-2 flex items-center justify-between gap-3">
            <Link href="/admin" className="flex min-h-11 items-center gap-2.5 text-ink no-underline">
              <Logo size={22} />
              <b className="text-[14px] tracking-[0.12em]">MAU LODGE ADMIN</b>
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/" className="a-btn max-[520px]:hidden">View site</Link>
              {signOutButton}
            </div>
          </div>
          <AdminNav newInspections={count ?? 0} />
        </div>
      </header>
      <main className="mx-auto max-w-[960px] px-4 pb-16 pt-6">{children}</main>
    </div>
  );
}
