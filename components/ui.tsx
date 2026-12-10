"use client";

import { clsx, type ClassValue } from "clsx";
import { AlertTriangle, CheckCircle2, Loader2, OctagonAlert, X } from "lucide-react";
import Link from "next/link";
import { forwardRef, useEffect, useId, useRef, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { extendTailwindMerge } from "tailwind-merge";
import type { Verdict } from "@/lib/schemas";

// Teach tailwind-merge that text-12…text-64 are font sizes (not colours),
// otherwise it drops colour classes like text-bg when both are present.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { "font-size": [{ text: ["12", "14", "16", "20", "24", "32", "48", "64"] }] } },
});

export function cn(...c: ClassValue[]) {
  return twMerge(clsx(c));
}

/* ---------------- Button ---------------- */
type Variant = "primary" | "secondary" | "ghost" | "destructive";
type Size = "sm" | "md" | "lg" | "icon";

const variantCls: Record<Variant, string> = {
  primary: "bg-ink text-bg hover:bg-ink-2 active:bg-ink border border-transparent shadow-1",
  secondary: "bg-surface text-ink border border-hairline-strong hover:bg-surface-2 active:bg-hairline shadow-1",
  ghost: "bg-transparent text-ink-2 border border-transparent hover:bg-surface-2 hover:text-ink active:bg-hairline",
  destructive: "bg-danger text-white dark:text-[#1a0806] border border-transparent hover:opacity-90 active:opacity-100",
};
const sizeCls: Record<Size, string> = {
  sm: "h-9 min-w-9 px-3 text-14 gap-1.5",
  md: "h-11 px-4 text-14 gap-2",
  lg: "h-12 px-5 text-16 gap-2",
  icon: "h-11 w-11 p-0",
};

export type ButtonProps = ComponentProps<"button"> & { variant?: Variant; size?: Size; loading?: boolean };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, disabled, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex select-none items-center justify-center rounded-control font-medium whitespace-nowrap",
        "transition-[background-color,color,opacity,box-shadow] duration-150 ease-out-soft",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variantCls[variant],
        sizeCls[size],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 aria-hidden className="size-4 animate-[spin_0.9s_linear_infinite]" strokeWidth={1.5} />}
      {children}
    </button>
  );
});

export function ButtonLink({ href, variant = "secondary", size = "md", className, children, ...rest }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center rounded-control font-medium whitespace-nowrap transition-colors duration-150 ease-out-soft",
        variantCls[variant],
        sizeCls[size],
        className,
      )}
      {...rest}
    >
      {children}
    </Link>
  );
}

/* ---------------- Form fields ---------------- */
const fieldCls =
  "w-full rounded-control border border-hairline-strong bg-surface px-3 text-16 sm:text-14 text-ink placeholder:text-muted " +
  "transition-[border-color,box-shadow] duration-150 ease-out-soft hover:border-muted/60 " +
  "focus-visible:outline-none focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-accent/20 " +
  "aria-[invalid=true]:border-danger disabled:opacity-50";

export const Input = forwardRef<HTMLInputElement, ComponentProps<"input">>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(fieldCls, "h-11", className)} {...rest} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, ComponentProps<"textarea">>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(fieldCls, "min-h-32 resize-y py-2.5 leading-relaxed", className)} {...rest} />;
});

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-14 font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="flex items-center gap-1.5 text-12 text-danger">
          <AlertTriangle className="size-3.5" strokeWidth={1.5} aria-hidden /> {error}
        </p>
      ) : hint ? (
        <p className="text-12 text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/* ---------------- Card ---------------- */
export function Card({ className, ...rest }: ComponentProps<"div">) {
  return <div className={cn("rounded-card border border-hairline bg-surface shadow-1", className)} {...rest} />;
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn("text-12 font-medium uppercase tracking-[0.08em] text-muted", className)}>{children}</h2>;
}

/* ---------------- Verdict chip ---------------- */
export const VERDICT_META: Record<Verdict, { label: string; Icon: typeof CheckCircle2; text: string; soft: string; line: string }> = {
  safe: { label: "Looks safe", Icon: CheckCircle2, text: "text-safe", soft: "bg-safe-soft", line: "border-safe-line" },
  suspicious: { label: "Suspicious", Icon: AlertTriangle, text: "text-warn", soft: "bg-warn-soft", line: "border-warn-line" },
  scam: { label: "Likely scam", Icon: OctagonAlert, text: "text-danger", soft: "bg-danger-soft", line: "border-danger-line" },
};

export function VerdictChip({ verdict, size = "sm", className }: { verdict: Verdict; size?: "sm" | "md"; className?: string }) {
  const m = VERDICT_META[verdict];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        m.text, m.soft, m.line,
        size === "sm" ? "h-6 px-2 text-12" : "h-8 px-3 text-14",
        className,
      )}
    >
      <m.Icon aria-hidden className={size === "sm" ? "size-3.5" : "size-4"} strokeWidth={1.75} />
      {m.label}
    </span>
  );
}

/* ---------------- Switch / Checkbox ---------------- */
export function Switch({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center justify-between gap-6">
      <div>
        <label htmlFor={id} className="text-14 font-medium text-ink">{label}</label>
        {description && <p className="text-12 text-muted mt-0.5">{description}</p>}
      </div>
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border transition-colors duration-200 ease-out-soft disabled:opacity-50",
          "before:absolute before:-inset-2.5 before:content-['']",
          checked ? "bg-accent border-accent" : "bg-surface-2 border-hairline-strong",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "inline-block size-[18px] rounded-full bg-surface shadow-1 transition-transform duration-200 ease-out-soft",
            checked ? "translate-x-[18px] dark:bg-accent-ink" : "translate-x-[2px]",
          )}
        />
      </button>
    </div>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 text-14 text-ink">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-[18px] rounded-[4px] border-hairline-strong accent-[var(--accent)]"
      />
      {label}
    </label>
  );
}

/* ---------------- Skeleton ---------------- */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("shimmer rounded-control", className)} />;
}

/* ---------------- Tooltip (hover + focus, never the only way to get info) ---------------- */
export function Tooltip({ content, children }: { content: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-ink px-2 py-1 text-12 text-bg opacity-0 shadow-2 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {content}
      </span>
    </span>
  );
}

/* ---------------- Modal: dialog on desktop, bottom sheet on mobile ---------------- */
export function Modal({ open, onClose, title, description, children, footer }: { open: boolean; onClose: () => void; title: string; description?: string; children?: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="modal-title"
      className={cn(
        "m-0 w-full max-w-none border-hairline bg-surface p-0 text-ink shadow-2",
        "fixed inset-x-0 bottom-0 top-auto rounded-t-[16px] border-t pb-safe",
        "sm:inset-0 sm:m-auto sm:max-w-md sm:rounded-card sm:border",
        "open:fade-in",
      )}
    >
      <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-hairline-strong sm:hidden" aria-hidden />
      <div className="flex items-start justify-between gap-4 px-5 pt-4 sm:pt-5">
        <div>
          <h2 id="modal-title" className="text-20 font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-1 text-14 text-muted">{description}</p>}
        </div>
        <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose} className="-mr-2 -mt-1">
          <X className="size-5" strokeWidth={1.5} />
        </Button>
      </div>
      {children && <div className="px-5 pt-4">{children}</div>}
      {footer && <div className="flex flex-col-reverse gap-2 px-5 py-5 sm:flex-row sm:justify-end">{footer}</div>}
    </dialog>
  );
}

/* ---------------- Empty state ---------------- */
export function EmptyState({ icon: Icon, title, body, action }: { icon: typeof X; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-hairline-strong px-6 py-10 sm:items-center sm:text-center">
      <span className="grid size-10 place-items-center rounded-full border border-hairline bg-surface text-muted">
        <Icon className="size-5" strokeWidth={1.5} aria-hidden />
      </span>
      <div>
        <p className="text-16 font-medium text-ink">{title}</p>
        <p className="mt-1 max-w-sm text-14 text-muted">{body}</p>
      </div>
      {action}
    </div>
  );
}

/* ---------------- Misc ---------------- */
const noopSubscribe = () => () => {};
/** true on the client after hydration, false during SSR */
export function useMounted() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
