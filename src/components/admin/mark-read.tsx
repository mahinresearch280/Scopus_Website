"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { setMessageRead } from "@/actions/messages";

/** Opening a message marks it as read. Done from the browser so that prefetching the page does not count. */
export function MarkRead({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => {
    void setMessageRead({ id, isRead: true }).then((r) => r.ok && router.refresh());
  }, [id, router]);
  return null;
}
