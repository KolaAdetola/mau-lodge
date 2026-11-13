import type { Metadata } from "next";
import { ActionForm } from "@/components/admin/ActionForm";
import { Logo } from "@/components/ui/icons";
import { signIn } from "@/lib/admin/actions";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-[#F5F7FB] p-4">
      <div className="a-card w-full max-w-[400px] !p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <Logo size={24} />
          <b className="text-[15px] tracking-[0.12em]">MAU LODGE</b>
        </div>
        <h1 className="a-h1">Caretaker sign in</h1>
        <p className="a-muted m-0 mb-5 mt-1">Use the email and password set up for you.</p>
        <ActionForm action={signIn} submit="Sign in" pending="Signing in…">
          <div>
            <label htmlFor="email" className="a-label">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" inputMode="email" required className="a-input" />
          </div>
          <div>
            <label htmlFor="password" className="a-label">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="a-input" />
          </div>
        </ActionForm>
      </div>
    </main>
  );
}
