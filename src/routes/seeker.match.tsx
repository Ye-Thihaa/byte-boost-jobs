import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { combinedMatchScore } from "@/lib/matching";
import { ArrowRight, Check, Sparkles } from "lucide-react";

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

  // Candidate skills now live in skills_technical (generic profile schema) —
  // the old tech_stack column on cvs was dropped once profession-specific
  // profiles rolled out. job.tech_stack is untouched: job postings are still
  // developer-shaped for now, so matching only makes sense against a
  // candidate's technical skill list.
  const candidateSkills = cv?.skills_technical ?? [];

  const ranked = (matches ?? [])
    .map((job: any) => ({
      ...job,
      combined: combinedMatchScore(job.similarity, candidateSkills, job.tech_stack ?? []),
    }))
    .sort((a: any, b: any) => b.combined - a.combined);

  return (
    <AppShell role="job_seeker">
      <div className="mb-6">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-[color:var(--accent)]">Matches</span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">Ranked For You</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sorted by AI similarity + skill overlap with your profile.</p>
      </div>

      {!cv && (
        <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No CV found. <Link to="/seeker/profile" className="text-[color:var(--link)] underline">Complete your profile</Link> first.
        </div>
      )}

      {cv && !cv.embedding && (
        <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Your CV is still being processed. Check back in a moment.
        </div>
      )}

      {cv && candidateSkills.length === 0 && (
        <div className="mb-4 rounded-2xl border border-dashed border-border bg-card/40 p-4 text-sm text-muted-foreground">
          Job matching here currently compares against technical skills, and your profile doesn't have any listed yet.
          <Link to="/seeker/profile" className="ml-1 text-[color:var(--link)] underline">Add some to your profile</Link> for better matches.
        </div>
      )}

      {matching && <div className="text-sm text-muted-foreground">Computing matches…</div>}

      <div className="grid gap-4 sm:grid-cols-2">
        {ranked.map((job: any) => {
          const alreadyApplied = appliedJobIds?.has(job.id);
          const tier = job.combined >= 80 ? "Top match" : job.combined >= 60 ? "Good match" : "Fair match";

          return (
            <div key={job.id} className="relative rounded-xl border border-border bg-card pt-3">
              {/* corner tag, like a folder tab, echoing the reference cards */}
              <span className="absolute -top-2.5 left-3 rounded-md border border-border bg-card px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[color:var(--accent)]">
                {tier}
              </span>

              <div className="flex min-h-[84px] items-center justify-center px-4 py-6 text-center">
                <div>
                  <div className="text-base font-bold leading-snug text-foreground">{job.title}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{job.seniority || "—"}</div>
                </div>
              </div>

              <div className="flex items-stretch border-t border-border">
                <div className="grid flex-1 grid-cols-2 divide-x divide-y divide-border">
                  <StatCell value={`${job.combined}%`} label="AI match" accent />
                  <StatCell value={String((job.tech_stack ?? []).length)} label="Skills required" />
                  <StatCell value={`${Math.round((job.similarity ?? 0) * 100)}%`} label="Semantic fit" />
                  <StatCell value={alreadyApplied ? "Applied" : "Open"} label="Status" success={alreadyApplied} />
                </div>
                <button
                  onClick={() => handleApply(job.id)}
                  disabled={alreadyApplied || applyingId === job.id}
                  title={alreadyApplied ? "Already applied" : "Apply"}
                  className={`flex w-14 flex-shrink-0 items-center justify-center border-l border-border transition-colors disabled:cursor-default ${
                    alreadyApplied
                      ? "bg-[color:var(--success)]/10 text-[color:var(--success)]"
                      : "text-[color:var(--accent)] hover:bg-[color:var(--accent)]/10"
                  }`}
                >
                  {alreadyApplied ? (
                    <Check className="h-4 w-4" />
                  ) : applyingId === job.id ? (
                    <Sparkles className="h-4 w-4 animate-pulse" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}

function StatCell({ value, label, accent, success }: { value: string; label: string; accent?: boolean; success?: boolean }) {
  return (
    <div className="px-3 py-2.5">
      <div
        className={`text-sm font-bold ${
          success ? "text-[color:var(--success)]" : accent ? "text-[color:var(--accent)]" : "text-foreground"
        }`}
      >
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
    </div>
  );
}