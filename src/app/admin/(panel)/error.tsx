"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="py-16">
      <h1 className="text-2xl font-semibold">This page could not load</h1>
      <p className="mt-2 max-w-md text-muted-foreground">The details are in the server log. Trying again usually fixes it.</p>
      <Button className="mt-6" onClick={reset}>Try again</Button>
    </div>
  );
}
