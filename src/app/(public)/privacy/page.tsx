import { PageHeader, RichText } from "@/components/public/page-parts";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const generateMetadata = () => pageMetadata({ title: "Privacy Policy", path: "/privacy" });

export default async function PrivacyPage() {
  const { legalPrivacy: html } = await getSettings();
  return (
    <>
      <PageHeader title="Privacy Policy" />
      <div className="shell space-y-10 py-12 sm:py-16">
        {html ? <RichText html={html} className="max-w-3xl" /> : <p className="text-muted-foreground">This page has not been written yet.</p>}
        <section className="max-w-3xl border-t pt-8" aria-labelledby="application-privacy">
          <h2 id="application-privacy" className="text-xl font-semibold">Collaboration applications and CVs</h2>
          <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground">
            <p>Application details and CV files are stored in the site database and private server-side file storage. CVs are not publicly accessible; only signed-in administrators can review or download them. We use application information to assess collaboration requests and contact applicants.</p>
            <p>There is no automatic expiry schedule configured. An administrator can delete an application, which also removes its CV file. You may request correction or deletion through the <a className="font-medium text-royal underline-offset-4 hover:underline" href="/contact">contact page</a>; deletion requests are handled by an administrator.</p>
          </div>
        </section>
      </div>
    </>
  );
}
