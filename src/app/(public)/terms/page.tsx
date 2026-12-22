import { PageHeader, RichText } from "@/components/public/page-parts";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const generateMetadata = () => pageMetadata({ title: "Terms of Use", path: "/terms" });

export default async function TermsPage() {
  const { legalTerms: html } = await getSettings();
  return (
    <>
      <PageHeader title="Terms of Use" />
      <div className="shell py-12 sm:py-16">
        {html ? <RichText html={html} className="max-w-3xl" /> : <p className="text-muted-foreground">This page has not been written yet.</p>}
      </div>
    </>
  );
}
