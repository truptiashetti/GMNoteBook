import { Link, useLocation } from "@tanstack/react-router";
import { User, LogOut, Menu, X, LayoutDashboard, BookOpen, Brain, Calendar, Briefcase, Users, Bell } from "lucide-react";
import { useEffect, useState } from "react";
import logo from "@/assets/logo.jpeg";
import { useAuth } from "@/lib/auth";
import { sharingApi } from "@/lib/db";
import { supabase } from "@/lib/supabase";

const sideNav = [
  { label: "Dashboard", to: "/dashboard" as const, icon: LayoutDashboard },
  { label: "Notes", to: "/dashboard/notes" as const, icon: BookOpen },
  { label: "AI Assistant", to: "/dashboard/ai" as const, icon: Brain },
  { label: "Planner", to: "/dashboard/planner" as const, icon: Calendar },
  { label: "Career Prep", to: "/dashboard/career" as const, icon: Briefcase },
];

const PALETTE = [
  "bg-gold/20 text-gold",
  "bg-blue-500/15 text-blue-600",
  "bg-emerald-500/15 text-emerald-600",
  "bg-pink-500/15 text-pink-600",
  "bg-purple-500/15 text-purple-600",
];

function initials(name: string, email: string) {
  const src = (name || email || "?").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collaborators, setCollaborators] = useState<{ id: string; full_name: string; email: string }[]>([]);
  const [unread, setUnread] = useState(0);

  const isActive = (to: string) =>
    to === "/dashboard" ? pathname === to : pathname.startsWith(to);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const refresh = async () => {
      try {
        const [collabs, count] = await Promise.all([
          sharingApi.listCollaborators(),
          sharingApi.unreadCount(user.id),
        ]);
        if (!cancelled) {
          setCollaborators(collabs);
          setUnread(count);
        }
      } catch (e) {
        // RPC/table may not exist yet — fail silently so the dashboard still loads.
        console.warn("Collaboration data unavailable:", (e as Error).message);
      }
    };
    refresh();
    // Realtime updates when shares change
    const channel = supabase
      .channel("shared_notes_inbox")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shared_notes", filter: `recipient_id=eq.${user.id}` },
        refresh,
      )
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user]);

  const handleSignOut = async (e: React.MouseEvent) => {
    e.preventDefault();
    await supabase.auth.signOut();
    if (typeof window !== "undefined") window.location.href = "/";
  };

  const SidebarContent = (
    <div className="flex h-full flex-col p-4">
      <div className="mb-4">
        <div className="mb-3 flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-widest text-muted-foreground">
          <Users className="h-3.5 w-3.5" /> Collaborators
        </div>

        {collaborators.length === 0 ? (
          <p className="rounded-lg bg-soft px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
            No collaborators yet. Open a note → <strong>Share</strong> to send it to a friend by email.
          </p>
        ) : (
          <ul className="space-y-1">
            {collaborators.slice(0, 6).map((c, i) => (
              <li key={c.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-soft">
                <div className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ${PALETTE[i % PALETTE.length]}`}>
                  {initials(c.full_name, c.email)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-foreground">{c.full_name || c.email.split("@")[0]}</div>
                  <div className="truncate text-[10px] text-muted-foreground">{c.email}</div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <Link
          to="/dashboard/notifications"
          onClick={() => setMenuOpen(false)}
          className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
            isActive("/dashboard/notifications")
              ? "bg-gold/10 font-semibold text-gold"
              : "text-muted-foreground hover:bg-soft hover:text-foreground"
          }`}
        >
          <Bell className="h-4 w-4" />
          <span className="flex-1">Notifications</span>
          {unread > 0 && (
            <span className="min-w-[20px] rounded-full bg-gold px-1.5 py-0.5 text-center text-[10px] font-bold text-gold-foreground">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Link>
      </div>

      <nav className="flex flex-col gap-1 border-t border-border pt-4">
        <Link
          to="/dashboard/profile"
          onClick={() => setMenuOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive("/dashboard/profile") ? "bg-gold/10 font-semibold text-gold" : "text-muted-foreground hover:bg-soft hover:text-foreground"}`}
        >
          <User className="h-4 w-4" /> Profile
        </Link>
        <a
          href="/"
          onClick={handleSignOut}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-soft hover:text-foreground"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </a>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-soft">
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="flex items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-8">
            <button onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg border border-border p-2 lg:hidden" aria-label="Menu">
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link to="/" className="hidden items-center gap-2 lg:flex">
              <img src={logo} alt="" className="h-9 w-9 rounded-full border-2 border-gold object-contain p-0.5" />
              <span className="font-display text-xl font-bold text-gold">GMNoteBook</span>
            </Link>
            <nav className="hidden items-center gap-1 lg:flex">
              {sideNav.map((n) => {
                const active = isActive(n.to);
                return (
                  <Link
                    key={n.to}
                    to={n.to}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-gold/10 font-semibold text-gold" : "text-muted-foreground hover:bg-soft hover:text-foreground"}`}
                  >
                    <n.icon className="h-4 w-4" />
                    {n.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <Link
            to="/dashboard/notifications"
            className="relative rounded-lg border border-border p-2 text-muted-foreground transition hover:bg-soft hover:text-foreground"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-gold-foreground">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>
        </div>
        {menuOpen && (
          <nav className="border-t border-border bg-card px-4 py-2 lg:hidden">
            {sideNav.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setMenuOpen(false)} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive(n.to) ? "bg-soft font-semibold text-gold" : "text-foreground"}`}>
                <n.icon className="h-4 w-4" /> {n.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <div className="flex">
        <aside className="sticky top-[65px] hidden h-[calc(100vh-65px)] w-56 shrink-0 border-r border-border bg-card lg:block">
          {SidebarContent}
        </aside>
        <main className="min-w-0 flex-1 p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}

export function PageTabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; icon?: React.ComponentType<{ className?: string }> }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => {
        const active = value === t.id;
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${active ? "border-gold text-gold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.icon && <t.icon className="h-4 w-4" />} {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function PageHeader({ tag, title, accent, subtitle, action }: { tag?: string; title: string; accent?: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {tag && <span className="inline-block rounded-full border border-gold/40 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-gold">{tag}</span>}
        <h1 className="mt-3 font-display text-4xl font-bold text-foreground">
          {title} {accent && <span className="text-gold">{accent}</span>}
        </h1>
        {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
