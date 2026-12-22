import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { LogoMark } from "@/components/layout/logo";
import { getCurrentAdmin } from "@/lib/auth/session";
import { getFooterResearchAreas } from "@/lib/queries/public";
import { getSettings } from "@/lib/settings";

// Rendered per request so anything published, edited or unpublished shows immediately.
export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const [settings, admin, areas] = await Promise.all([getSettings(), getCurrentAdmin(), getFooterResearchAreas()]);
  const maintenance = settings.maintenanceMode === "true";

  if (maintenance && !admin) {
    return (
      <main className="grid min-h-dvh place-items-center bg-navy px-6 text-white [--logo-ring:#7f9bf0]">
        <div className="max-w-lg">
          <LogoMark className="size-12" />
          <h1 className="mt-8 text-3xl font-semibold">{settings.labName}</h1>
          <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-white/80">{settings.maintenanceMessage}</p>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:shadow-pop">Skip to content</a>
      {maintenance && <p className="bg-warning px-4 py-2 text-center text-sm text-white">Maintenance mode is on. Only signed-in administrators can see this website.</p>}
      <SiteHeader name={settings.labShortName} logoId={settings.logoId} />
      <main id="content" className="flex-1">{children}</main>
      <SiteFooter settings={settings} areas={areas} />
    </div>
  );
}
