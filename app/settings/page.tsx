"use client";

import { Download, LogIn, LogOut, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth";
import { ThemeSegmented } from "@/components/theme";
import { Button, ButtonLink, Card, EmptyState, Field, Input, Modal, Skeleton, Switch } from "@/components/ui";

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-hairline py-8 first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-10">
      <div>
        <h2 className="text-16 font-semibold tracking-[-0.01em] text-ink">{title}</h2>
        <p className="mt-1 text-14 text-muted">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { user, checks, loading, refresh, signOut } = useAuth();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [notify, setNotify] = useState(false);
  const [bangla, setBangla] = useState(false);
  const [confirm, setConfirm] = useState<null | "history" | "account">(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotify(localStorage.getItem("revscam:notify") === "1");
    setBangla(localStorage.getItem("revscam:lang") === "bn");
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) setName(user.name);
  }, [user]);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const r = await fetch("/api/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
    setSaving(false);
    if (r.ok) {
      await refresh();
      toast.success("Profile updated");
    } else toast.error("Couldn't update your name");
  }

  async function toggleNotify(v: boolean) {
    if (v && "Notification" in window) {
      const p = await Notification.requestPermission();
      if (p !== "granted") {
        toast.error("Notifications are blocked in your browser settings");
        return;
      }
    }
    setNotify(v);
    localStorage.setItem("revscam:notify", v ? "1" : "0");
  }

  function toggleBangla(v: boolean) {
    setBangla(v);
    localStorage.setItem("revscam:lang", v ? "bn" : "en");
  }

  async function exportData() {
    const r = await fetch("/api/me");
    const blob = new Blob([JSON.stringify(await r.json(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "revscam-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function doDelete() {
    if (!confirm) return;
    setDeleting(true);
    const r = await fetch(`/api/me?what=${confirm}`, { method: "DELETE" });
    setDeleting(false);
    const what = confirm;
    setConfirm(null);
    if (!r.ok) {
      toast.error("Couldn't delete. Please try again.");
      return;
    }
    await refresh();
    toast.success(what === "account" ? "Your account was deleted" : "Your history was deleted");
    if (what === "account") router.push("/");
  }

  return (
    <div className="mx-auto w-full max-w-[960px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <h1 className="font-display text-32 tracking-[-0.01em] sm:text-48">Settings</h1>

      <Card className="mt-8 p-5 sm:p-8">
        <Section title="Profile" description="How you appear in Revscam.">
          {loading ? (
            <Skeleton className="h-28" />
          ) : user ? (
            <form onSubmit={saveName} className="flex flex-col gap-4">
              <Field label="Name" htmlFor="name">
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
              <Field label="Email" htmlFor="email" hint="Email can't be changed in this version.">
                <Input id="email" value={user.email} disabled />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={saving} disabled={!name.trim() || name === user.name}>Save changes</Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={async () => {
                    await signOut();
                    toast.success("Signed out");
                    router.push("/");
                  }}
                >
                  <LogOut className="size-4" strokeWidth={1.5} aria-hidden /> Sign out
                </Button>
              </div>
            </form>
          ) : (
            <EmptyState
              icon={LogIn}
              title="You're not signed in"
              body="You can check things without an account. Sign in to save results to your dashboard."
              action={<ButtonLink href="/login?next=/settings" variant="primary">Sign in</ButtonLink>}
            />
          )}
        </Section>

        <Section title="Appearance" description="Light, dark, or follow your device.">
          <ThemeSegmented />
        </Section>

        <Section title="Notifications" description="Stored on this device only.">
          <div className="flex flex-col divide-y divide-hairline">
            <Switch
              checked={notify}
              onChange={toggleNotify}
              label="Notify me when a check finishes"
              description="Shows a browser notification if you switch tabs while a check runs."
            />
            <Switch checked={bangla} onChange={toggleBangla} label="Show guidance in Bangla first" description="Opens results with the বাংলা explanation selected." />
          </div>
        </Section>

        <Section title="Data & privacy" description="What Revscam keeps about you, and how to remove it.">
          <div className="flex flex-col gap-4 text-14 text-ink-2">
            <p>
              Content you check is sent to Google Gemini for analysis. Results are stored in our database so you can reopen them.
              {user ? ` You have ${checks.length} saved check${checks.length === 1 ? "" : "s"}.` : ""}
            </p>
            {user && (
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={exportData}>
                  <Download className="size-4" strokeWidth={1.5} aria-hidden /> Export my data
                </Button>
                <Button variant="secondary" onClick={() => setConfirm("history")} disabled={!checks.length}>
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden /> Delete history
                </Button>
                <Button variant="destructive" onClick={() => setConfirm("account")}>
                  Delete account
                </Button>
              </div>
            )}
          </div>
        </Section>
      </Card>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === "account" ? "Delete your account?" : "Delete all saved checks?"}
        description={
          confirm === "account"
            ? "Your account and every saved check will be permanently deleted. This can't be undone."
            : `All ${checks.length} saved checks will be permanently deleted. This can't be undone.`
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant="destructive" loading={deleting} onClick={doDelete}>
              {confirm === "account" ? "Delete account" : "Delete history"}
            </Button>
          </>
        }
      />
    </div>
  );
}
