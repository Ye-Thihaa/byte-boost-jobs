import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";

export const Route = createFileRoute("/company/find")({ component: Page });

function Page() {
  const { ready } = useRequireRole("company");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const { data: myJobs } = useQuery({
    queryKey: ["my-jobs-simple"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("jobs")
        .select("id, title, tech_stack, embedding")
        .eq("posted_by", u.user!.id)
        .eq("status", "open");
      if (error) throw error;
      return data;
    },
  });

  const selectedJob = myJobs?.find((j) => j.id === selectedJobId);

  const { data: matches, isLoading: matching } = useQuery({
    queryKey: ["match-cvs", selectedJobId],
    enabled: ready && !!selectedJob?.embedding,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("match_cvs", {
        query_embedding: selectedJob!.embedding!,
        match_count: 10,
      });
      if (error) throw error;
      return data;
    },
  });

  if (!ready) return null;

  return (
    <AppShell role="company">
      <h1 className="mb-1 font-mono text-lg font-semibold">~/find</h1>
      <p className="mb-4 font-mono text-xs text-muted-foreground">// available candidates ranked by fit for a job</p>

      <div className="mb-6">
        <label className="mb-1.5 block font-mono text-xs text-muted-foreground">select a job:</label>
        <select
          value={selectedJobId ?? ""}
          onChange={(e) => setSelectedJobId(e.target.value || null)}
          className="w-full max-w-md rounded-sm border border-input bg-background px-3 py-2 font-mono text-sm"
        >
          <option value="">— choose a job posting —</option>
          {(myJobs ?? []).map((j) => (
            <option key={j.id} value={j.id}>{j.title}</option>
          ))}
        </select>
      </div>

      {selectedJob && !selectedJob.embedding && (
        <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">
          // this job is still being processed. check back in a moment.
        </div>
      )}

      {matching && <div className="font-mono text-sm text-muted-foreground">// computing matches...</div>}

      <div className="grid gap-3">
        {(matches ?? []).map((c: any) => (
          <div key={c.user_id} className="rounded-md border border-border bg-card p-4">
            <div className="grid gap-4 md:grid-cols-[1fr_260px]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-base font-semibold">{c.full_name}</span>
                  <span className="rounded-sm bg-[color:var(--success)]/20 px-1.5 py-0.5 font-mono text-[10px] text-[color:var(--success)]">
                    {Math.round(c.similarity * 100)}% match
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-muted-foreground">
                  {c.years_experience}y experience
                </div>
              </div>
              <div className="rounded-sm border border-border bg-background p-3">
                <SkillDiff candidate={c.tech_stack ?? []} required={selectedJob?.tech_stack ?? []} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}