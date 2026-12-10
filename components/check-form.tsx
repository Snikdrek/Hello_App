"use client";

import { AlertTriangle, ArrowRight, Check, ImageUp, Link2, Mail, MessageSquareText, Phone, RotateCcw, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import type { CheckResult, InputType } from "@/lib/schemas";
import { useAuth } from "./auth";
import { Button, cn, Input, Textarea } from "./ui";

const TABS: { id: InputType; label: string; Icon: typeof Link2; placeholder: string; hint: string }[] = [
  { id: "link", label: "Link", Icon: Link2, placeholder: "https://example.com/offer", hint: "Paste the full web address. Don't open it first." },
  { id: "message", label: "Message", Icon: MessageSquareText, placeholder: "Paste an SMS, WhatsApp or Messenger message…", hint: "English or Bangla. Include any links or numbers in it." },
  { id: "email", label: "Email", Icon: Mail, placeholder: "From: Support <support@example.com>\nSubject: …\n\nPaste the email here", hint: "Including the From line helps us check the sender." },
  { id: "phone", label: "Phone", Icon: Phone, placeholder: "+880 1712 345678", hint: "The number that called or texted you." },
  { id: "screenshot", label: "Screenshot", Icon: ImageUp, placeholder: "", hint: "PNG or JPG. We shrink it before upload." },
];

const STEP_LABELS: Record<string, string> = {
  evidence: "Checking links, domains and numbers",
  analyse: "Reading the content for scam patterns",
  audit: "Getting an independent second opinion",
  guide: "Writing guidance in English and Bangla",
};
type StepState = "pending" | "active" | "done" | "skipped";

/** Downscale to ≤1600px JPEG so uploads stay well under the 4.5 MB serverless limit. */
async function compressImage(file: File): Promise<{ mimeType: "image/jpeg"; data: string; preview: string }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.82);
  return { mimeType: "image/jpeg", data: url.split(",")[1], preview: url };
}

export function CheckForm({ initialType = "link", initialText = "", autoFocus }: { initialType?: InputType; initialText?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const { refresh, user } = useAuth();
  const [type, setType] = useState<InputType>(initialType);
  const [text, setText] = useState(initialText);
  const [image, setImage] = useState<{ mimeType: "image/jpeg"; data: string; preview: string; name: string } | null>(null);
  const [phase, setPhase] = useState<"input" | "running" | "error">("input");
  const [steps, setSteps] = useState<Record<string, StepState>>({});
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement & HTMLInputElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setType(initialType);
    setText(initialText);
  }, [initialType, initialText]);

  const tab = TABS.find((t) => t.id === type)!;

  async function pickFile(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setFieldError("That file isn't an image. Use a PNG or JPG screenshot.");
      return;
    }
    if (f.size > 20_000_000) {
      setFieldError("That image is over 20 MB. Take a smaller screenshot.");
      return;
    }
    try {
      const c = await compressImage(f);
      setImage({ ...c, name: f.name });
      setFieldError(null);
    } catch {
      setFieldError("We couldn't read that image.");
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void pickFile(e.dataTransfer.files?.[0]);
  }

  async function submit() {
    if (type === "screenshot" ? !image : !text.trim()) {
      setFieldError(type === "screenshot" ? "Add a screenshot first." : "Paste something to check first.");
      (type === "screenshot" ? fileRef.current : textRef.current)?.focus();
      return;
    }
    setFieldError(null);
    setError(null);
    setPhase("running");
    setSteps({ evidence: "pending", analyse: "pending", audit: "pending", guide: "pending" });

    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type, content: type === "screenshot" ? text : text, image: image ? { mimeType: image.mimeType, data: image.data } : undefined }),
      });
      if (!res.ok || !res.body) {
        const d = await res.json().catch(() => null);
        throw new Error(d?.error?.message ?? `The check failed (${res.status}).`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let result: CheckResult | null = null;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.type === "step") setSteps((s) => ({ ...s, [ev.id]: ev.status }));
          else if (ev.type === "result") result = ev.data;
          else if (ev.type === "error") throw new Error(ev.error.message);
        }
      }
      if (!result) throw new Error("The check ended without a result. Please try again.");
      sessionStorage.setItem(`revscam:${result.id}`, JSON.stringify(result));
      if (localStorage.getItem("revscam:notify") === "1" && document.hidden && "Notification" in window && Notification.permission === "granted") {
        new Notification("Revscam check finished", { body: result.summary });
      }
      if (user) void refresh();
      router.push(`/result/${result.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPhase("error");
      toast.error("The check didn't finish");
    }
  }

  if (phase === "running" || phase === "error") {
    return (
      <div className="flex flex-col gap-5" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <p className="text-14 font-medium text-ink">{phase === "error" ? "The check stopped" : "Checking…"}</p>
          <span className="inline-flex items-center gap-1.5 text-12 text-muted">
            <tab.Icon className="size-3.5" strokeWidth={1.5} aria-hidden />
            {tab.label}
          </span>
        </div>
        <ol className="flex flex-col">
          {Object.entries(STEP_LABELS).map(([id, label], i, arr) => {
            const st = steps[id] ?? "pending";
            return (
              <li key={id} className="relative flex gap-3 pb-4 last:pb-0">
                {i < arr.length - 1 && <span aria-hidden className={cn("absolute left-[11px] top-6 h-[calc(100%-20px)] w-px", st === "done" ? "bg-accent/40" : "bg-hairline")} />}
                <span
                  aria-hidden
                  className={cn(
                    "relative z-10 grid size-6 shrink-0 place-items-center rounded-full border transition-colors duration-200",
                    st === "done" && "border-accent bg-accent text-accent-ink",
                    st === "active" && "border-accent bg-surface",
                    st === "pending" && "border-hairline-strong bg-surface",
                    st === "skipped" && "border-hairline-strong bg-surface-2 text-muted",
                  )}
                >
                  {st === "done" && <Check className="size-3.5" strokeWidth={2} />}
                  {st === "active" && <span className="size-2 animate-pulse rounded-full bg-accent" />}
                  {st === "skipped" && <X className="size-3" strokeWidth={2} />}
                </span>
                <div className="pt-0.5">
                  <p className={cn("text-14", st === "pending" ? "text-muted" : "text-ink", st === "active" && "font-medium")}>
                    {label}
                    {st === "active" && "…"}
                  </p>
                  <span className="sr-only">{st === "done" ? "done" : st === "active" ? "in progress" : st === "skipped" ? "skipped" : "waiting"}</span>
                  {st === "skipped" && <p className="text-12 text-muted">Not available this time; the result still includes the main analysis.</p>}
                </div>
              </li>
            );
          })}
        </ol>
        {phase === "error" && (
          <div role="alert" className="flex flex-col gap-3 rounded-control border border-danger-line bg-danger-soft p-4">
            <p className="flex items-start gap-2 text-14 text-danger">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} aria-hidden />
              <span>{error}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={submit}>
                <RotateCcw className="size-4" strokeWidth={1.5} aria-hidden /> Try again
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setPhase("input")}>Edit input</Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div role="tablist" aria-label="What do you want to check?" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
        {TABS.map((t) => {
          const on = t.id === type;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="check-panel"
              id={`tab-${t.id}`}
              onClick={() => {
                setType(t.id);
                setFieldError(null);
              }}
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-2 rounded-control px-3 text-14 transition-colors duration-150",
                on ? "bg-surface-2 text-ink font-medium ring-1 ring-hairline-strong" : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              <t.Icon className={cn("size-4", on && "text-accent")} strokeWidth={1.5} aria-hidden />
              {t.label}
            </button>
          );
        })}
      </div>

      <div id="check-panel" role="tabpanel" aria-labelledby={`tab-${type}`} className="flex flex-col gap-2">
        <label htmlFor="check-input" className="sr-only">{tab.label} to check</label>
        {type === "screenshot" ? (
          <>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cn(
                "relative flex min-h-40 flex-col items-center justify-center gap-2 rounded-card border border-dashed px-4 py-6 text-center transition-colors duration-150",
                dragging ? "border-accent bg-accent-soft" : "border-hairline-strong bg-surface-2/50",
                fieldError && "border-danger",
              )}
            >
              {image ? (
                <div className="flex w-full items-center gap-3 text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.preview} alt="Selected screenshot preview" className="h-24 w-auto rounded-control border border-hairline object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-14 font-medium text-ink">{image.name}</p>
                    <p className="text-12 text-muted">Ready to check · {Math.round((image.data.length * 0.75) / 1024)} KB</p>
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove screenshot" onClick={() => setImage(null)}>
                    <X className="size-4" strokeWidth={1.5} />
                  </Button>
                </div>
              ) : (
                <>
                  <ImageUp className="size-6 text-muted" strokeWidth={1.5} aria-hidden />
                  <p className="text-14 text-ink">
                    Drop a screenshot here, or{" "}
                    <button type="button" onClick={() => fileRef.current?.click()} className="font-medium text-accent underline underline-offset-4">
                      choose a file
                    </button>
                  </p>
                  <p className="text-12 text-muted">PNG, JPG or WebP</p>
                </>
              )}
              <input
                ref={fileRef}
                id="check-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => void pickFile(e.target.files?.[0])}
              />
            </div>
          </>
        ) : type === "link" || type === "phone" ? (
          <Input
            ref={textRef}
            id="check-input"
            autoFocus={autoFocus}
            inputMode={type === "phone" ? "tel" : "url"}
            autoComplete="off"
            spellCheck={false}
            placeholder={tab.placeholder}
            value={text}
            aria-invalid={Boolean(fieldError)}
            onChange={(e) => setText(e.target.value)}
            className="h-12 font-mono text-14"
          />
        ) : (
          <Textarea
            ref={textRef}
            id="check-input"
            autoFocus={autoFocus}
            placeholder={tab.placeholder}
            value={text}
            aria-invalid={Boolean(fieldError)}
            onChange={(e) => setText(e.target.value)}
            maxLength={10000}
          />
        )}
        {fieldError ? (
          <p role="alert" className="flex items-center gap-1.5 text-12 text-danger">
            <AlertTriangle className="size-3.5" strokeWidth={1.5} aria-hidden /> {fieldError}
          </p>
        ) : (
          <p className="text-12 text-muted">{tab.hint}</p>
        )}
      </div>

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-12 text-muted">Sent to Google Gemini for analysis. Never shared with the sender.</p>
        <Button type="submit" size="lg">
          Check it <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
        </Button>
      </div>
    </form>
  );
}
