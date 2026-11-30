import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Mail,
  Lock,
  Laptop,
  Building2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Star,
  Eye,
  EyeOff,
} from "lucide-react";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).catch("signin"),
  role: z.enum(["job_seeker", "company"]).catch("job_seeker"),
});

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => searchSchema.parse(s),
  component: AuthPage,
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

const SIGNUP_HIGHLIGHTS = [
  { title: "Skill-diff matching", desc: "See exactly why you rank the way you do, +react −jquery style." },
  { title: "One structured CV", desc: "Fill it out once, every company sees the same clean profile." },
  { title: "Agents that follow through", desc: "No more chasing replies — the mesh handles outreach for you." },
];

const SIGNIN_HIGHLIGHTS = [
  { title: "Live ranking updates", desc: "Your match scores refresh as new roles and signals come in." },
  { title: "Direct outreach inbox", desc: "Every message from a real recruiter, nothing spun up by a bot." },
  { title: "Full pipeline visibility", desc: "Track every application from first match to signed offer." },
];

type Mode = "signin" | "signup" | "forgot";

function ContentPanel({ mode }: { mode: Mode }) {
  const highlights = mode === "signup" ? SIGNUP_HIGHLIGHTS : SIGNIN_HIGHLIGHTS;

  return (
    <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-navy px-8 py-10 sm:px-12 lg:py-14">
      <div className="pointer-events-none absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-[color:var(--accent)]/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[360px] w-[360px] rounded-full bg-[color:var(--accent)]/10 blur-[110px]" />

      <div className="relative">
        <Link to="/" className="group inline-flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[color:var(--accent)] transition-transform duration-300 group-hover:rotate-6">
            <Logo className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-navy-foreground">DevMatch</span>
        </Link>

        <h1 className="mt-12 max-w-md text-3xl font-bold leading-[1.15] tracking-tight text-navy-foreground sm:text-4xl">
          Your Next Dev Hire,{" "}
          <span className="text-[color:var(--accent)] [text-shadow:0_0_30px_rgba(255,74,74,0.5)]">On Demand</span>
        </h1>
        <p className="mt-4 max-w-sm text-sm text-navy-muted">
          Structured, explainable matching between developers and the teams that actually fit them.
        </p>

        <div className="mt-10 space-y-5">
          {highlights.map((h) => (
            <div key={h.title} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[color:var(--accent)]/15 text-[color:var(--accent)]">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-semibold text-navy-foreground">{h.title}</div>
                <div className="text-xs text-navy-muted">{h.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative mt-12 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[color:var(--accent)]/15 text-xs font-bold text-[color:var(--accent)]">
          SO
        </span>
        <div>
          <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-3 w-3 fill-[color:var(--accent)] text-[color:var(--accent)]" />
            ))}
          </div>
          <p className="mt-1 text-xs text-navy-muted">
            "The skill-diff view showed me exactly what I was missing before I applied."
          </p>
        </div>
      </div>
    </div>
  );
}

// Small reusable password input with a show/hide toggle.
function PasswordField({
  label,
  value,
  onChange,
  placeholder = "••••••••",
  minLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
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
          placeholder={placeholder}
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

function AuthPage() {
  const search = useSearch({ from: "/auth" });
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(search.mode);
  const [role, setRole] = useState<"job_seeker" | "company">(search.role);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const switchMode = (m: Mode) => {
    setMode(m);
    setPassword("");
    setConfirmPassword("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    if (mode === "forgot") {
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("password reset link sent — check your inbox");
        switchMode("signin");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "unknown error";
        toast.error(msg);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "signup" && password !== confirmPassword) {
      toast.error("passwords don't match");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;
        if (data.user) {
          const { error: rErr } = await supabase.from("user_roles").insert({ user_id: data.user.id, role });
          if (rErr && !rErr.message.includes("duplicate")) throw rErr;
        }
        toast.success("account created");
        navigate({ to: role === "company" ? "/company/profile" : "/seeker/profile" });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).maybeSingle();
        navigate({ to: r?.role === "company" ? "/company/profile" : "/seeker/profile" });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "unknown error";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy">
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

      <div className="flex min-h-screen flex-col lg:flex-row">
        <div className="hidden lg:flex lg:w-1/2 xl:w-[45%]">
          <ContentPanel mode={mode === "forgot" ? "signin" : mode} />
        </div>

        <div className="relative flex flex-1 items-center justify-center border-t border-navy-border p-4 lg:border-l lg:border-t-0">
          <Link
            to="/"
            className="absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-medium text-navy-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150 hover:bg-white/[0.15] sm:left-6 sm:top-6 lg:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <div className="w-full max-w-md py-10">
            <Link to="/" className="group mb-6 flex items-center justify-center gap-2 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[color:var(--accent)] transition-transform duration-300 group-hover:rotate-6">
                <Logo className="h-5 w-5" />
              </span>
              <span className="text-lg font-bold text-navy-foreground">DevMatch</span>
            </Link>

            <form
              onSubmit={submit}
              className="rounded-2xl border border-white/15 bg-white/10 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150 sm:p-8"
            >
              {mode === "forgot" ? (
                <>
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="mb-4 flex items-center gap-1 text-xs font-semibold text-navy-muted hover:text-navy-foreground"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to sign in
                  </button>
                  <h1 className="text-center text-2xl font-bold text-navy-foreground">Reset your password</h1>
                  <p className="mt-1.5 text-center text-sm text-navy-muted">
                    Enter your email and we'll send you a reset link.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-center text-2xl font-bold text-navy-foreground">
                    {mode === "signup" ? "Create your account" : "Welcome back"}
                  </h1>
                  <p className="mt-1.5 text-center text-sm text-navy-muted">
                    {mode === "signup"
                      ? "Free forever. Get matched on skill, not keywords."
                      : "Sign in to keep your matches moving."}
                  </p>

                  <div className="mt-6 flex gap-1 rounded-full border border-white/10 bg-black/20 p-1">
                    {(["signin", "signup"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => switchMode(m)}
                        className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                          mode === m ? "bg-white text-black" : "text-navy-muted hover:text-navy-foreground"
                        }`}
                      >
                        {m === "signin" ? "Sign In" : "Sign Up"}
                      </button>
                    ))}
                  </div>

                  {mode === "signup" && (
                    <div className="mt-5">
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-navy-muted">
                        I am a
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(["job_seeker", "company"] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setRole(r)}
                            className={`flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold transition-colors ${
                              role === r
                                ? "border-transparent bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] text-white shadow-[0_0_20px_rgba(255,43,43,0.35)]"
                                : "border-white/10 text-navy-muted hover:bg-white/[0.06] hover:text-navy-foreground"
                            }`}
                          >
                            {r === "job_seeker" ? <Laptop className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                            {r === "job_seeker" ? "Developer" : "Company"}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="mt-5">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-navy-muted">
                  Email
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3.5 py-3 focus-within:border-[color:var(--accent)]/60">
                  <Mail className="h-4 w-4 flex-shrink-0 text-navy-muted" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent text-sm text-navy-foreground placeholder:text-navy-muted focus:outline-none"
                    placeholder="you@domain.com"
                  />
                </div>
              </div>

              {mode !== "forgot" && (
                <>
                  <PasswordField label="Password" value={password} onChange={setPassword} minLength={6} />

                  {mode === "signup" && (
                    <PasswordField
                      label="Confirm Password"
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      minLength={6}
                    />
                  )}

                  {mode === "signin" && (
                    <div className="mt-2 text-right">
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="text-xs font-semibold text-[color:var(--accent)] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="glow-crimson mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50"
              >
                {loading
                  ? "Please wait…"
                  : mode === "forgot"
                    ? "Send reset link"
                    : mode === "signup"
                      ? "Create account"
                      : "Log in"}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>

              {mode !== "forgot" && (
                <p className="mt-5 text-center text-xs text-navy-muted">
                  {mode === "signup" ? "Already have an account?" : "New to DevMatch?"}{" "}
                  <button
                    type="button"
                    onClick={() => switchMode(mode === "signup" ? "signin" : "signup")}
                    className="font-semibold text-[color:var(--accent)] hover:underline"
                  >
                    {mode === "signup" ? "Sign in" : "Create one"}
                  </button>
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}