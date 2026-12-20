"use client";

import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useTheme} from "next-themes";
import {Ellipsis, Eye, EyeOff, LogOut, Moon, PencilRuler, Sun} from "lucide-react";
import {toast} from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {PRIVATE_COOKIE} from "@/lib/preferences";

import {peopleItem} from "./nav-items";

const rowClass =
  "text-muted-foreground hover:bg-secondary hover:text-foreground flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors";
const iconClass =
  "text-muted-foreground hover:bg-secondary hover:text-foreground grid size-11 cursor-pointer place-items-center rounded-md";

export function ShellActions({
  initialPrivate,
  layout,
}: {
  initialPrivate: boolean;
  layout: "sidebar" | "bar";
}) {
  const router = useRouter();
  const {resolvedTheme, setTheme} = useTheme();
  const [hidden, setHidden] = useState(initialPrivate);

  function toggleAmounts() {
    const next = !hidden;
    setHidden(next);
    document.documentElement.dataset.private = next ? "on" : "off";
    document.cookie = `${PRIVATE_COOKIE}=${next ? "on" : "off"}; path=/; max-age=31536000; samesite=lax`;
  }

  async function logout() {
    try {
      const response = await fetch("/api/logout", {method: "POST"});
      if (!response.ok) throw new Error(`Logout returned ${response.status}`);
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Couldn't log out. Check your connection and try again.");
    }
  }

  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");
  const amountsLabel = hidden ? "Show amounts" : "Hide amounts";
  const AmountsIcon = hidden ? Eye : EyeOff;

  // Both theme labels are rendered and CSS picks one, so the server and browser always agree.
  const themeLabel = (
    <>
      <Moon className="size-4.5 dark:hidden" strokeWidth={1.75} />
      <Sun className="hidden size-4.5 dark:block" strokeWidth={1.75} />
      <span className="dark:hidden">Dark theme</span>
      <span className="hidden dark:inline">Light theme</span>
    </>
  );

  if (layout === "bar") {
    return (
      <div className="-mr-2 flex">
        <button
          type="button"
          className={iconClass}
          onClick={toggleAmounts}
          aria-label={amountsLabel}
        >
          <AmountsIcon className="size-5" strokeWidth={1.75} />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger className={iconClass} aria-label="More">
            <Ellipsis className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuItem onSelect={toggleTheme} className="py-2.5">
              {themeLabel}
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="py-2.5">
              <Link href={peopleItem.href}>
                <peopleItem.icon className="size-4.5" strokeWidth={1.75} />
                {peopleItem.label}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="py-2.5">
              <Link href="/studio" prefetch={false}>
                <PencilRuler className="size-4.5" strokeWidth={1.75} />
                Open Studio
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={logout} className="py-2.5">
              <LogOut className="size-4.5" strokeWidth={1.75} />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <div className="mt-auto space-y-0.5 border-t pt-4">
      <button type="button" className={rowClass} onClick={toggleAmounts}>
        <AmountsIcon className="size-4.5" strokeWidth={1.75} />
        {amountsLabel}
      </button>
      <button type="button" className={rowClass} onClick={toggleTheme}>
        {themeLabel}
      </button>
      <Link href="/studio" prefetch={false} className={rowClass}>
        <PencilRuler className="size-4.5" strokeWidth={1.75} />
        Open Studio
      </Link>
      <button type="button" className={rowClass} onClick={logout}>
        <LogOut className="size-4.5" strokeWidth={1.75} />
        Log out
      </button>
    </div>
  );
}
