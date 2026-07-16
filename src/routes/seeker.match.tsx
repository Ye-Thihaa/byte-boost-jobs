import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";
import { matchSkills } from "@/lib/matching";
import { toast } from "sonner";
import { MapPin, Briefcase } from "lucide-react";

export const Route = createFileRoute("/seeker/match")({ component: Page });

function Page() {
  const { ready } = useRequireRole("job_seeker");
  const qc = useQueryClient();

  const { data: cv } = useQuery({
    queryKey: ["my-cv"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("cvs").select("*").eq("user_id", u.user!.id).maybeSingle();
      return data;
    },
  });

  const { data: jobs } = useQuery({
    queryKey: ["open-jobs"], enabled: ready,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jobs")
        .select("*, companies(name)")
        .eq("status", "open")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: myApps } = useQuery({
    queryKey: ["my-apps"], enabled: ready,
    queryFn: async () => {
      const { data } = await supabase.from("applications").select("job_id");
      return new Set((data ?? []).map((a) => a.job_id));
    },
  });

  const apply = async (jobId: string) => {
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("applications").insert({ job_id: jobId, seeker_id: u.user!.id });
    if (error) return toast.error(error.message);
    toast.success("application submitted");
    qc.invalidateQueries({ queryKey: ["my-apps"] });
  };

  if (!ready) return null;

  const candidateStack = cv?.tech_stack ?? [];
  const ranked = (jobs ?? [])
    .map((j) => ({ job: j, m: matchSkills(candidateStack, j.tech_stack ?? []) }))
    .sort((a, b) => b.m.score - a.m.score);

  return (
    <AppShell role="job_seeker">
      <div className="mb-6">
        <h1 className="font-mono text-lg font-semibold">~/match</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          jobs ranked by <code className="text-[color:var(--link)]">match_score(cv.tech_stack, job.tech_stack)</code>
          {!cv && <span className="ml-2 text-destructive">// warn: no CV. fill your profile.</span>}
        </p>
      </div>

      <div className="grid gap-4">
        {ranked.length === 0 && <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">// no open jobs</div>}
        {ranked.map(({ job, m }) => {
          const applied = myApps?.has(job.id);
          return (
            <div key={job.id} className="rounded-md border border-border bg-card p-4">
              <div className="grid gap-4 md:grid-cols-[1fr_260px]">
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <h3 className="font-mono text-base font-semibold">{job.title}</h3>
                    <span className="rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">{job.seniority}</span>
                  </div>
                  <div className="mb-3 flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{(job.companies as { name: string } | null)?.name ?? "—"}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location ?? "—"} · {job.work_mode}</span>
                    {job.salary_min && <span>${job.salary_min.toLocaleString()}{job.salary_max ? `–$${job.salary_max.toLocaleString()}` : "+"}</span>}
                  </div>
                  <p className="line-clamp-3 text-sm text-muted-foreground">{job.description}</p>
                  <div className="mt-3">
                    <button
                      onClick={() => apply(job.id)}
                      disabled={!!applied}
                      className={`rounded-sm border px-3 py-1.5 font-mono text-xs ${
                        applied
                          ? "border-border text-muted-foreground"
                          : "border-[color:var(--success)] bg-[color:var(--success)]/10 text-[color:var(--success)] hover:bg-[color:var(--success)]/20"
                      }`}
                    >
                      {applied ? "// already applied" : "$ apply"}
                    </button>
                  </div>
                </div>
                <div className="rounded-sm border border-border bg-background p-3">
                  <SkillDiff candidate={candidateStack} required={job.tech_stack ?? []} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
