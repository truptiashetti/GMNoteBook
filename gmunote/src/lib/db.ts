import { supabase } from "./supabase";

export type DBNote = {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  tags: string[];
  html: string;
  created_at: string;
  updated_at: string;
};

export type DBTask = {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  due_date: string;
  priority: "low" | "med" | "high";
  reminder: boolean;
  done: boolean;
  created_at: string;
};

export type DBExam = {
  id: string;
  user_id: string;
  name: string;
  exam_date: string;
  created_at: string;
};

/* -------- Notes -------- */
export const notesApi = {
  async uploadFile(userId: string, file: File) {
    const ext = file.name.split(".").pop();
    const fileName = `${userId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`;
    const { data, error } = await supabase.storage.from("notes").upload(fileName, file);
    if (error) throw error;
    const { data: { publicUrl } } = supabase.storage.from("notes").getPublicUrl(fileName);
    return publicUrl;
  },

  async list(userId: string) {
    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as DBNote[];
  },
  async create(userId: string, n: { title: string; subject: string; tags: string[]; html: string }) {
    const { data, error } = await supabase
      .from("notes")
      .insert({ user_id: userId, ...n })
      .select()
      .single();
    if (error) throw error;
    return data as DBNote;
  },
  async update(id: string, patch: Partial<Pick<DBNote, "title" | "subject" | "tags" | "html">>) {
    const { error } = await supabase
      .from("notes")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) throw error;
  },
};

/* -------- Tasks -------- */
export const tasksApi = {
  async list(userId: string) {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("due_date", { ascending: true });
    if (error) throw error;
    return (data ?? []) as DBTask[];
  },
  async create(userId: string, t: Omit<DBTask, "id" | "user_id" | "created_at" | "done"> & { done?: boolean }) {
    const { data, error } = await supabase
      .from("tasks")
      .insert({ user_id: userId, done: false, ...t })
      .select()
      .single();
    if (error) throw error;
    return data as DBTask;
  },
  async update(id: string, patch: Partial<DBTask>) {
    const { error } = await supabase.from("tasks").update(patch).eq("id", id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) throw error;
  },
};

/* -------- Exams -------- */
export const examsApi = {
  async list(userId: string) {
    const { data, error } = await supabase
      .from("exams")
      .select("*")
      .eq("user_id", userId)
      .order("exam_date", { ascending: true });
    if (error) throw error;
    return (data ?? []) as DBExam[];
  },
  async create(userId: string, e: { name: string; exam_date: string }) {
    const { data, error } = await supabase
      .from("exams")
      .insert({ user_id: userId, ...e })
      .select()
      .single();
    if (error) throw error;
    return data as DBExam;
  },
  async remove(id: string) {
    const { error } = await supabase.from("exams").delete().eq("id", id);
    if (error) throw error;
  },
};

/* -------- Profile -------- */
export const profileApi = {
  async get(userId: string) {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) throw error;
    return data;
  },
  async upsert(userId: string, patch: Record<string, unknown>) {
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: userId, ...patch, updated_at: new Date().toISOString() });
    if (error) throw error;
  },
};

/* -------- Resume (single row per user) -------- */
export const resumeApi = {
  async get(userId: string) {
    const { data, error } = await supabase.from("resumes").select("*").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data;
  },
  async save(userId: string, payload: Record<string, unknown>) {
    const { error } = await supabase
      .from("resumes")
      .upsert({ user_id: userId, ...payload, updated_at: new Date().toISOString() });
    if (error) throw error;
  },
};

/* -------- Quiz attempts -------- */
export const quizApi = {
  async list(userId: string) {
    const { data, error } = await supabase
      .from("quiz_attempts")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
  async create(userId: string, a: { topic: string; score: number; total: number; level?: string; details?: unknown }) {
    const { error } = await supabase.from("quiz_attempts").insert({ user_id: userId, ...a });
    if (error) throw error;
  },
};

/* -------- Mock interviews -------- */
export const interviewsApi = {
  async list(userId: string) {
    const { data, error } = await supabase
      .from("mock_interviews")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
  async create(userId: string, a: { track: string; score: number; questions: number; answers: unknown }) {
    const { error } = await supabase.from("mock_interviews").insert({ user_id: userId, ...a });
    if (error) throw error;
  },
};

/* -------- Sharing / Collaboration -------- */
export type DBSharedNote = {
  id: string;
  note_id: string;
  sender_id: string;
  recipient_id: string;
  message: string;
  read: boolean;
  created_at: string;
};

export type IncomingShare = DBSharedNote & {
  note: Pick<DBNote, "id" | "title" | "subject" | "html" | "updated_at">;
  sender_name: string;
  sender_email: string;
};

export const sharingApi = {
  async findUserByEmail(email: string) {
    const { data, error } = await supabase.rpc("find_user_by_email", { _email: email.trim() });
    if (error) throw error;
    const rows = (data ?? []) as { id: string; full_name: string }[];
    return rows[0] ?? null;
  },

  async share(senderId: string, noteId: string, recipientId: string, message: string) {
    const { error } = await supabase
      .from("shared_notes")
      .insert({ sender_id: senderId, note_id: noteId, recipient_id: recipientId, message });
    if (error) throw error;
  },

  async listIncoming(userId: string): Promise<IncomingShare[]> {
    const { data, error } = await supabase
      .from("shared_notes")
      .select("*, note:notes(id,title,subject,html,updated_at), sender:profiles!shared_notes_sender_id_fkey(full_name,email)")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false });
    if (error) {
      // Fallback if FK alias join fails: fetch sender profile separately.
      const fallback = await supabase
        .from("shared_notes")
        .select("*, note:notes(id,title,subject,html,updated_at)")
        .eq("recipient_id", userId)
        .order("created_at", { ascending: false });
      if (fallback.error) throw fallback.error;
      const rows = fallback.data ?? [];
      const senderIds = Array.from(new Set(rows.map((r) => r.sender_id)));
      const senders = senderIds.length
        ? (await supabase.from("profiles").select("id,full_name,email").in("id", senderIds)).data ?? []
        : [];
      const map = new Map(senders.map((s) => [s.id, s]));
      return rows.map((r) => ({
        ...(r as DBSharedNote),
        note: r.note as IncomingShare["note"],
        sender_name: map.get(r.sender_id)?.full_name ?? "",
        sender_email: map.get(r.sender_id)?.email ?? "",
      }));
    }
    type Row = DBSharedNote & {
      note: IncomingShare["note"];
      sender: { full_name: string | null; email: string | null } | null;
    };
    return (data as Row[]).map((r) => ({
      ...r,
      sender_name: r.sender?.full_name ?? "",
      sender_email: r.sender?.email ?? "",
    }));
  },

  async unreadCount(userId: string) {
    const { count, error } = await supabase
      .from("shared_notes")
      .select("*", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .eq("read", false);
    if (error) throw error;
    return count ?? 0;
  },

  async markRead(shareId: string) {
    const { error } = await supabase.from("shared_notes").update({ read: true }).eq("id", shareId);
    if (error) throw error;
  },

  async dismiss(shareId: string) {
    const { error } = await supabase.from("shared_notes").delete().eq("id", shareId);
    if (error) throw error;
  },

  async listCollaborators() {
    const { data, error } = await supabase.rpc("list_my_collaborators");
    if (error) throw error;
    return (data ?? []) as { id: string; full_name: string; email: string; last_at: string }[];
  },
};
