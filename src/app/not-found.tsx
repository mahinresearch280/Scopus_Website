import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-md">
        <h1 className="text-3xl font-semibold">This page does not exist</h1>
        <p className="mt-3 text-muted-foreground">The address may have changed, or the page may have been removed.</p>
        <Link href="/" className={`${buttonVariants()} mt-6`}>Go to the homepage</Link>
      </div>
    </main>
  );
}
