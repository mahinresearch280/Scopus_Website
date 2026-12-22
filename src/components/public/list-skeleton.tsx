import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder with the same shape as the list pages, so nothing jumps when content arrives. */
export function ListSkeleton({ layout }: { layout: "rows" | "cards" }) {
  return (
    <div role="status" aria-label="Loading">
      <div className="border-b bg-card"><div className="shell py-10 sm:py-14"><Skeleton className="h-11 w-72 max-w-full" /><Skeleton className="mt-5 h-6 w-[28rem] max-w-full" /></div></div>
      <div className="shell py-10 sm:py-14">
        {layout === "rows" ? (
          <><Skeleton className="h-32 rounded-xl" /><div className="mt-14 divide-y rounded-xl border bg-card">{[0, 1, 2, 3].map((i) => <div key={i} className="grid gap-3 p-7 md:pl-32"><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-14" /></div>)}</div></>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="rounded-xl border bg-card p-6"><Skeleton className="size-7" /><Skeleton className="mt-5 h-5 w-2/3" /><Skeleton className="mt-3 h-16" /></div>)}</div>
        )}
      </div>
    </div>
  );
}
