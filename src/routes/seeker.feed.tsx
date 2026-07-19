import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { combinedMatchScore } from "@/lib/matching";
import { toast } from "sonner";
import { Sparkles, MapPin, Briefcase, DollarSign, Send, Laptop } from "lucide-react";

export const Route = createFileRoute("/seeker/feed")({ component: Page });

function JobCard({ job, cvTechStack, applied, onApply, applying }: {
  job: any;
  cvTechStack: string[];
  applied: boolean;
  onApply: () => void;
  applying: boolean;
}) {
  const required: string[] = job.tech_stack ?? [];
  const cand = new Set(cvTechStack.map((s) => s.toLowerCase()));
  const matched = required.filter((s) => cand.has(s.toLowerCase()));
  const missing = required.filter((s) => !cand.has(s.toLowerCase()));
  const score = job.similarity != null ? combinedMatchScore(job.similarity, cvTechStack, required) : null;

  return (
    <div className="glass-panel rounded-2xl p-5 shadow-[0_0_40px_rgba(255,43,43,0.08)] transition-shadow hover:shadow-[0_0_50px_rgba(255,43,43,0.18)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-foreground">{job.title}</h3>
            {score != null && (
              <span className="rounded-full bg-[color:var(--primary)]/15 px-2.5 py-0.5 text-xs font-bold text-[color:var(--accent)]">
                {score}% match
              </span>
            )}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">{job.companies?.name ?? "—"}</div>
        </div>
        <button
          onClick={onApply}
          disabled={applied || applying}
          className={`glow-crimson inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
            applied
              ? "cursor-default bg-white/10 text-muted-foreground"
              : "bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] text-[color:var(--primary-foreground)] hover:-translate-y-0.5"
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          {applied ? "Applied" : applying ? "Applying..." : "Apply"}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {job.location ?? "—"} · {job.work_mode}</span>
        <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" /> {job.seniority}</span>
        {(job.salary_min || job.salary_max) && (
          <span className="flex items-center gap-1">
            <DollarSign className="h-3 w-3" />
            {job.salary_min ? `$${job.salary_min.toLocaleString()}` : "—"}
            {job.salary_max ? ` – $${job.salary_max.toLocaleString()}` : ""}
          </span>
        )}
      </div>

      {job.description && (
        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{job.description}</p>
      )}

      {required.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px]">
          {matched.map((s) => <span key={"m" + s} className="skill-add">+{s}</span>)}
          {missing.map((s) => <span key={"x" + s} className="skill-remove">-{s}</span>)}
        </div>
      )}
    </div>
  );
}

function Page() {
  const { ready } = useRequireRole("job_seeker");
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: cv } = useQuery({
    queryKey: ["my-cv"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase.from("cvs").select("*").eq("user_id", u.user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: jobs, isLoading } = useQuery({
    queryKey: ["all-open-jobs"], enabled: ready,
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

  // Optional: pull similarity scores if the CV has an embedding, so cards can
  // show an "AI match %" badge — falls back gracefully to no score otherwise.
  const { data: matchScores } = useQuery({
    queryKey: ["feed-match-scores", cv?.id],
    enabled: ready && !!cv?.embedding,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("match_jobs", {
        query_embedding: cv!.embedding!,
        match_count: 50,
      });
      if (error) throw error;
      const map = new Map<string, number>();
      (data ?? []).forEach((m: any) => map.set(m.id, m.similarity));
      return map;
    },
  });

  const { data: appliedJobIds } = useQuery({
    queryKey: ["my-applied-job-ids"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase.from("applications").select("job_id").eq("seeker_id", u.user!.id);
      if (error) throw error;
      return new Set((data ?? []).map((a) => a.job_id));
    },
  });

  const handleApply = async (jobId: string) => {
    setApplyingId(jobId);
    try {
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("applications").insert({
        job_id: jobId, seeker_id: u.user!.id, status: "applied",
      });
      if (error) {
        if (error.code === "23505") toast.info("You've already applied to this job.");
        else toast.error(error.message);
      } else {
        toast.success("Application submitted!");
        // Without this, the feed's "Applied" button state and the
        // /seeker/applications list both keep serving stale cached data
        // until a full page reload. Refetch everything that depends on
        // this seeker's application rows.
        queryClient.invalidateQueries({ queryKey: ["my-applied-job-ids"] });
        queryClient.invalidateQueries({ queryKey: ["applications-mine"] });
      }
    } finally {
      setApplyingId(null);
    }
  };

  if (!ready) return null;

  const jobsWithScores = (jobs ?? []).map((j) => ({
    ...j,
    similarity: matchScores?.get(j.id) ?? null,
  }));

  return (
    <AppShell role="job_seeker">
      <span className="glass-panel inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-[color:var(--accent)]">
        <Laptop className="h-3 w-3" /> Open Roles
      </span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-navy-foreground sm:text-4xl">
        The Feed
      </h1>
      <p className="mt-2 max-w-lg text-navy-muted">
        Every open role, ranked against your CV where possible. Apply directly from here.
      </p>

      <div className="mt-10 space-y-4">
        {isLoading && (
          <div className="glass-panel rounded-2xl p-6 text-center text-sm text-muted-foreground">Loading roles...</div>
        )}

        {!isLoading && jobsWithScores.length === 0 && (
          <div className="glass-panel rounded-2xl p-6 text-center text-sm text-muted-foreground">No open roles right now — check back soon.</div>
        )}

        {jobsWithScores
          .sort((a, b) => (b.similarity ?? -1) - (a.similarity ?? -1))
          .map((job) => (
            <JobCard
              key={job.id}
              job={job}
              cvTechStack={cv?.tech_stack ?? []}
              applied={appliedJobIds?.has(job.id) ?? false}
              applying={applyingId === job.id}
              onApply={() => handleApply(job.id)}
            />
          ))}
      </div>
    </AppShell>
  );
}