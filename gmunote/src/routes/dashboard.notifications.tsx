import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, Mail, MailOpen, Trash2, BookOpen } from "lucide-react";
import { DashboardLayout, PageHeader } from "@/components/DashboardLayout";
import { useAuth } from "@/lib/auth";
import { sharingApi, type IncomingShare } from "@/lib/db";

export const Route = createFileRoute("/dashboard/notifications")({
  component: NotificationsPage,
});

function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<IncomingShare[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    try {
      setItems(await sharingApi.listIncoming(user.id));
    } catch (e) {
      setErr((e as Error).message);
      setItems([]);
    }
  };

  useEffect(() => { load(); }, [user]);

  const open = async (s: IncomingShare) => {
    if (!s.read) {
      try { await sharingApi.markRead(s.id); } catch { /* ignore */ }
    }
    navigate({ to: "/dashboard/shared/$shareId", params: { shareId: s.id } });
  };

  const dismiss = async (id: string) => {
    setItems((p) => p?.filter((x) => x.id !== id) ?? null);
    try { await sharingApi.dismiss(id); } catch { load(); }
  };

  return (
    <DashboardLayout>
      <PageHeader
        tag="Inbox"
        title="Your"
        accent="Notifications"
        subtitle="Notes other students have shared with you."
      />

      {err && <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}

      {items === null && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading…
        </div>
      )}

      {items && items.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-border bg-card p-12 text-center">
          <Bell className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-muted-foreground">No notifications yet. When someone shares a note with you, it'll show up here.</p>
        </div>
      )}

      <div className="space-y-3">
        {items?.map((s) => (
          <div
            key={s.id}
            className={`group flex items-start gap-4 rounded-2xl border bg-card p-4 transition hover:border-gold/50 hover:shadow-sm ${
              s.read ? "border-border" : "border-gold/40 bg-gold/5"
            }`}
          >
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${s.read ? "bg-muted" : "bg-gold/15"}`}>
              {s.read ? <MailOpen className="h-5 w-5 text-muted-foreground" /> : <Mail className="h-5 w-5 text-gold" />}
            </div>
            <button onClick={() => open(s)} className="min-w-0 flex-1 text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {s.sender_name || s.sender_email || "Someone"} shared
                </span>
                {!s.read && <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase text-gold-foreground">New</span>}
              </div>
              <h3 className="mt-1 flex items-center gap-2 truncate font-bold">
                <BookOpen className="h-4 w-4 shrink-0 text-gold" /> {s.note?.title || "Untitled"}
              </h3>
              {s.message && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">"{s.message}"</p>}
              <div className="mt-2 text-xs text-muted-foreground">
                {new Date(s.created_at).toLocaleString()} • {s.note?.subject ?? "Note"}
              </div>
            </button>
            <button
              onClick={() => dismiss(s.id)}
              className="rounded-lg p-2 text-muted-foreground opacity-0 transition hover:bg-soft hover:text-destructive group-hover:opacity-100"
              aria-label="Dismiss"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
