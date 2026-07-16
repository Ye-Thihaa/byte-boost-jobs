import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";
import { matchSkills } from "@/lib/matching";

export const Route = createFileRoute("/company/find")({ component: Page });

function Page() {
  const { ready } = useRequireRole("company");
  const [jobId, setJobId] = useState<string>("");

  const { data: myJobs } = useQuery({
    queryKey: ["my-jobs-simple"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("jobs").select("id, title, tech_stack").eq("posted_by", u.user!.id).eq("status", "open");
      return data ?? [];
    },
  });

  const { data: seekers } = useQuery({
    queryKey: ["available-seekers"], enabled: ready,
    queryFn: async () => {
      const { data, error } = await supabase.from("cvs").select("*").eq("available_for_work", true);
      if (error) throw error;
      return data;
    },
  });

  if (!ready) return null;

  const selectedJob = myJobs?.find((j) => j.id === jobId);
  const required = selectedJob?.tech_stack ?? [];
  const ranked = (seekers ?? [])
    .map((s) => ({ s, m: matchSkills(s.tech_stack ?? [], required) }))
    .sort((a, b) => b.m.score - a.m.score);

  return (
    <AppShell role="company">
      <h1 className="mb-1 font-mono text-lg font-semibold">~/find_available_employees</h1>
      <p className="mb-4 font-mono text-xs text-muted-foreground">
        devs with <code className="text-[color:var(--success)]">available_for_work = true</code>, ranked against a selected posting.
      </p>

      <div className="mb-6 flex items-center gap-2 rounded-md border border-border bg-card p-3 font-mono text-xs">
        <span className="text-muted-foreground">match_against:</span>
        <select value={jobId} onChange={(e) => setJobId(e.target.value)}
          className="rounded-sm border border-input bg-background px-2 py-1">
          <option value="">(no job selected — list only)</option>
          {(myJobs ?? []).map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
        {selectedJob && (
          <span className="text-muted-foreground">— required: {(required as string[]).join(", ") || "—"}</span>
        )}
      </div>

      <div className="grid gap-3">
        {ranked.length === 0 && <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">// no available candidates</div>}
        {ranked.map(({ s }) => (
          <div key={s.id} className="rounded-md border border-border bg-card p-4">
            <div className="grid gap-4 md:grid-cols-[1fr_260px]">
              <div>
                <div className="flex items-center gap-2 font-mono text-sm font-semibold">
                  {s.full_name}
                  <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--success)]" title="available" />
                </div>
                <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                  {s.primary_role ?? "—"} · {s.location ?? "—"} · {s.years_experience}y
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {(s.tech_stack ?? []).slice(0, 12).map((t) => (
                    <span key={t} className="rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-[10px]">{t}</span>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-3 font-mono text-[10px]">
                  {s.github_url && <a href={s.github_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">github↗</a>}
                  {s.portfolio_url && <a href={s.portfolio_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">portfolio↗</a>}
                  {s.linkedin_url && <a href={s.linkedin_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">linkedin↗</a>}
                </div>
              </div>
              {selectedJob && (
                <div className="rounded-sm border border-border bg-background p-3">
                  <SkillDiff candidate={s.tech_stack ?? []} required={required as string[]} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
