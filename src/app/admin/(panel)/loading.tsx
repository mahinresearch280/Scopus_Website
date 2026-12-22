import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="mb-6 flex justify-between"><Skeleton className="h-8 w-48" /><Skeleton className="h-10 w-36" /></div>
      <div className="rounded-xl border bg-card"><div className="border-b p-3"><Skeleton className="h-10" /></div>{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="flex items-center gap-6 border-b p-4 last:border-0"><Skeleton className="h-5 flex-1" /><Skeleton className="hidden h-5 w-40 sm:block" /><Skeleton className="h-5 w-20" /></div>)}</div>
    </div>
  );
}
