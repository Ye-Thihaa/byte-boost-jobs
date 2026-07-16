import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/company/jobs/$id/applicants")({ component: Page });

const STATUSES = ["applied", "viewed", "shortlisted", "rejected"] as const;

function Page() {
  const { ready } = useRequireRole("company");
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const { data: job } = useQuery({
    queryKey: ["job", id], enabled: ready,
    queryFn: async () => {
      const { data, error } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: apps } = useQuery({
    queryKey: ["applicants", id], enabled: ready,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select("*, cvs:cvs!inner(*)")
        .eq("job_id", id);
      // cvs join needs manual approach because applications.seeker_id -> auth.users, not cvs
      if (error) {
        // fallback: fetch apps + separate cvs
        const { data: raw } = await supabase.from("applications").select("*").eq("job_id", id).order("created_at", { ascending: false });
        if (!raw?.length) return [];
        const ids = raw.map((a) => a.seeker_id);
        const { data: cvs } = await supabase.from("cvs").select("*").in("user_id", ids);
        const byUser = new Map((cvs ?? []).map((c) => [c.user_id, c]));
        return raw.map((a) => ({ ...a, cv: byUser.get(a.seeker_id) ?? null }));
      }
      return data;
    },
  });

  const setStatus = async (appId: string, status: string) => {
    const { error } = await supabase.from("applications").update({ status: status as typeof STATUSES[number] }).eq("id", appId);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["applicants", id] });
  };

  if (!ready) return null;
  const required = job?.tech_stack ?? [];

  return (
    <AppShell role="company">
      <Link to="/company/jobs" className="mb-3 inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> back
      </Link>
      <h1 className="mb-1 font-mono text-lg font-semibold">~/applicants <span className="text-muted-foreground">// {job?.title}</span></h1>
      <p className="mb-6 font-mono text-xs text-muted-foreground">required: {required.join(", ") || "—"}</p>

      <div className="grid gap-3">
        {(apps ?? []).length === 0 && <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">// no applicants yet</div>}
        {(apps ?? []).map((a) => {
          const cv = ("cv" in a ? a.cv : (a as { cvs: unknown }).cvs) as { full_name?: string; primary_role?: string; location?: string; years_experience?: number; tech_stack?: string[]; github_url?: string; portfolio_url?: string; linkedin_url?: string } | null;
          return (
            <div key={a.id} className="rounded-md border border-border bg-card p-4">
              <div className="grid gap-4 md:grid-cols-[1fr_260px]">
                <div>
                  <div className="font-mono text-sm font-semibold">{cv?.full_name ?? "(no cv)"}</div>
                  <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {cv?.primary_role ?? "—"} · {cv?.location ?? "—"} · {cv?.years_experience ?? 0}y
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 font-mono text-[10px] text-muted-foreground">
                    {cv?.github_url && <a href={cv.github_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">github↗</a>}
                    {cv?.portfolio_url && <a href={cv.portfolio_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">portfolio↗</a>}
                    {cv?.linkedin_url && <a href={cv.linkedin_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">linkedin↗</a>}
                  </div>
                  <div className="mt-3 flex items-center gap-2 font-mono text-xs">
                    <span className="text-muted-foreground">status:</span>
                    <select value={a.status} onChange={(e) => setStatus(a.id, e.target.value)}
                      className="rounded-sm border border-input bg-background px-2 py-1 text-xs">
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="rounded-sm border border-border bg-background p-3">
                  <SkillDiff candidate={cv?.tech_stack ?? []} required={required} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
