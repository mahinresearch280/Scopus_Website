import Link from "next/link";
import type { ReactNode } from "react";
import { RESEARCHGATE_RESEARCH_URL } from "@/lib/external-links";
import { SETTINGS, SOCIAL_LINKS, type SiteSettings } from "@/lib/settings-schema";
import { SocialLinks } from "@/components/public/social-links";
import { Logo } from "./logo";
import { NAV_ITEMS } from "./nav-items";

const linkClass = "text-white/75 transition-colors hover:text-white";

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="mt-4 grid gap-2.5 text-sm">{children}</ul>
    </div>
  );
}

export function SiteFooter({ settings: s, areas }: { settings: SiteSettings; areas: { slug: string; name: string }[] }) {
  const social = SOCIAL_LINKS.filter((k) => s[k]).map((k) => ({ label: SETTINGS[k].label, href: s[k] }));
  return (
    <footer className="mt-auto bg-navy text-white [--logo-ring:#7f9bf0]">
      <div className="shell grid gap-x-8 gap-y-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.2fr_1.2fr]">
        <div className="max-w-sm">
          <Logo name={s.labShortName} logoId={s.logoId} />
          <p className="mt-5 font-medium">{s.labName}</p>
          {s.labDescription && <p className="mt-2 text-sm leading-relaxed text-white/75">{s.labDescription}</p>}
        </div>
        <Column title="Website">
          {NAV_ITEMS.slice(1).map((i) => <li key={i.href}><Link className={linkClass} href={i.href}>{i.label}</Link></li>)}
          <li><Link className={linkClass} href="/announcements">Announcements</Link></li>
          <li><a className={linkClass} href={RESEARCHGATE_RESEARCH_URL} target="_blank" rel="noopener noreferrer">ResearchGate</a></li>
        </Column>
        {areas.length > 0 && (
          <Column title="Research">
            {areas.slice(0, 8).map((a) => <li key={a.slug}><Link className={linkClass} href={`/research/${a.slug}`}>{a.name}</Link></li>)}
          </Column>
        )}
        <div className="grid content-start gap-10">
          <Column title="Contact">
            {s.contactAddress && <li className="whitespace-pre-line text-white/75">{s.contactAddress}</li>}
            {s.contactEmail && <li><a className={linkClass} href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></li>}
            {s.contactPhone && <li><a className={linkClass} href={`tel:${s.contactPhone.replace(/[^+\d]/g, "")}`}>{s.contactPhone}</a></li>}
            <li><Link className={linkClass} href="/contact">Send us a message</Link></li>
          </Column>
          {social.length > 0 && <div><h2 className="text-sm font-semibold">Follow</h2><SocialLinks links={social} tone="dark" className="mt-4 flex-col items-start" /></div>}
        </div>
      </div>
      <div className="border-t border-white/12">
        <div className="shell flex flex-col gap-3 py-6 text-sm text-white/70 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {s.footerText}</p>
          <p className="flex gap-6"><Link className={linkClass} href="/privacy">Privacy Policy</Link><Link className={linkClass} href="/terms">Terms of Use</Link></p>
        </div>
      </div>
    </footer>
  );
}
