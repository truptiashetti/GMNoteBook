import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthShell, AuthField, inputClass } from "@/components/AuthShell";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/signup")({
  component: Signup,
});

function Signup() {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({
    full_name: "", phone: "", college: "", department: "",
    program: "", semester: "", usn: "", email: "", password: "",
  });
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { signUp } = useAuth();

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setInfo(null);
    if (form.password.length < 6) { setErr("Password must be at least 6 characters."); return; }
    setBusy(true);
    const { full_name, phone, college, department, program, semester, usn, email, password } = form;
    const { error } = await signUp(email, password, { full_name, phone, college, department, program, semester, usn });
    setBusy(false);
    if (error) { setErr(error); return; }
    setInfo("Account created! If email confirmation is enabled, check your inbox. Otherwise you'll be redirected.");
    setTimeout(() => navigate({ to: "/dashboard" }), 1200);
  };

  return (
    <AuthShell>
      <h1 className="mt-6 text-center font-display text-3xl font-bold text-foreground">Create Your Account</h1>
      <p className="mt-1 text-center text-sm text-muted-foreground">Start your smart learning journey today.</p>
      <form onSubmit={onSubmit}>
        <div className="grid gap-4 md:grid-cols-2">
          <AuthField label="Full Name"><input required value={form.full_name} onChange={set("full_name")} placeholder="John Doe" className={inputClass} /></AuthField>
          <AuthField label="Phone Number"><input value={form.phone} onChange={set("phone")} placeholder="+1 (555) 000-0000" className={inputClass} /></AuthField>
          <AuthField label="College Name"><input value={form.college} onChange={set("college")} placeholder="University Name" className={inputClass} /></AuthField>
          <AuthField label="Department"><input value={form.department} onChange={set("department")} placeholder="e.g., CS, IS" className={inputClass} /></AuthField>
          <AuthField label="Select Program">
            <select value={form.program} onChange={set("program")} className={inputClass}>
              <option value="">Select Program</option><option>B.Tech</option><option>M.Tech</option><option>MBA</option>
            </select>
          </AuthField>
          <AuthField label="Select Semester">
            <select value={form.semester} onChange={set("semester")} className={inputClass}>
              <option value="">Select Semester</option>
              {Array.from({length:8}).map((_,i)=><option key={i}>Sem {i+1}</option>)}
            </select>
          </AuthField>
        </div>
        <AuthField label="USN / Roll Number"><input value={form.usn} onChange={set("usn")} placeholder="USN / Roll Number" className={inputClass} /></AuthField>
        <AuthField label="Email Address"><input type="email" required value={form.email} onChange={set("email")} placeholder="you@example.com" className={inputClass} /></AuthField>
        <AuthField label="Password">
          <div className="relative">
            <input type={show ? "text" : "password"} required value={form.password} onChange={set("password")} placeholder="••••••" className={inputClass} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              {show ? "Hide" : "Show"}
            </button>
          </div>
        </AuthField>
        {err && <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
        {info && <p className="mt-3 rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">{info}</p>}
        <button disabled={busy} className="mt-7 w-full rounded-lg bg-gradient-to-r from-gold to-gold/80 py-3 font-bold text-gold-foreground transition hover:brightness-95 disabled:opacity-50">
          {busy ? "Creating…" : "Create Free Account"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already tracking your goals? <Link to="/login" className="font-bold text-gold">Log In</Link>
      </p>
    </AuthShell>
  );
}
