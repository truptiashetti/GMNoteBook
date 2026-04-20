import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useMemo, useRef } from "react";
import { toast } from "sonner";
import { BookOpen, Plus, Search, Trash2, Edit3, Upload, FilePlus2, X, Share2 } from "lucide-react";
import { DashboardLayout, PageHeader } from "@/components/DashboardLayout";
import { useNotesStore, SUBJECTS, type Note } from "@/lib/notesStore";
import { ShareNoteModal } from "@/components/ShareNoteModal";

export const Route = createFileRoute("/dashboard/notes/")({
  component: Notes,
});

function Notes() {
  const { notes, remove, add, uploadFile } = useNotesStore();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [subjectFilter, setSubjectFilter] = useState<string>("All");
  const [showOptions, setShowOptions] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [shareTarget, setShareTarget] = useState<Note | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDesc, setDraftDesc] = useState("");

  const filtered = notes.filter((n) => {
    // Hide empty drafts (no title and no content)
    const plain = n.html.replace(/<[^>]*>/g, "").trim();
    if (!n.title.trim() && !plain) return false;
    const text = (n.title + " " + n.subject + " " + n.html).toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (subjectFilter !== "All" && n.subject !== subjectFilter) return false;
    return true;
  });

  const groupedBySubject = useMemo(() => {
    const map: Record<string, Note[]> = {};
    filtered.forEach((n) => {
      (map[n.subject] ??= []).push(n);
    });
    return map;
  }, [filtered]);

  const openCreateModal = () => {
    setDraftTitle("");
    setDraftDesc("");
    setShowOptions(false);
    setShowCreateModal(true);
  };

  const saveNewNote = async () => {
    const title = draftTitle.trim();
    if (!title) return;
    
    // Optimistic UI feedback
    const toastId = toast.loading("Saving new note...");
    
    const desc = draftDesc.trim();
    const html = desc
      ? `<h1>${escapeHtml(title)}</h1><p><em>${escapeHtml(desc)}</em></p><p><br/></p>`
      : `<h1>${escapeHtml(title)}</h1><p><br/></p>`;
      
    try {
      const created = await add({
        id: "", title, subject: SUBJECTS[0], tags: [], html,
      });
      setShowCreateModal(false);
      if (created) {
        toast.success("Note created!", { id: toastId });
        navigate({ to: "/dashboard/notes/$noteId", params: { noteId: created.id } });
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to create note! Please try again.", { id: toastId });
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop()?.toLowerCase();
      let html = "";
      if (ext === "txt" || ext === "md") {
        const text = await file.text();
        html = text.split("\n").map((l) => `<p>${escapeHtml(l) || "<br/>"}</p>`).join("");
      } else if (ext === "html" || ext === "htm") {
        html = await file.text();
      } else {
        const isPdf = ext === "pdf";
        try {
          const url = await uploadFile(file);
          html = `
            <p><b>Uploaded file:</b> ${escapeHtml(file.name)}</p>
            ${isPdf ? `<iframe src="${url}" style="width:100%;height:600px;border:none;" title="${escapeHtml(file.name)}"></iframe>` : `<p><a href="${url}" target="_blank" class="text-gold font-bold">Open Notes</a></p>`}
            <p><em>Add your notes about this document below…</em></p>
          `;
        } catch (err: any) {
          console.error("Upload failed", err);
          alert(`Failed to upload ${file.name}. \n\nReason: ${err.message || "Please check your Supabase Storage policies (RLS). You need an 'Insert' policy on the 'notes' bucket."}`);
          continue;
        }
      }
      await add({
        id: "",
        title: file.name.replace(/\.[^.]+$/, ""),
        subject: SUBJECTS[0],
        tags: [],
        html,
      });
    }
    setShowOptions(false);
    e.target.value = "";
  };

  return (
    <DashboardLayout>
      <PageHeader
        tag="Smart Notebook"
        title="Your"
        accent="Notes"
        subtitle="Create new notes in a Google Docs-style editor or upload existing files."
        action={
          <div className="relative">
            <button onClick={() => setShowOptions((s) => !s)} className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition hover:brightness-110">
              <Plus className="h-4 w-4" /> Add Note
            </button>
            {showOptions && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowOptions(false)} />
                <div className="absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
                  <button onClick={openCreateModal} className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-soft">
                    <FilePlus2 className="mt-0.5 h-5 w-5 text-gold" />
                    <div>
                      <div className="font-semibold">Create New Note</div>
                      <div className="text-xs text-muted-foreground">Open the document editor</div>
                    </div>
                  </button>
                  <div className="border-t border-border" />
                  <button onClick={() => fileRef.current?.click()} className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-soft">
                    <Upload className="mt-0.5 h-5 w-5 text-gold" />
                    <div>
                      <div className="font-semibold">Upload Existing</div>
                      <div className="text-xs text-muted-foreground">.txt, .md, .html, .pdf, .docx</div>
                    </div>
                  </button>
                </div>
              </>
            )}
            <input ref={fileRef} type="file" multiple accept=".txt,.md,.html,.htm,.pdf,.docx,.doc" onChange={handleUpload} className="hidden" />
          </div>
        }
      />

      <div className="grid gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title or content..."
            className="w-full rounded-full border border-border bg-card py-3 pl-11 pr-4 text-sm outline-none focus:border-gold"
          />
        </div>
      </div>

      <div className="mt-8 space-y-8">
        {Object.entries(groupedBySubject).length === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card p-12 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-muted-foreground">No notes yet. Create a new note or upload an existing file to begin.</p>
          </div>
        )}
        {Object.entries(groupedBySubject).map(([subject, items]) => (
          <div key={subject}>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((n) => (
                <Link
                  key={n.id}
                  to="/dashboard/notes/$noteId"
                  params={{ noteId: n.id }}
                  className="group block rounded-2xl border border-border bg-card p-5 transition hover:border-gold/50 hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold/10">
                      <BookOpen className="h-5 w-5 text-gold" />
                    </div>
                    <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShareTarget(n); }}
                        className="rounded p-1 hover:bg-soft"
                        aria-label="Share note"
                      ><Share2 className="h-4 w-4 text-muted-foreground hover:text-gold" /></button>
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate({ to: "/dashboard/notes/$noteId", params: { noteId: n.id } }); }}
                        className="rounded p-1 hover:bg-soft"
                      ><Edit3 className="h-4 w-4 text-muted-foreground" /></button>
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); remove(n.id); }}
                        className="rounded p-1 hover:bg-soft"
                      ><Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" /></button>
                    </div>
                  </div>
                  <h3 className="mt-4 line-clamp-1 font-bold">{n.title || "Untitled"}</h3>
                  <div
                    className="prose-note mt-2 line-clamp-3 text-sm text-muted-foreground"
                    dangerouslySetInnerHTML={{ 
                      __html: (n.html || "<em>No content</em>")
                        .replaceAll("Open original document", "Open Document")
                        .replaceAll("Open Notes", n.html.toLowerCase().includes(".pdf") ? "Open PDF" : "Open Note")
                        // Strip links from preview to keep the card clickable as a whole
                        .replace(/<a\b[^>]*>(.*?)<\/a>/gi, "$1")
                        // Remove iframes from preview to avoid cluttering the card
                        .replace(/<iframe.*?<\/iframe>/g, '<p class="text-gold font-medium italic">Contains PDF document</p>')
                    }}
                  />
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <span>📅 {n.updated}</span>
                    <button
                      onClick={(e) => {
                        const m = (n.html.match(/src="([^"]+)"/) || n.html.match(/href="([^"]+)"/));
                        if (m && m[1] && (n.html.includes("<iframe") || n.html.toLowerCase().includes(".pdf"))) {
                           e.preventDefault();
                           e.stopPropagation();
                           window.open(m[1], "_blank");
                        }
                      }}
                      className="font-semibold text-gold hover:underline"
                    >
                      {n.html.includes("<iframe") || n.html.toLowerCase().includes(".pdf") ? "Open PDF →" : "Open Note →"}
                    </button>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>


      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShowCreateModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl overflow-hidden rounded-2xl bg-card shadow-2xl">
            <div className="flex items-start justify-between gap-4 p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/10">
                  <Plus className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold">Create Note</h2>
                  <p className="text-sm text-muted-foreground">Write a note with title and description</p>
                </div>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="rounded-lg p-1 text-muted-foreground hover:bg-soft">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 pb-6">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Title <span className="text-destructive">*</span>
                </label>
                <input
                  autoFocus
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && draftTitle.trim()) saveNewNote(); }}
                  placeholder="e.g., Linked List Summary"
                  className="w-full rounded-lg border-2 border-gold bg-background px-4 py-3 text-sm outline-none focus:border-gold"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Description
                </label>
                <textarea
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                  placeholder="Brief description of what this note covers..."
                  rows={4}
                  className="w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-gold"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-border bg-soft/50 px-6 py-4">
              <button onClick={() => setShowCreateModal(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-soft">
                Cancel
              </button>
              <button
                onClick={saveNewNote}
                disabled={!draftTitle.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" /> Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {shareTarget && (
        <ShareNoteModal
          noteId={shareTarget.id}
          noteTitle={shareTarget.title || "Untitled"}
          onClose={() => setShareTarget(null)}
        />
      )}
    </DashboardLayout>
  );
}

function today() {
  return new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
