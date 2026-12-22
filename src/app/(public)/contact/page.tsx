import type { ReactNode } from "react";
import { ContactForm } from "@/components/public/contact-form";
import { PageHeader } from "@/components/public/page-parts";
import { SocialLinks } from "@/components/public/social-links";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { SETTINGS, SOCIAL_LINKS } from "@/lib/settings-schema";

export const generateMetadata = () => pageMetadata({ title: "Contact", description: "Get in touch with the laboratory.", path: "/contact" });

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div className="border-b py-5 first:pt-0 last:border-0"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 whitespace-pre-line">{children}</dd></div>;
}

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const [s, params] = await Promise.all([getSettings(), searchParams]);
  const social = SOCIAL_LINKS.filter((k) => s[k]).map((k) => ({ label: SETTINGS[k].label, href: s[k] }));
  const requestedSubject = Array.isArray(params.subject) ? params.subject[0] : params.subject;
  const initialSubject = requestedSubject === "Research collaboration" || requestedSubject === "APC support"
    ? requestedSubject
    : "";
  const hasDetails = s.contactEmail || s.contactPhone || s.contactAddress || social.length > 0;
  return (
    <>
      <PageHeader title="Contact us" intro="Questions about our research, or an idea for working together? Send us a message." />
      <div className="shell grid gap-x-14 gap-y-12 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ContactForm initialSubject={initialSubject} />
        <aside>
          <h2 className="mb-6 text-xl font-semibold">Contact information</h2>
          {hasDetails ? <dl>
            {s.contactEmail && <Detail label="Email"><a href={`mailto:${s.contactEmail}`} className="text-primary hover:underline">{s.contactEmail}</a></Detail>}
            {s.contactPhone && <Detail label="Phone">{s.contactPhone}</Detail>}
            {s.contactAddress && <Detail label="Location">{s.contactAddress}</Detail>}
            {social.length > 0 && <Detail label="Social media"><SocialLinks links={social} className="mt-2" /></Detail>}
          </dl> : <p className="leading-relaxed text-muted-foreground">Messages are saved for the lab administrators. Email notifications and confirmations are sent only when mail delivery is configured.</p>}
        </aside>
      </div>
    </>
  );
}
