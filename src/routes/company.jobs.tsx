import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { toast } from "sonner";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Briefcase, Users, Plus, MapPin, Layers, Trash2, Power } from "lucide-react";

export const Route = createFileRoute("/company/jobs")({ component: Page });

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, inView };
}

function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-500 ease-out ${inView ? "translate-y-0 scale-100 opacity-100" : "translate-y-4 scale-[0.98] opacity-0"} ${className}`}
    >
      {children}
    </div>
  );
}

function Page() {
  const { ready } = useRequireRole("company");
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["my-jobs"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("jobs")
        .select("*, applications(count)")
        .eq("posted_by", u.user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const toggle = async (id: string, status: "open" | "closed") => {
    const next = status === "open" ? "closed" : "open";
    const { error } = await supabase.from("jobs").update({ status: next }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`job ${next}`);
    qc.invalidateQueries({ queryKey: ["my-jobs"] });
  };
  const remove = async (id: string) => {
    if (!confirm("delete this job posting?")) return;
    const { error } = await supabase.from("jobs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("deleted");
    qc.invalidateQueries({ queryKey: ["my-jobs"] });
  };
  if (!ready) return null;
  return (
    <AppShell role="company">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="glass-panel inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent)]">
            <Briefcase className="h-3 w-3" /> Job Postings
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-navy-foreground sm:text-3xl">Your Jobs</h1>
          <p className="mt-1 max-w-lg text-sm text-navy-muted">Manage open roles and review who's applied.</p>
        </div>
        <Link
          to="/company/post-job"
          className="glow-crimson inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-4 py-2 text-sm font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5 active:scale-95"
        >
          <Plus className="h-4 w-4" /> New Job
        </Link>
      </div>

      {(data ?? []).length === 0 && (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-navy-muted">No postings yet.</div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {(data ?? []).map((j, i) => {
          const count = ((j.applications as Array<{ count: number }> | null) ?? [])[0]?.count ?? 0;
          const open = j.status === "open";
          return (
            <Reveal key={j.id} delay={i * 50}>
              <div className="group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-[color:var(--accent)]/40 hover:bg-white/[0.07] hover:shadow-[0_14px_36px_rgba(255,43,43,0.16)] active:scale-[0.98] active:duration-75">
                <div
                  className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl transition-opacity duration-200 ${
                    open ? "bg-[color:var(--accent)]/25 opacity-50 group-hover:opacity-90" : "bg-white/10 opacity-30"
                  }`}
                />

                <div className="relative flex items-center justify-between gap-2">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[color:var(--primary)]/15 text-[color:var(--accent)] transition-shadow duration-200 group-hover:shadow-[0_0_18px_rgba(255,43,43,0.35)]">
                    <Briefcase className="h-4 w-4" />
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                      open ? "bg-[color:var(--accent)]/15 text-[color:var(--accent)]" : "bg-white/10 text-navy-muted"
                    }`}
                  >
                    {open && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[color:var(--accent)] opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[color:var(--accent)]" />
                      </span>
                    )}
                    {j.status}
                  </span>
                </div>

                <div className="relative mt-2.5 text-sm font-bold leading-snug text-navy-foreground">{j.title}</div>
                <div className="relative mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-navy-muted">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-2.5 w-2.5" /> {j.location ?? "—"}</span>
                  <span>· {j.work_mode}</span>
                  <span className="inline-flex items-center gap-1">· <Layers className="h-2.5 w-2.5" /> {j.seniority}</span>
                  <span>· {(j.tech_stack ?? []).length} skills</span>
                </div>

                <div className="relative mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                  <Link
                    to="/company/jobs/$id/applicants"
                    params={{ id: j.id }}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-navy-foreground transition-colors hover:bg-[color:var(--accent)]/20 hover:text-[color:var(--accent)] active:scale-95"
                  >
                    <Users className="h-3 w-3" /> {count}
                  </Link>
                  <div className="flex gap-1">
                    <button
                      onClick={() => toggle(j.id, j.status)}
                      title={open ? "Close" : "Reopen"}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full text-navy-muted transition-colors hover:bg-white/10 hover:text-navy-foreground active:scale-90"
                    >
                      <Power className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => remove(j.id)}
                      title="Delete"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full text-destructive/70 transition-colors hover:bg-destructive/10 hover:text-destructive active:scale-90"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>

      <Outlet />
    </AppShell>
  );
}
