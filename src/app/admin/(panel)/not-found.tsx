import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <div className="py-16">
      <h1 className="text-2xl font-semibold">This item does not exist</h1>
      <p className="mt-2 max-w-md text-muted-foreground">It may have been deleted.</p>
      <Link href="/admin" className={`${buttonVariants()} mt-6`}>Go to the overview</Link>
    </div>
  );
}
