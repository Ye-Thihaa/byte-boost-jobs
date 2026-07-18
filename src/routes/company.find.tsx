import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";
import { combinedMatchScore } from "@/lib/matching";
import { Mail, Github, Globe, Linkedin, ShieldCheck, ShieldQuestion, X, Search, Sparkles, Inbox } from "lucide-react";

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
      <div className="mb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-[color:var(--accent)]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent)]">
          <Search className="h-3 w-3" /> Candidate Matching
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Find Candidates</h1>
        <p className="mt-1 text-sm text-muted-foreground">Ranked by AI similarity and skill overlap against your open roles.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* ── Sidebar: job picker + learnings ── */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-navy-border bg-card p-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">Job posting</label>
            <select
              value={selectedJobId ?? ""}
              onChange={(e) => setSelectedJobId(e.target.value || null)}
              className="w-full rounded-xl border border-navy-border bg-background/40 px-3 py-2.5 text-sm text-foreground focus:border-[color:var(--accent)]/60 focus:outline-none"
            >
              <option value="">— choose a role —</option>
              {(myJobs ?? []).map((j) => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>

            {selectedJob && (
              <div className="mt-3 flex items-baseline justify-between border-t border-white/10 pt-3 text-xs text-muted-foreground">
                <span>Candidates found</span>
                <span className="text-sm font-bold text-foreground">{ranked.length}</span>
              </div>
            )}
          </div>

          {jobNotes && (
            <div className="mt-4 rounded-2xl border border-[color:var(--accent)]/25 bg-[color:var(--accent)]/5 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent)]">
                <Sparkles className="h-3 w-3" /> AI learnings
              </div>
              <div className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{jobNotes}</div>
            </div>
          )}
        </div>

        {/* ── Results ── */}
        <div>
          {!selectedJobId && (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="Pick a role to see matches"
              body="Choose one of your open postings from the left to rank candidates against it."
            />
          )}

          {selectedJob && !selectedJob.embedding && (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="Still processing this posting"
              body="Give it a moment — matches will appear here once the role finishes indexing."
            />
          )}

          {matching && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[color:var(--accent)]/30 border-t-[color:var(--accent)]" />
              Computing matches…
            </div>
          )}

          {selectedJob?.embedding && !matching && ranked.length === 0 && (
            <EmptyState
              icon={<Inbox className="h-5 w-5" />}
              title="No candidates left to show"
              body="Everyone in range has been marked not a fit, or nobody matches this role yet."
            />
          )}

          <div className="grid gap-4">
            {ranked.map((c: any, i: number) => {
              const candidateVerification = (verificationRows ?? []).filter((v: any) => v.candidate_id === c.user_id);
              const hasVerification = candidateVerification.length > 0;
              const verifiedCount = candidateVerification.filter((v: any) => v.status === "verified").length;
              const unsupportedCount = candidateVerification.filter((v: any) => v.status === "unsupported_claim").length;

              return (
                <CandidateCard
                  key={c.user_id}
                  rank={i + 1}
                  candidate={c}
                  requiredStack={selectedJob?.tech_stack ?? []}
                  hasVerification={hasVerification}
                  verifiedCount={verifiedCount}
                  unsupportedCount={unsupportedCount}
                  rejecting={rejectingId === c.user_id}
                  onNotAFit={() => handleNotAFit(c.user_id)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function EmptyState({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-navy-border bg-card/40 px-6 py-14 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--accent)]/10 text-[color:var(--accent)]">
        {icon}
      </span>
      <div className="text-sm font-semibold text-foreground">{title}</div>
      <div className="max-w-xs text-xs text-muted-foreground">{body}</div>
    </div>
  );
}

function MatchRing({ percent }: { percent: number }) {
  const size = 56;
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, percent)) / 100) * c;
  return (
    <div className="relative flex h-14 w-14 flex-shrink-0 items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-white/10" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="url(#matchGradient)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id="matchGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF3B3B" />
            <stop offset="100%" stopColor="var(--primary)" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute text-xs font-bold text-foreground">{percent}%</span>
    </div>
  );
}

function CandidateCard({
  rank,
  candidate: c,
  requiredStack,
  hasVerification,
  verifiedCount,
  unsupportedCount,
  rejecting,
  onNotAFit,
}: {
  rank: number;
  candidate: any;
  requiredStack: string[];
  hasVerification: boolean;
  verifiedCount: number;
  unsupportedCount: number;
  rejecting: boolean;
  onNotAFit: () => void;
}) {
  return (
    <div className="group relative rounded-2xl border border-navy-border bg-card p-5 transition-all hover:border-[color:var(--accent)]/30 hover:shadow-[0_0_30px_rgba(255,43,43,0.08)] sm:p-6">
      <span className="absolute left-5 top-5 text-[11px] font-bold tabular-nums text-navy-muted/50 sm:left-6 sm:top-6">
        {String(rank).padStart(2, "0")}
      </span>

      <button
        onClick={onNotAFit}
        disabled={rejecting}
        title="Not a fit"
        className="absolute right-5 top-5 flex h-7 w-7 items-center justify-center rounded-full text-navy-muted/60 transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50 sm:right-6 sm:top-6"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="grid gap-5 pl-7 pr-8 md:grid-cols-[1fr_280px] md:pl-8">
        <div>
          <div className="flex items-center gap-3">
            <MatchRing percent={c.combined} />
            <div>
              <div className="text-base font-semibold text-foreground">{c.full_name}</div>
              <div className="text-xs text-muted-foreground">{c.years_experience}y experience</div>
            </div>
          </div>

          <div className="mt-3">
            {hasVerification ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--link)]/15 px-2.5 py-1 text-xs font-medium text-[color:var(--link)]">
                <ShieldCheck className="h-3 w-3" />
                {verifiedCount} verified{unsupportedCount > 0 ? `, ${unsupportedCount} unconfirmed` : ""}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                <ShieldQuestion className="h-3 w-3" />
                GitHub unverified
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {c.email && <IconLink href={`mailto:${c.email}?subject=Interested in connecting`} label="Email" icon={<Mail className="h-3.5 w-3.5" />} />}
            {c.github_url && <IconLink href={c.github_url} label="GitHub" icon={<Github className="h-3.5 w-3.5" />} />}
            {c.portfolio_url && <IconLink href={c.portfolio_url} label="Portfolio" icon={<Globe className="h-3.5 w-3.5" />} />}
            {c.linkedin_url && <IconLink href={c.linkedin_url} label="LinkedIn" icon={<Linkedin className="h-3.5 w-3.5" />} />}
          </div>
        </div>

        <div className="rounded-xl border border-navy-border bg-background/40 p-4">
          <SkillDiff candidate={c.tech_stack ?? []} required={requiredStack} />
        </div>
      </div>
    </div>
  );
}

function IconLink({ href, label, icon }: { href: string; label: string; icon: React.ReactNode }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      title={label}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className="inline-flex items-center gap-1.5 rounded-full border border-navy-border px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-[color:var(--link)]/50 hover:text-[color:var(--link)]"
    >
      {icon} {label}
    </a>
  );
}