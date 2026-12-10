"use client";

import { BookOpen, History, LogIn, ScanSearch, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { useAuth } from "./auth";
import { ThemeToggle } from "./theme";
import { cn } from "./ui";

const NAV = [
  { href: "/", label: "Check", Icon: ScanSearch },
  { href: "/history", label: "Dashboard", Icon: History },
  { href: "/library", label: "Library", Icon: BookOpen },
  { href: "/settings", label: "Settings", Icon: Settings },
];

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2 rounded-control", className)} aria-label="Revscam home">
      <svg viewBox="0 0 24 24" className="size-6 text-accent" aria-hidden>
        <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 12.5l2.6 2.6L16.5 9" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-16 font-semibold tracking-[-0.02em] text-ink">Revscam</span>
    </Link>
  );
}

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" || path.startsWith("/check") || path.startsWith("/result") : path.startsWith(href);
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-12 font-semibold text-accent">
      {name.trim().slice(0, 1).toUpperCase() || "?"}
    </span>
  );
}

function AccountSlot({ compact }: { compact?: boolean }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-11 w-24" aria-hidden />;
  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex h-11 items-center gap-2 rounded-control px-3 text-14 font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <LogIn className="size-4" strokeWidth={1.5} aria-hidden />
        Sign in
      </Link>
    );
  }
  return (
    <Link href="/settings" className="flex min-h-11 items-center gap-2.5 rounded-control px-2 transition-colors hover:bg-surface-2" aria-label={`Account settings for ${user.name}`}>
      <Avatar name={user.name} />
      {!compact && (
        <span className="min-w-0 text-left">
          <span className="block truncate text-14 font-medium text-ink">{user.name}</span>
          <span className="block truncate text-12 text-muted">{user.email}</span>
        </span>
      )}
    </Link>
  );
}

function SideNav({ path }: { path: string }) {
  return (
  <nav aria-label="Main" className="mt-8 flex flex-col gap-0.5">
  {NAV.map(({ href, label, Icon }) => {
    const active = isActive(path, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-10 items-center gap-3 rounded-control px-3 text-14 transition-colors duration-150",
          active ? "bg-surface text-ink font-medium shadow-1 ring-1 ring-hairline" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
        )}
      >
        <Icon className={cn("size-[18px]", active ? "text-accent" : "text-muted")} strokeWidth={1.5} aria-hidden />
        {label}
      </Link>
    );
  })}
</nav>
  );
}
function ActiveSideNav() {
  return <SideNav path={usePathname()} />;
}

function BottomNav({ path }: { path: string }) {
  return (
      <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-bg/95 backdrop-blur-sm lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {NAV.map(({ href, label, Icon }) => {
            const active = isActive(path, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex h-16 flex-col items-center justify-center gap-1 text-12 transition-colors", active ? "text-ink font-medium" : "text-muted hover:text-ink")}
                >
                  <Icon className={cn("size-5", active && "text-accent")} strokeWidth={1.5} aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
  );
}
function ActiveBottomNav() {
  return <BottomNav path={usePathname()} />;
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2 focus:shadow-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-hairline bg-bg px-4 py-5 lg:flex">
        <Logo className="px-2" />
        <Suspense fallback={<SideNav path="" />}>
          <ActiveSideNav />
        </Suspense>
        <div className="mt-auto flex flex-col gap-2 border-t border-hairline pt-4">
          <ThemeToggle />
          <AccountSlot />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Mobile / tablet top bar */}
        <header className="pt-safe sticky top-0 z-30 border-b border-hairline bg-bg/90 backdrop-blur-sm lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Logo />
            <div className="flex items-center gap-1">
              <ThemeToggle iconOnly />
              <AccountSlot compact />
            </div>
          </div>
        </header>

        <main id="main" className="flex-1 pb-24 lg:pb-0">
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <Suspense fallback={<BottomNav path="" />}>
        <ActiveBottomNav />
      </Suspense>
    </div>
  );
}
