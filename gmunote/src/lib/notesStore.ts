import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";
import { notesApi, type DBNote } from "./db";

export type Note = {
  id: string;
  title: string;
  subject: string;
  tags: string[];
  html: string;
  date: string;
  updated: string;
};

export const SUBJECTS = [
  "Data Structures",
  "Algorithms",
  "Web Development",
  "Databases",
  "Operating Systems",
  "Mathematics",
  "Other",
];

function fmt(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function toNote(r: DBNote): Note {
  return {
    id: r.id,
    title: r.title,
    subject: r.subject,
    tags: r.tags ?? [],
    html: r.html,
    date: fmt(r.created_at),
    updated: fmt(r.updated_at),
  };
}

export function useNotesStore() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setNotes([]);
      setIsLoaded(false);
      return;
    }
    try {
      const rows = await notesApi.list(user.id);
      setNotes(rows.map(toNote));
    } catch (e) {
      console.error("Failed to load notes", e);
    } finally {
      setIsLoaded(true);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    notes,
    isLoaded,
    get: (id: string) => notes.find((n) => n.id === id),
    add: async (n: Omit<Note, "date" | "updated"> & { date?: string; updated?: string }) => {
      if (!user) return;
      // If caller already produced a fake id (legacy), ignore — DB generates one.
      const created = await notesApi.create(user.id, {
        title: n.title,
        subject: n.subject,
        tags: n.tags,
        html: n.html,
      });
      setNotes((prev) => [toNote(created), ...prev]);
      return toNote(created);
    },
    update: async (id: string, patch: Partial<Note>) => {
      const dbPatch: Record<string, unknown> = {};
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.subject !== undefined) dbPatch.subject = patch.subject;
      if (patch.tags !== undefined) dbPatch.tags = patch.tags;
      if (patch.html !== undefined) dbPatch.html = patch.html;
      // Optimistic update
      const prevNotes = notes;
      setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch, updated: fmt(new Date().toISOString()) } : n)));
      try {
        await notesApi.update(id, dbPatch);
      } catch (e) {
        console.error("Failed to update note", e);
        setNotes(prevNotes);
        throw e;
      }
    },
    remove: async (id: string) => {
      const prev = notes;
      setNotes((p) => p.filter((n) => n.id !== id));
      try {
        await notesApi.remove(id);
      } catch (e) {
        console.error("Failed to delete note", e);
        setNotes(prev);
      }
    },
    uploadFile: async (file: File) => {
      if (!user) throw new Error("Not authenticated");
      return await notesApi.uploadFile(user.id, file);
    },
    refresh,
  };
}
