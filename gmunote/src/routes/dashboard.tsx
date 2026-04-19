import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/dashboard")({
  // beforeLoad runs on client (loaders are isomorphic; we guard with browser check).
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      throw redirect({ to: "/login" });
    }
  },
  component: DashboardGate,
});

function DashboardGate() {
  // Extra client-side guard so navigations after sign-out also redirect.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session && typeof window !== "undefined") {
        window.location.href = "/login";
      } else {
        setReady(true);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s && typeof window !== "undefined") window.location.href = "/login";
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-soft text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  return <Outlet />;
}
