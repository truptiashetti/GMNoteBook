import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import LinkExt from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import {
  ArrowLeft, Bold, Italic, Underline as UnderlineIcon, Strikethrough, List, ListOrdered,
  Image as ImageIcon, Link as LinkIcon, AlignLeft, AlignCenter, AlignRight,
  Check, Save, Undo2, Redo2, Printer, Search, ChevronDown, Minus, Plus,
  Heading1, Heading2, Heading3, Quote, Code, Pilcrow, Type, FileText, Trash2
} from "lucide-react";
import { useNotesStore, SUBJECTS } from "@/lib/notesStore";
import { NoteQuizModal } from "@/components/NoteQuizModal";
import { Node } from "@tiptap/core";

const Iframe = Node.create({
  name: "iframe",
  group: "block",
  selectable: true,
  draggable: true,
  atom: true,
  addAttributes() {
    return {
      src: { default: null },
      style: { default: "width:100%;height:600px;border:none;border-radius:8px;" },
      title: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "iframe" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["iframe", HTMLAttributes];
  },
});

export const Route = createFileRoute("/dashboard/notes/$noteId")({
  component: NoteEditorPage,
});

function NoteEditorPage() {
  const { noteId } = Route.useParams();
  const { get, update, uploadFile, isLoaded, notes, add, remove } = useNotesStore();
  const navigate = useNavigate();
  const note = get(noteId);

  const [title, setTitle] = useState(note?.title ?? "");
  const [subject, setSubject] = useState(note?.subject ?? SUBJECTS[0]);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);
  const [quizOpen, setQuizOpen] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      LinkExt.configure({ openOnClick: false, autolink: true }),
      Image.configure({ inline: false, allowBase64: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Start writing your note…" }),
      Iframe,
    ],
    content: (note?.html || "")
      .replaceAll("Open original document", "Open Notes")
      .replaceAll("Open PDF", "Open Notes")
      .replace(/<p><a href="(.*?)" target="_blank".*?>Open Notes<\/a><\/p>/g, (match, url) => {
        // Only transform to iframe if it looks like a PDF or blob
        if (url.startsWith("blob:") || url.includes(".pdf") || url.includes("supabase.co/storage")) {
          return `<iframe src="${url}" title="PDF Viewer"></iframe>`;
        }
        return match;
      }),
    editorProps: {
      attributes: {
        class: "prose-note focus:outline-none min-h-full",
      },
    },
    onUpdate: ({ editor }) => {
      if (!note) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        update(note.id, { html: editor.getHTML() });
        setSavedAt(new Date().toLocaleTimeString());
      }, 400);
    },
  });

  const loadedNoteId = useRef<string | null>(null);

  useEffect(() => {
    if (editor && note && loadedNoteId.current !== note.id) {
      const formattedHtml = (note.html || "")
        .replaceAll("Open original document", "Open Notes")
        .replaceAll("Open PDF", "Open Notes")
        .replace(/<p><a href="(.*?)" target="_blank".*?>Open Notes<\/a><\/p>/g, (match, url) => {
          if (url.startsWith("blob:") || url.includes(".pdf") || url.includes("supabase.co/storage")) {
            return `<iframe src="${url}" title="PDF Viewer"></iframe>`;
          }
          return match;
        });
      
      editor.commands.setContent(formattedHtml);
      setTitle(note.title ?? "");
      setSubject(note.subject ?? SUBJECTS[0]);
      loadedNoteId.current = note.id;
    }
  }, [editor, note]);

  // Persist title/subject (debounced)
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => {
      update(note.id, { title: title || "Untitled document", subject });
      setSavedAt(new Date().toLocaleTimeString());
    }, 500);
    return () => clearTimeout(t);
  }, [title, subject]); // eslint-disable-line

  if (!isLoaded && !note) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-soft">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gold border-t-transparent" />
          <p className="text-sm font-medium text-muted-foreground">Loading document...</p>
        </div>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-soft">
        <div className="rounded-2xl bg-card p-8 text-center">
          <p>Note not found.</p>
          <Link to="/dashboard/notes" className="mt-4 inline-block font-semibold text-gold">← Back to Notes</Link>
        </div>
      </div>
    );
  }

  const onImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    try {
      const url = await uploadFile(file);
      editor?.chain().focus().setImage({ src: url }).run();
    } catch (err: any) {
      console.error("Image upload failed", err);
    }
    e.target.value = "";
  };

  const insertImage = () => {
    imageInputRef.current?.click();
  };
  const insertLink = () => {
    const url = prompt("Link URL:");
    if (url && editor) editor?.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  return (
    <div className="flex h-screen flex-col bg-[#f9fbfd]">
      {/* Top bar */}
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          onClick={() => navigate({ to: "/dashboard/notes" })}
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#1a73e8] hover:bg-[#e8f0fe]"
          title="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-1 flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled document"
              className="min-w-0 max-w-md rounded border-0 bg-transparent px-2 py-1 text-base font-medium outline-none hover:bg-black/5 focus:bg-white focus:ring-1 focus:ring-[#1a73e8]"
            />

            {savedAt && (
              <span className="hidden items-center gap-1 text-xs text-muted-foreground md:inline-flex">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Saved
              </span>
            )}
          </div>

        </div>
        <button
          onClick={async () => {
            if (editor) {
              const toastId = toast.loading("Saving...");
              try {
                await update(note.id, { html: editor.getHTML(), title, subject });
                setSavedAt(new Date().toLocaleTimeString());
                toast.success("Note saved successfully!", { id: toastId });
              } catch (e: any) {
                toast.error(e.message || "Failed to save note.", { id: toastId });
              }
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-gold-foreground hover:brightness-110"
        >
          <Save className="h-3.5 w-3.5" /> Save Note
        </button>
      </div>

      {/* Toolbar — fixed at top */}
      <div className="sticky top-0 z-20 mx-3 mb-2 flex flex-wrap items-center gap-1 rounded-full bg-[#edf2fa] px-3 py-1.5">
        <TBtn icon={Search} title="Search" onClick={() => {}} />
        <TBtn icon={Undo2} title="Undo" onClick={() => editor?.chain().focus().undo().run()} />
        <TBtn icon={Redo2} title="Redo" onClick={() => editor?.chain().focus().redo().run()} />
        <TBtn icon={Printer} title="Print" onClick={() => window.print()} />
        <Sep />

        <select
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="h-7 rounded border-0 bg-transparent px-2 text-xs hover:bg-white/70 focus:bg-white"
        >
          {[50, 75, 90, 100, 125, 150, 200].map((z) => <option key={z} value={z}>{z}%</option>)}
        </select>
        <Sep />

        {/* Headings */}
        <TBtn icon={Pilcrow} title="Paragraph" active={editor?.isActive("paragraph")} onClick={() => editor?.chain().focus().setParagraph().run()} />
        <TBtn icon={Heading1} title="Heading 1" active={editor?.isActive("heading", { level: 1 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} />
        <TBtn icon={Heading2} title="Heading 2" active={editor?.isActive("heading", { level: 2 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} />
        <TBtn icon={Heading3} title="Heading 3" active={editor?.isActive("heading", { level: 3 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} />
        <Sep />

        {/* Marks */}
        <TBtn icon={Bold} title="Bold (Ctrl+B)" active={editor?.isActive("bold")} onClick={() => editor?.chain().focus().toggleBold().run()} />
        <TBtn icon={Italic} title="Italic (Ctrl+I)" active={editor?.isActive("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()} />
        <TBtn icon={UnderlineIcon} title="Underline (Ctrl+U)" active={editor?.isActive("underline")} onClick={() => editor?.chain().focus().toggleUnderline().run()} />
        <TBtn icon={Strikethrough} title="Strikethrough" active={editor?.isActive("strike")} onClick={() => editor?.chain().focus().toggleStrike().run()} />
        <TBtn icon={Code} title="Inline code" active={editor?.isActive("code")} onClick={() => editor?.chain().focus().toggleCode().run()} />
        <Sep />

        {/* Insert */}
        <TBtn icon={LinkIcon} title="Insert link" onClick={insertLink} />
        <TBtn icon={ImageIcon} title="Insert image" onClick={insertImage} />
        <Sep />

        {/* Alignment */}
        <TBtn icon={AlignLeft} title="Left" active={editor?.isActive({ textAlign: "left" })} onClick={() => editor?.chain().focus().setTextAlign("left").run()} />
        <TBtn icon={AlignCenter} title="Center" active={editor?.isActive({ textAlign: "center" })} onClick={() => editor?.chain().focus().setTextAlign("center").run()} />
        <TBtn icon={AlignRight} title="Right" active={editor?.isActive({ textAlign: "right" })} onClick={() => editor?.chain().focus().setTextAlign("right").run()} />
        <Sep />

        {/* Lists */}
        <TBtn icon={List} title="Bullet list" active={editor?.isActive("bulletList")} onClick={() => editor?.chain().focus().toggleBulletList().run()} />
        <TBtn icon={ListOrdered} title="Numbered list" active={editor?.isActive("orderedList")} onClick={() => editor?.chain().focus().toggleOrderedList().run()} />
        <TBtn icon={Quote} title="Blockquote" active={editor?.isActive("blockquote")} onClick={() => editor?.chain().focus().toggleBlockquote().run()} />


      </div>

      {/* Document area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Document tabs sidebar */}
        <aside className="hidden w-56 shrink-0 flex-col border-r border-[#e8eaed] bg-white p-3 md:flex">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-xs font-medium text-[#444746]">Document tabs</span>
            <button 
              onClick={async () => {
                const toastId = toast.loading("Creating note...");
                try {
                  const created = await add({ id: "", title: "Untitled document", subject: "Other", tags: [], html: "<p></p>" });
                  if (created) {
                    toast.success("Note created!", { id: toastId });
                    navigate({ to: "/dashboard/notes/$noteId", params: { noteId: created.id } });
                  }
                } catch(e: any) {
                  toast.error(e.message || "Failed to create", { id: toastId });
                }
              }}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[#444746] hover:bg-[#e8f0fe]" 
              title="Add tab"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto pr-1">
            {notes.map((n, i) => {
              const isActive = n.id === note.id;
              return (
                <div 
                  key={n.id}
                  onClick={() => navigate({ to: "/dashboard/notes/$noteId", params: { noteId: n.id } })}
                  className={`group mt-1 flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${isActive ? 'bg-[#c2e7ff] text-[#001d35]' : 'hover:bg-[#f1f3f4] text-[#202124]'}`}
                >
                  <FileText className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#1a73e8]' : 'text-[#444746]'}`} />
                  <span className="flex-1 truncate">{n.title || `Tab ${i + 1}`}</span>
                  <button 
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (confirm("Are you sure you want to delete this note?")) {
                         await remove(n.id);
                         if (isActive) navigate({ to: "/dashboard/notes" });
                      }
                    }}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-0 transition-opacity hover:bg-black/10 group-hover:opacity-100"
                    title="Delete Note"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Page area */}
        <main className="flex-1 overflow-auto pb-12">
          <div className="mx-auto pt-4" style={{ width: `${(8.5 * zoom) / 100}in`, maxWidth: "100%" }}>
            <div
              onClick={() => editor?.chain().focus().run()}
              className="bg-white shadow-[0_1px_3px_rgba(60,64,67,0.15),0_4px_8px_3px_rgba(60,64,67,0.08)]"
              style={{
                minHeight: `${(11 * zoom) / 100}in`,
                padding: `${(1 * zoom) / 100}in`,
                fontFamily: "Arial, system-ui, sans-serif",
                fontSize: `${(11 * zoom) / 100}pt`,
                lineHeight: 1.5,
                color: "#202124",
              }}
            >
              <EditorContent editor={editor} />
            </div>
          </div>
        </main>
      </div>

      <input type="file" ref={imageInputRef} className="hidden" accept="image/*" onChange={onImageUpload} />
      {quizOpen && (
        <NoteQuizModal
          html={editor?.getHTML() ?? note.html}
          title={title}
          onClose={() => setQuizOpen(false)}
        />
      )}
    </div>
  );
}

function TBtn({
  icon: Icon, title, onClick, active,
}: { icon: React.ComponentType<{ className?: string }>; title: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      title={title}
      className={`flex h-7 w-7 items-center justify-center rounded transition ${
        active ? "bg-white text-[#1a73e8] shadow-sm" : "text-[#444746] hover:bg-white/70"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

function Sep() {
  return <span className="mx-1 h-5 w-px bg-[#c4c7c5]" />;
}
