"use client";

import { LogIn, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { isActivePath, NAV_ITEMS } from "./nav-items";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader({ name, logoId }: { name: string; logoId: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="shell flex h-16 items-center justify-between gap-6">
        <Link href="/" className="rounded-sm" aria-label={`${name} home`}><Logo name={name} logoId={logoId} /></Link>
        <div className="ml-auto flex items-center gap-2">
          <nav aria-label="Main" className="hidden items-center gap-1 xl:flex">
            {NAV_ITEMS.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("rounded-md px-3 py-2 text-sm font-medium transition-colors", active ? "bg-accent text-royal-deep" : "text-muted-foreground hover:text-foreground")}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <ThemeToggle />
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/admin/login" aria-label="Admin sign in">
              <LogIn className="sm:hidden" aria-hidden />
              <span className="hidden sm:inline">Admin sign in</span>
              <span className="sm:hidden">Sign in</span>
            </Link>
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
            </DialogTrigger>
            <SheetContent title="Menu">
              <div className="flex h-16 items-center border-b px-5"><Logo name={name} logoId={logoId} /></div>
              <nav aria-label="Main" className="grid gap-1 p-3">
                {NAV_ITEMS.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn("rounded-md px-3 py-3 font-medium", active ? "bg-accent text-royal-deep" : "hover:bg-muted")}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </SheetContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
