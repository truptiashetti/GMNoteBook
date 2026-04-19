import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthShell, AuthField, inputClass } from "@/components/AuthShell";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  component: Login,
});

function Login() {
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { signIn } = useAuth();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) {
      setErr(error);
      return;
    }
    navigate({ to: "/dashboard" });
  };

  return (
    <AuthShell>
      <h1 className="mt-6 text-center font-display text-3xl font-bold text-foreground">Welcome Back</h1>
      <p className="mt-1 text-center text-sm text-muted-foreground">Log in to continue learning</p>
      <form onSubmit={onSubmit}>
        <AuthField label="Email Address">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputClass} />
        </AuthField>
        <AuthField label="Password">
          <div className="relative">
            <input type={show ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={inputClass} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              {show ? "Hide" : "Show"}
            </button>
          </div>
        </AuthField>
        {err && <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
        <button disabled={busy} className="mt-7 w-full rounded-lg bg-gradient-to-r from-gold to-gold/80 py-3 font-bold text-gold-foreground transition hover:brightness-95 disabled:opacity-50">
          {busy ? "Signing in…" : "Log In"}
        </button>
      </form>
      <div className="mt-7 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        Don't have an account? <Link to="/signup" className="font-bold text-gold">Sign Up</Link>
      </div>
    </AuthShell>
  );
}
