import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";
import { combinedMatchScore } from "@/lib/matching";

export const Route = createFileRoute("/seeker/match")({ component: Page });

function Page() {
  const { ready } = useRequireRole("job_seeker");
  const qc = useQueryClient();
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const { data: cv } = useQuery({
    queryKey: ["my-cv"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("cvs")
        .select("*")
        .eq("user_id", u.user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: matches, isLoading: matching } = useQuery({
    queryKey: ["match-jobs", cv?.id],
    enabled: ready && !!cv?.embedding,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("match_jobs", {
        query_embedding: cv!.embedding!,
        match_count: 10,
      });
      if (error) throw error;
      return data;
    },
  });

  // Track which of these jobs the seeker has already applied to, so the button
  // can show "applied" instead of re-triggering an insert.
  const { data: appliedJobIds } = useQuery({
    queryKey: ["my-applied-job-ids"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("applications")
        .select("job_id")
        .eq("seeker_id", u.user!.id);
      if (error) throw error;
      return new Set((data ?? []).map((a) => a.job_id));
    },
  });

  const handleApply = async (jobId: string) => {
    setApplyingId(jobId);
    try {
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("applications").insert({
        job_id: jobId,
        seeker_id: u.user!.id,
        status: "applied",
      });
      if (error) {
        // Unique constraint (job_id, seeker_id) — already applied, not a real error
        if (error.code === "23505") {
          toast.info("You've already applied to this job.");
        } else {
          toast.error(error.message);
        }
      } else {
        toast.success("Application submitted!");
        qc.invalidateQueries({ queryKey: ["my-applied-job-ids"] });
      }
    } finally {
      setApplyingId(null);
    }
  };

  if (!ready) return null;

  const ranked = (matches ?? [])
    .map((job: any) => ({
      ...job,
      combined: combinedMatchScore(job.similarity, cv?.tech_stack ?? [], job.tech_stack ?? []),
    }))
    .sort((a: any, b: any) => b.combined - a.combined);

  return (
    <AppShell role="job_seeker">
      <h1 className="mb-1 font-mono text-lg font-semibold">~/match</h1>
      <p className="mb-6 font-mono text-xs text-muted-foreground">
        // ranked by AI similarity + skill overlap
      </p>

      {!cv && (
        <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">
          // no CV found. <Link to="/seeker/profile" className="text-[color:var(--link)] underline">complete your profile</Link> first.
        </div>
      )}

      {cv && !cv.embedding && (
        <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">
          // your CV is still being processed. check back in a moment.
        </div>
      )}

      {matching && <div className="font-mono text-sm text-muted-foreground">// computing matches...</div>}

      <div className="grid gap-3">
        {ranked.map((job: any) => {
          const alreadyApplied = appliedJobIds?.has(job.id);
          return (
            <div key={job.id} className="rounded-md border border-border bg-card p-4">
              <div className="grid gap-4 md:grid-cols-[1fr_260px]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-semibold">{job.title}</span>
                    <span className="rounded-sm bg-[color:var(--success)]/20 px-1.5 py-0.5 font-mono text-[10px] text-[color:var(--success)]">
                      AI match: {job.combined}%
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xs text-muted-foreground">
                    {job.seniority} · {(job.tech_stack ?? []).length} skills required
                  </div>
                  <button
                    onClick={() => handleApply(job.id)}
                    disabled={alreadyApplied || applyingId === job.id}
                    className={`mt-3 rounded-sm border px-3 py-1.5 font-mono text-xs disabled:opacity-50 ${
                      alreadyApplied
                        ? "border-border text-muted-foreground"
                        : "border-[color:var(--success)] text-[color:var(--success)] hover:bg-[color:var(--success)]/10"
                    }`}
                  >
                    {alreadyApplied ? "✓ applied" : applyingId === job.id ? "applying..." : "$ apply"}
                  </button>
                </div>
                <div className="rounded-sm border border-border bg-background p-3">
                  <SkillDiff candidate={cv?.tech_stack ?? []} required={job.tech_stack ?? []} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}