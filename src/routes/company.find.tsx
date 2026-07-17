import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";
import { combinedMatchScore } from "@/lib/matching";

export const Route = createFileRoute("/company/find")({ component: Page });

const REJECT_WEBHOOK = "https://apocalyps333.app.n8n.cloud/webhook/match-feedback";

function Page() {
  const { ready } = useRequireRole("company");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [rejectedIds, setRejectedIds] = useState<Set<string>>(new Set());
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const qc = useQueryClient();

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
      const { data, error } = await supabase.rpc("match_cvs" as any, {
        query_embedding: selectedJob!.embedding,
        match_count: 10,
      });
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: jobNotes } = useQuery({
    queryKey: ["job-ranking-notes", selectedJobId],
    enabled: !!selectedJobId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("jobs" as any)
        .select("ranking_notes")
        .eq("id", selectedJobId!)
        .maybeSingle();
      if (error) throw error;
      return (data as any)?.ranking_notes ?? null;
    },
  });

  // GitHub verification status for every candidate currently shown in the match list.
  // Deduped to the most recent skill_comparison row per (candidate, skill), since
  // re-running verification leaves older rows behind otherwise.
  const candidateIds = (matches ?? []).map((c: any) => c.user_id);
  const { data: verificationRows } = useQuery({
    queryKey: ["find-verification", selectedJobId, candidateIds.join(",")],
    enabled: ready && candidateIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("skill_comparison" as any)
        .select("*")
        .in("candidate_id", candidateIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const seen = new Set<string>();
      return ((data as any[]) ?? []).filter((r) => {
        const key = `${r.candidate_id}:${r.skill}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },
  });

  const handleNotAFit = async (candidateUserId: string) => {
    if (!selectedJobId) return;
    setRejectingId(candidateUserId);
    try {
      const res = await fetch(REJECT_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job_id: selectedJobId, candidate_user_id: candidateUserId }),
      });
      const result = await res.json();
      if (result.success) {
        setRejectedIds((prev) => new Set(prev).add(candidateUserId));
        toast.success("Feedback recorded — future rankings for this job will account for this.");
        qc.invalidateQueries({ queryKey: ["job-ranking-notes", selectedJobId] });
      } else {
        toast.error(result.error ?? "Something went wrong");
      }
    } catch (err) {
      toast.error("Failed to record feedback");
      console.error(err);
    } finally {
      setRejectingId(null);
    }
  };

  if (!ready) return null;

  const ranked = (matches ?? [])
    .filter((c: any) => !rejectedIds.has(c.user_id))
    .map((c: any) => ({
      ...c,
      combined: combinedMatchScore(c.similarity, c.tech_stack ?? [], selectedJob?.tech_stack ?? []),
    }))
    .sort((a: any, b: any) => b.combined - a.combined);

  return (
    <AppShell role="company">
      <h1 className="mb-1 font-mono text-lg font-semibold">~/find</h1>
      <p className="mb-4 font-mono text-xs text-muted-foreground">// available candidates ranked by AI similarity + skill overlap</p>

      <div className="mb-4">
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

      {jobNotes && (
        <div className="mb-6 rounded-md border border-[color:var(--link)]/30 bg-[color:var(--link)]/5 p-3 font-mono text-xs">
          <div className="mb-2 text-[color:var(--link)]">// AI learnings for this posting:</div>
          <div className="whitespace-pre-wrap text-muted-foreground">{jobNotes}</div>
        </div>
      )}

      {selectedJob && !selectedJob.embedding && (
        <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">
          // this job is still being processed. check back in a moment.
        </div>
      )}

      {matching && <div className="font-mono text-sm text-muted-foreground">// computing matches...</div>}

      <div className="grid gap-3">
        {ranked.map((c: any) => {
          const candidateVerification = (verificationRows ?? []).filter((v: any) => v.candidate_id === c.user_id);
          const hasVerification = candidateVerification.length > 0;
          const verifiedCount = candidateVerification.filter((v: any) => v.status === "verified").length;
          const unsupportedCount = candidateVerification.filter((v: any) => v.status === "unsupported_claim").length;

          return (
            <div key={c.user_id} className="rounded-md border border-border bg-card p-4">
              <div className="grid gap-4 md:grid-cols-[1fr_260px]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-semibold">{c.full_name}</span>
                    <span className="rounded-sm bg-[color:var(--success)]/20 px-1.5 py-0.5 font-mono text-[10px] text-[color:var(--success)]">
                      AI match: {c.combined}%
                    </span>
                    {hasVerification ? (
                      <span className="rounded-sm bg-[color:var(--link)]/15 px-1.5 py-0.5 font-mono text-[10px] text-[color:var(--link)]">
                        ✓ {verifiedCount} verified{unsupportedCount > 0 ? `, ${unsupportedCount} unconfirmed` : ""}
                      </span>
                    ) : (
                      <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        github unverified
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-mono text-xs text-muted-foreground">
                    {c.years_experience}y experience
                  </div>

                  <div className="mt-2 flex flex-wrap gap-2 font-mono text-[10px] text-muted-foreground">
                    {c.email && (
                      <a href={`mailto:${c.email}?subject=Interested in connecting`}
                         className="text-[color:var(--link)] hover:underline">contact via email↗</a>
                    )}
                    {c.github_url && (
                      <a href={c.github_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">github↗</a>
                    )}
                    {c.portfolio_url && (
                      <a href={c.portfolio_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">portfolio↗</a>
                    )}
                    {c.linkedin_url && (
                      <a href={c.linkedin_url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">linkedin↗</a>
                    )}
                  </div>

                  <button
                    onClick={() => handleNotAFit(c.user_id)}
                    disabled={rejectingId === c.user_id}
                    className="mt-3 rounded-sm border border-destructive/50 px-2 py-1 font-mono text-xs text-destructive hover:bg-destructive/10 disabled:opacity-50"
                  >
                    {rejectingId === c.user_id ? "recording..." : "not a fit"}
                  </button>
                </div>
                <div className="rounded-sm border border-border bg-background p-3">
                  <SkillDiff candidate={c.tech_stack ?? []} required={selectedJob?.tech_stack ?? []} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}