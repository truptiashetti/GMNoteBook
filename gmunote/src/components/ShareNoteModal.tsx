import { useState } from "react";
import { X, Send, Search, CheckCircle2 } from "lucide-react";
import { sharingApi } from "@/lib/db";
import { useAuth } from "@/lib/auth";

export function ShareNoteModal({
  noteId,
  noteTitle,
  onClose,
}: {
  noteId: string;
  noteTitle: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [recipient, setRecipient] = useState<{ id: string; full_name: string } | null>(null);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setRecipient(null);
    if (!email.trim()) return;
    setSearching(true);
    try {
      const u = await sharingApi.findUserByEmail(email);
      if (!u) setErr("No registered user found with that email.");
      else setRecipient(u);
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setSearching(false);
    }
  };

  const send = async () => {
    if (!user || !recipient) return;
    setSending(true);
    setErr(null);
    try {
      await sharingApi.share(user.id, noteId, recipient.id, message.trim());
      setDone(true);
      setTimeout(onClose, 1200);
    } catch (e2) {
      setErr((e2 as Error).message);
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg overflow-hidden rounded-2xl bg-card shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div>
            <h2 className="font-display text-lg font-bold">Share note</h2>
            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">"{noteTitle}"</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-muted-foreground hover:bg-soft">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <form onSubmit={search}>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Recipient email
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => { setEmail(e.target.value); setRecipient(null); }}
                placeholder="friend@example.com"
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-gold"
              />
              <button
                type="submit"
                disabled={searching}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-soft px-3 py-2 text-sm font-semibold transition hover:bg-card disabled:opacity-50"
              >
                <Search className="h-4 w-4" /> {searching ? "…" : "Find"}
              </button>
            </div>
          </form>

          {recipient && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Found: <strong>{recipient.full_name || "Registered user"}</strong></span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Message (optional)
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              placeholder="Hey, take a look at these notes…"
              className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-gold"
            />
          </div>

          {err && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
          {done && <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">Shared! ✓</p>}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-soft/50 px-5 py-3">
          <button onClick={onClose} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-soft">
            Cancel
          </button>
          <button
            onClick={send}
            disabled={!recipient || sending || done}
            className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-gold-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> {sending ? "Sending…" : "Send note"}
          </button>
        </div>
      </div>
    </div>
  );
}
