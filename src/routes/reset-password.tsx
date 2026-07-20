import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Lock, ArrowRight, ArrowLeft, Eye, EyeOff, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
});

function Logo({ className = "h-4 w-4" }: { className?: string }) {
  const tentacles = [
    { x: 6.5, d: "M6.5 13 C 5 16, 4 17, 5 21", delay: "0s" },
    { x: 9, d: "M9 14.5 C 8 18, 7.5 19, 8.5 22.5", delay: "0.15s" },
    { x: 12, d: "M12 15 C 12 19, 12 20, 12 23", delay: "0.3s" },
    { x: 15, d: "M15 14.5 C 16 18, 16.5 19, 15.5 22.5", delay: "0.15s" },
    { x: 17.5, d: "M17.5 13 C 19 16, 20 17, 19 21", delay: "0s" },
  ];

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <ellipse cx="12" cy="10" rx="6.2" ry="5.4" fill="currentColor" />
      <circle cx="9.6" cy="9" r="1" fill="var(--background)" />
      <circle cx="14.4" cy="9" r="1" fill="var(--background)" />
      {tentacles.map((t, i) => (
        <path key={i} d={t.d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
          <animateTransform
            attributeName="transform"
            type="rotate"
            values={`-8 ${t.x} 13; 8 ${t.x} 13; -8 ${t.x} 13`}
            dur="1.8s"
            begin={t.delay}
            repeatCount="indefinite"
          />
        </path>
      ))}
    </svg>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  minLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="mt-4">
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-navy-muted">{label}</label>
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3.5 py-3 focus-within:border-[color:var(--accent)]/60">
        <Lock className="h-4 w-4 flex-shrink-0 text-navy-muted" />
        <input
          type={visible ? "text" : "password"}
          required
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-sm text-navy-foreground placeholder:text-navy-muted focus:outline-none"
          placeholder="••••••••"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="flex-shrink-0 text-navy-muted transition-colors hover:text-navy-foreground"
          tabIndex={-1}
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

type SessionState = "checking" | "valid" | "invalid" | "done";

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [sessionState, setSessionState] = useState<SessionState>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Supabase parses the #access_token=...&type=recovery hash automatically
    // and fires PASSWORD_RECOVERY once it establishes the temporary session.
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setSessionState("valid");
      }
    });

    // Fallback: if a recovery session already exists by the time this mounts
    // (e.g. fast refresh), don't get stuck on "checking".
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setSessionState((s) => (s === "checking" ? "valid" : s));
    });

    const timeout = setTimeout(() => {
      setSessionState((s) => (s === "checking" ? "invalid" : s));
    }, 4000);

    return () => {
      listener.subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("passwords don't match");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("password updated — sign in with your new password");
      setSessionState("done");
      await supabase.auth.signOut();
      setTimeout(() => navigate({ to: "/auth", search: { mode: "signin", role: "job_seeker" } }), 1200);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "unknown error";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy p-4">
      <style>{`
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus,
        input:-webkit-autofill:active {
          -webkit-text-fill-color: var(--navy-foreground, #f5f5f5) !important;
          caret-color: var(--navy-foreground, #f5f5f5);
          -webkit-box-shadow: 0 0 0px 1000px rgba(10, 10, 14, 0.9) inset !important;
          box-shadow: 0 0 0px 1000px rgba(10, 10, 14, 0.9) inset !important;
          transition: background-color 99999s ease-in-out 0s;
        }
      `}</style>

      <div className="w-full max-w-md">
        <Link to="/" className="group mb-6 flex items-center justify-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[color:var(--accent)] transition-transform duration-300 group-hover:rotate-6">
            <Logo className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-navy-foreground">DevMatch</span>
        </Link>

        <div className="rounded-2xl border border-white/15 bg-white/10 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150 sm:p-8">
          {sessionState === "checking" && (
            <div className="py-6 text-center text-sm text-navy-muted">Verifying your reset link…</div>
          )}

          {sessionState === "invalid" && (
            <div className="text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                <AlertCircle className="h-5 w-5" />
              </span>
              <h1 className="mt-4 text-xl font-bold text-navy-foreground">Link expired or invalid</h1>
              <p className="mt-1.5 text-sm text-navy-muted">
                This password reset link is no longer valid. Request a new one from the sign-in page.
              </p>
              <Link
                to="/auth"
                search={{ mode: "signin", role: "job_seeker" }}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[color:var(--accent)] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
              </Link>
            </div>
          )}

          {sessionState === "valid" && (
            <form onSubmit={submit}>
              <h1 className="text-center text-2xl font-bold text-navy-foreground">Set a new password</h1>
              <p className="mt-1.5 text-center text-sm text-navy-muted">
                Choose something you haven't used before.
              </p>

              <PasswordField label="New Password" value={password} onChange={setPassword} minLength={6} />
              <PasswordField
                label="Confirm New Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                minLength={6}
              />

              <button
                type="submit"
                disabled={loading}
                className="glow-crimson mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50"
              >
                {loading ? "Updating…" : "Update password"}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          )}

          {sessionState === "done" && (
            <div className="py-6 text-center text-sm text-navy-muted">
              Password updated. Redirecting you to sign in…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}