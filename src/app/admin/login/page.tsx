import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { Logo } from "@/components/layout/logo";
import { getCurrentAdmin } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getCurrentAdmin()) redirect("/admin");
  const s = await getSettings();
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-between gap-12 px-6 py-8 sm:px-12">
        <Link href="/" className="self-start rounded-sm"><Logo name={s.labShortName || "Research Lab"} logoId={s.logoId} /></Link>
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-3xl font-semibold">Admin sign in</h1>
          <p className="mb-8 mt-2 text-muted-foreground">Manage publications, projects and website content.</p>
          <LoginForm />
        </div>
        <p className="text-sm text-muted-foreground">Accounts are created by a super admin. Ask one if you need access or a new password.</p>
      </div>
      <div className="relative hidden overflow-hidden bg-navy lg:block" aria-hidden>
        <svg viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" fill="none" stroke="#7f9bf0">
          {[90, 180, 290, 420, 570].map((r, i) => <circle key={r} cx="400" cy="450" r={r} strokeOpacity={0.5 - i * 0.085} strokeWidth={1.25} />)}
          <path strokeOpacity=".22" d="M400 0v900M0 450h800" />
          <circle cx="400" cy="450" r="26" stroke="#fff" strokeWidth="4" /><circle cx="400" cy="450" r="7" fill="#16b8d4" stroke="none" />
          <circle cx="605" cy="245" r="13" fill="#16b8d4" stroke="none" />
        </svg>
      </div>
    </main>
  );
}
