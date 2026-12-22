import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="shell py-24">
      <h1 className="text-3xl font-semibold">This page does not exist</h1>
      <p className="mt-3 max-w-md text-muted-foreground">The address may have changed, or the item may have been unpublished.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/publications" className={buttonVariants()}>Browse publications</Link>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>Go to the homepage</Link>
      </div>
    </div>
  );
}
