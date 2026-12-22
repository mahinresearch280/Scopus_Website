import { relativeTime } from "@/lib/format";

export interface ActivityItem { id: string; adminName: string; action: string; entityType: string; entityLabel: string; createdAt: Date }

/** "Amina updated the project Title". Account entries read as "Amina signed in". */
export function ActivityText({ item: a }: { item: ActivityItem }) {
  return (
    <>
      <span className="font-medium">{a.adminName}</span> {a.action}
      {a.entityType !== "Account" && <>{a.entityType === "Settings" ? " " : ` the ${a.entityType.toLowerCase()} `}<span className="font-medium">{a.entityLabel}</span></>}
    </>
  );
}

export function ActivityList({ items }: { items: ActivityItem[] }) {
  return (
    <ul className="grid gap-4">
      {items.map((a) => <li key={a.id} className="text-sm leading-snug"><p className="line-clamp-3 break-words"><ActivityText item={a} /></p><p className="mt-0.5 text-xs text-muted-foreground">{relativeTime(a.createdAt)}</p></li>)}
    </ul>
  );
}
