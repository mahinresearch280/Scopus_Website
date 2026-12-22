import { Megaphone } from "lucide-react";
import Link from "next/link";
import { AnnouncementCard } from "@/components/public/cards";
import { EmptyState, PageHeader } from "@/components/public/page-parts";
import { Pagination } from "@/components/public/pagination";
import { getAnnouncements, pageParam, param } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const generateMetadata = () => pageMetadata({ title: "Announcements", description: "News and updates from the laboratory.", path: "/announcements" });

export default async function AnnouncementsPage({ searchParams }: PageProps<"/announcements">) {
  const sp = await searchParams;
  const category = param(sp, "category").slice(0, 60);
  const page = pageParam(sp);
  const { items, pages, categories } = await getAnnouncements({ category, page });
  const href = (c: string, p = 1) => {
    const q = new URLSearchParams({ ...(c ? { category: c } : {}), ...(p > 1 ? { page: String(p) } : {}) });
    return q.size ? `/announcements?${q}` : "/announcements";
  };

  return (
    <>
      <PageHeader title="Announcements" intro="News and updates from the laboratory." />
      <div className="shell py-10 sm:py-14">
        {categories.length > 1 && (
          <nav aria-label="Filter by category" className="mb-8 flex flex-wrap gap-2">
            {["", ...categories].map((c) => (
              <Link key={c || "all"} href={href(c)} scroll={false} aria-current={c === category ? "true" : undefined} className={cn("rounded-full border px-4 py-1.5 text-sm font-medium transition-colors", c === category ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:border-muted-brand hover:text-foreground")}>{c || "All"}</Link>
            ))}
          </nav>
        )}
        {items.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((a) => <AnnouncementCard key={a.id} announcement={a} />)}</div>
          : <EmptyState icon={Megaphone} title={category ? "Nothing in this category" : "No announcements yet"}>{category ? "Choose another category to see more." : "News from the lab will appear here."}</EmptyState>}
        <div className="mt-8"><Pagination page={page} pages={pages} hrefFor={(p) => href(category, p)} /></div>
      </div>
    </>
  );
}
