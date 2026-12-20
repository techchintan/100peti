"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";

import {cn} from "@/lib/utils";

import {navItems, peopleItem} from "./nav-items";
import {ShellActions} from "./shell-actions";

/** A small trunk, the "peti" in the name. */
export function PetiMark({className}: {className?: string}) {
  return (
    <svg viewBox="0 0 32 26" aria-hidden className={cn("w-8", className)}>
      <rect width="32" height="26" rx="4" fill="var(--enamel)" />
      <path d="M0 9.5h32" stroke="#e2b458" strokeWidth="1.75" />
      <rect x="13" y="6.5" width="6" height="7.5" rx="1.25" fill="#e2b458" />
    </svg>
  );
}

export function AppShell({
  brandName,
  initialPrivate,
  children,
}: {
  brandName: string;
  initialPrivate: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="bg-primary text-primary-foreground sr-only z-50 rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="bg-card sticky top-0 hidden h-dvh flex-col border-r px-4 py-6 lg:flex">
        <Brand name={brandName} />
        <nav aria-label="Main" className="mt-8 space-y-1">
          {[...navItems, peopleItem].map(({href, label, icon: Icon}) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2.5 font-medium transition-colors",
                  active
                    ? "bg-enamel text-white"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon className={cn("size-5", active && "text-[#e2b458]")} strokeWidth={1.75} />
                {label}
              </Link>
            );
          })}
        </nav>
        <ShellActions initialPrivate={initialPrivate} layout="sidebar" />
      </aside>

      <header className="bg-card sticky top-0 z-30 flex items-center justify-between border-b px-4 py-2.5 lg:hidden">
        <Brand name={brandName} />
        <ShellActions initialPrivate={initialPrivate} layout="bar" />
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-8 lg:px-10 lg:pt-10 lg:pb-16"
      >
        {children}
      </main>

      <nav
        aria-label="Main"
        className="bg-card fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {navItems.map(({href, label, icon: Icon}) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center gap-0.5 pt-2.5 pb-2 text-[0.6875rem] font-medium whitespace-nowrap",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {active ? <span className="bg-brass absolute inset-x-5 top-0 h-0.5" /> : null}
              <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function Brand({name}: {name: string}) {
  return (
    <Link href="/" className="flex items-center gap-3 rounded-md lg:px-2">
      <PetiMark />
      <span className="leading-tight">
        <span className="figure-wide block text-lg font-semibold">100 Peti</span>
        <span className="text-muted-foreground hidden text-sm lg:block">{name}</span>
      </span>
    </Link>
  );
}
