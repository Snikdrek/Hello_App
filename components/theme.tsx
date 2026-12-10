"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { ThemeProvider as NextThemes, useTheme } from "next-themes";
import type { ReactNode } from "react";
import { Button, cn, useMounted } from "./ui";

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemes>
  );
}

export function ThemeToggle({ iconOnly }: { iconOnly?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = mounted && resolvedTheme === "dark";
  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  if (iconOnly) {
    return (
      <Button variant="ghost" size="icon" aria-label={label} onClick={() => setTheme(dark ? "light" : "dark")}>
        {dark ? <Sun className="size-[18px]" strokeWidth={1.5} /> : <Moon className="size-[18px]" strokeWidth={1.5} />}
      </Button>
    );
  }
  return (
    <button
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={label}
      className="flex h-10 items-center gap-3 rounded-control px-3 text-14 text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
    >
      {dark ? <Sun className="size-[18px] text-muted" strokeWidth={1.5} aria-hidden /> : <Moon className="size-[18px] text-muted" strokeWidth={1.5} aria-hidden />}
      {dark ? "Light theme" : "Dark theme"}
    </button>
  );
}

/** Segmented Light / Dark / System control for Settings */
export function ThemeSegmented() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const opts = [
    { v: "light", label: "Light", Icon: Sun },
    { v: "dark", label: "Dark", Icon: Moon },
    { v: "system", label: "System", Icon: Monitor },
  ];
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-control border border-hairline bg-surface-2 p-1">
      {opts.map(({ v, label, Icon }) => {
        const on = mounted && theme === v;
        return (
          <button
            key={v}
            role="radio"
            aria-checked={on}
            onClick={() => setTheme(v)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-[6px] px-3 text-14 transition-colors duration-150",
              on ? "bg-surface text-ink shadow-1 ring-1 ring-hairline" : "text-muted hover:text-ink",
            )}
          >
            <Icon className="size-4" strokeWidth={1.5} aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
