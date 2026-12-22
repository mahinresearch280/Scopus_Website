"use client";

import { Button } from "@/components/ui/button";

export default function PublicError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell py-24">
      <h1 className="text-3xl font-semibold">This page could not load</h1>
      <p className="mt-3 max-w-md text-muted-foreground">Something went wrong on our side. Trying again usually fixes it.</p>
      <Button className="mt-6" onClick={reset}>Try again</Button>
    </div>
  );
}
