"use client";

import { Bell, ChevronRight, ExternalLink, LogOut, Menu, PanelLeft, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { logout } from "@/actions/auth";
import { LogoMark } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger, SheetContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { Role } from "@/generated/prisma/enums";
import { can } from "@/lib/auth/permissions";
import { ROLE_LABELS } from "@/lib/format";
import { cn, initials } from "@/lib/utils";
import { ADMIN_NAV, adminCrumbs } from "./admin-nav";

interface ShellProps {
  admin: { name: string; email: string; role: Role };
  siteName: string;
  unread: { count: number; latest: { id: string; name: string; subject: string; when: string }[] };
  defaultCollapsed: boolean;
  children: ReactNode;
}

const itemClass = "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-white";

function SidebarContent({ role, siteName, unread, collapsed, onNavigate }: { role: Role; siteName: string; unread: number; collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <>
      <Link href="/admin" onClick={onNavigate} className={cn("flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5 font-semibold tracking-tight focus-visible:outline-white", collapsed && "justify-center px-0")}>
        <LogoMark className="size-7 shrink-0" />{collapsed ? <span className="sr-only">{siteName} admin</span> : <span className="truncate">{siteName}</span>}
      </Link>
      <nav aria-label="Admin" className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
        {ADMIN_NAV.filter((n) => can(role, n.permission)).map((n) => {
          const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
          const badge = n.badge === "unread" && unread > 0;
          return (
            <Link
              key={n.href} href={n.href} onClick={onNavigate} aria-current={active ? "page" : undefined} title={collapsed ? n.label : undefined}
              className={cn(itemClass, "relative", active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/7 hover:text-white", collapsed && "justify-center px-0")}
            >
              <n.icon className="size-[1.125rem] shrink-0" aria-hidden />
              <span className={collapsed ? "sr-only" : undefined}>{n.label}</span>
              {badge && (collapsed ? <span className="absolute right-3 top-2 size-2 rounded-full bg-cyan" aria-hidden /> : <span className="ml-auto rounded-full bg-cyan px-2 text-xs font-semibold leading-5 text-navy">{unread}<span className="sr-only"> unread</span></span>)}
            </Link>
          );
        })}
        <form action={logout} className="mt-auto border-t border-white/10 pt-3">
          <button type="submit" title={collapsed ? "Logout" : undefined} className={cn(itemClass, "w-full text-white/70 hover:bg-white/7 hover:text-white", collapsed && "justify-center px-0")}>
            <LogOut className="size-[1.125rem]" aria-hidden /><span className={collapsed ? "sr-only" : undefined}>Logout</span>
          </button>
        </form>
      </nav>
    </>
  );
}

export function AdminShell({ admin, siteName, unread, defaultCollapsed, children }: ShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const crumbs = adminCrumbs(pathname);

  function toggle() {
    setCollapsed(!collapsed);
    document.cookie = `admin_sidebar=${collapsed ? "open" : "collapsed"}; path=/admin; max-age=31536000; samesite=lax`;
  }

  return (
    <div className="min-h-dvh lg:flex">
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col bg-navy text-white [--logo-ring:#7f9bf0] transition-[width] duration-200 lg:flex", collapsed ? "w-[4.5rem]" : "w-64")}>
        <SidebarContent role={admin.role} siteName={siteName} unread={unread.count} collapsed={collapsed} />
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-card px-4 sm:gap-3 sm:px-6">
          <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
            <DialogTrigger asChild><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu"><Menu /></Button></DialogTrigger>
            <SheetContent title="Admin menu" className="bg-navy text-white [--logo-ring:#7f9bf0]">
              <SidebarContent role={admin.role} siteName={siteName} unread={unread.count} onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Dialog>
          <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}><PanelLeft /></Button>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 text-sm">
              {crumbs.map((c, i) => (
                <li key={i} className={cn("flex min-w-0 items-center gap-1.5", i < crumbs.length - 1 && "hidden sm:flex")}>
                  {i > 0 && <ChevronRight className="hidden size-3.5 shrink-0 text-muted-brand sm:block" aria-hidden />}
                  {c.href ? <Link href={c.href} className="text-muted-foreground hover:text-foreground">{c.label}</Link> : <span aria-current="page" className="truncate font-medium">{c.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
          <form action="/admin/search" role="search" className="relative hidden w-64 md:block">
            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-brand" aria-hidden />
            <Input name="q" type="search" required placeholder="Search all content" aria-label="Search all content" className="h-9 pl-9" />
          </form>
          <Button variant="ghost" size="icon" asChild className="md:hidden"><Link href="/admin/search" aria-label="Search"><Search /></Link></Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" aria-label={unread.count ? `Notifications, ${unread.count} unread` : "Notifications"}>
                <Bell />{unread.count > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full border-2 border-card bg-royal" aria-hidden />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="font-semibold">{unread.count ? `${unread.count} unread ${unread.count === 1 ? "message" : "messages"}` : "No unread messages"}</DropdownMenuLabel>
              {unread.latest.map((m) => (
                <DropdownMenuItem key={m.id} asChild>
                  <Link href={`/admin/messages/${m.id}`} className="!grid gap-0.5"><span className="truncate font-medium">{m.subject}</span><span className="truncate text-xs text-muted-foreground">{m.name}, {m.when}</span></Link>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link href="/admin/messages">Open contact messages</Link></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-md p-1 hover:bg-muted">
              <span className="grid size-8 place-items-center rounded-full bg-navy text-xs font-semibold text-white" aria-hidden>{initials(admin.name)}</span>
              <span className="hidden max-w-36 truncate pr-1 text-sm font-medium xl:block">{admin.name}</span><span className="sr-only">Your account</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel><span className="block truncate font-semibold">{admin.name}</span><span className="block truncate text-xs text-muted-foreground">{admin.email}</span><span className="mt-1 block text-xs text-muted-foreground">{ROLE_LABELS[admin.role]}</span></DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link href="/admin/profile"><UserRound />Your account</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link href="/" target="_blank"><ExternalLink />View website</Link></DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void logout()}><LogOut />Logout</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main id="content" className="mx-auto max-w-[84rem] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
