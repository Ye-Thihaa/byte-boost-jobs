import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Terminal } from "lucide-react";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).catch("signin"),
  role: z.enum(["job_seeker", "company"]).catch("job_seeker"),
});

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => searchSchema.parse(s),
  component: AuthPage,
});

function AuthPage() {
  const search = useSearch({ from: "/auth" });
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">(search.mode);
  const [role, setRole] = useState<"job_seeker" | "company">(search.role);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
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
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2 font-mono text-sm">
          <Terminal className="h-4 w-4 text-[color:var(--link)]" />
          <span className="font-semibold">devmatch</span>
          <span className="text-muted-foreground">/ {mode}</span>
        </div>
        <form onSubmit={submit} className="rounded-md border border-border bg-card p-6">
          <div className="mb-4 flex gap-1 rounded-sm bg-background p-1">
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m} type="button" onClick={() => setMode(m)}
                className={`flex-1 rounded-sm py-1.5 font-mono text-xs ${mode === m ? "bg-secondary text-foreground" : "text-muted-foreground"}`}
              >
                {m}
              </button>
            ))}
          </div>

          {mode === "signup" && (
            <div className="mb-4">
              <label className="mb-2 block font-mono text-xs text-muted-foreground">role:</label>
              <div className="grid grid-cols-2 gap-2">
                {(["job_seeker", "company"] as const).map((r) => (
                  <button
                    key={r} type="button" onClick={() => setRole(r)}
                    className={`rounded-sm border px-3 py-2 font-mono text-xs ${
                      role === r
                        ? "border-[color:var(--link)] bg-[color:var(--link)]/10 text-[color:var(--link)]"
                        : "border-border text-muted-foreground hover:bg-secondary"
                    }`}
                  >
                    {r === "job_seeker" ? "// developer" : "// company"}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="mb-1.5 block font-mono text-xs text-muted-foreground">email:</label>
          <input
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="mb-3 w-full rounded-sm border border-input bg-background px-3 py-2 font-mono text-sm outline-none focus:border-[color:var(--link)]"
            placeholder="you@domain.com"
          />
          <label className="mb-1.5 block font-mono text-xs text-muted-foreground">password:</label>
          <input
            type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
            className="mb-5 w-full rounded-sm border border-input bg-background px-3 py-2 font-mono text-sm outline-none focus:border-[color:var(--link)]"
            placeholder="••••••••"
          />
          <button
            type="submit" disabled={loading}
            className="w-full rounded-sm border border-[color:var(--link)] bg-[color:var(--link)]/10 py-2 font-mono text-sm text-[color:var(--link)] hover:bg-[color:var(--link)]/20 disabled:opacity-50"
          >
            {loading ? "..." : mode === "signup" ? "$ create_account" : "$ login"}
          </button>
        </form>
      </div>
    </div>
  );
}
