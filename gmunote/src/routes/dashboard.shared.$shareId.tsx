import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Lock } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useAuth } from "@/lib/auth";
import { sharingApi, type IncomingShare } from "@/lib/db";

export const Route = createFileRoute("/dashboard/shared/$shareId")({
  component: SharedNoteViewer,
});

function SharedNoteViewer() {
  const { shareId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [share, setShare] = useState<IncomingShare | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const all = await sharingApi.listIncoming(user.id);
        const match = all.find((s) => s.id === shareId);
        if (!match) {
          setErr("This shared note isn't available.");
          return;
        }
        setShare(match);
        if (!match.read) sharingApi.markRead(match.id).catch(() => {});
      } catch (e) {
        setErr((e as Error).message);
      }
    })();
  }, [user, shareId]);

  return (
    <DashboardLayout>
      <button onClick={() => navigate({ to: "/dashboard/notifications" })} className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to notifications
      </button>

      {err && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <p className="text-sm text-destructive">{err}</p>
          <Link to="/dashboard/notifications" className="mt-3 inline-block text-sm font-semibold text-gold hover:underline">Go to inbox</Link>
        </div>
      )}

      {!share && !err && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Loading…</div>
      )}

      {share && (
        <article className="overflow-hidden rounded-2xl border border-border bg-card">
          <header className="border-b border-border bg-soft/50 p-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Lock className="h-3.5 w-3.5" /> Read-only • Shared by {share.sender_name || share.sender_email || "another student"}
            </div>
            <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-bold text-foreground">
              <BookOpen className="h-6 w-6 text-gold" /> {share.note?.title || "Untitled"}
            </h1>
            <div className="mt-1 text-xs text-muted-foreground">
              Subject: {share.note?.subject ?? "—"} • Received {new Date(share.created_at).toLocaleString()}
            </div>
            {share.message && (
              <p className="mt-4 rounded-lg border border-border bg-card p-3 text-sm italic text-muted-foreground">
                "{share.message}"
              </p>
            )}
          </header>
          <div
            className="prose-note p-6 text-foreground"
            dangerouslySetInnerHTML={{ __html: share.note?.html || "<em>Empty note</em>" }}
          />
        </article>
      )}
    </DashboardLayout>
  );
}
