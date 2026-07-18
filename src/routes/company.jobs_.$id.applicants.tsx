import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";
import { toast } from "sonner";
import { ArrowLeft, ShieldCheck, Sparkles, CalendarClock } from "lucide-react";

export const Route = createFileRoute("/company/jobs_/$id/applicants")({ component: Page });

const STATUSES = ["applied", "viewed", "shortlisted", "rejected"] as const;
const SCHEDULE_WEBHOOK = "https://apocalyps333.app.n8n.cloud/webhook/schedule-interviews";

function Page() {
  const { ready } = useRequireRole("company");
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [scheduling, setScheduling] = useState(false);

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
      const { data: raw, error } = await supabase
        .from("applications").select("*").eq("job_id", id).order("created_at", { ascending: false });
      if (error) throw error;
      if (!raw?.length) return [];
      const ids = raw.map((a) => a.seeker_id);
      const { data: cvs } = await supabase.from("cvs").select("*").in("user_id", ids);
      const byUser = new Map((cvs ?? []).map((c) => [c.user_id, c]));
      return raw.map((a) => ({ ...a, cv: byUser.get(a.seeker_id) ?? null }));
    },
  });

  const seekerIds = (apps ?? []).map((a) => a.seeker_id);

  // GitHub verification data for all applicants at once.
  // Deduped to the most recent row per (candidate, skill), since re-verification
  // leaves older rows behind rather than replacing them.
  const { data: verification } = useQuery({
    queryKey: ["applicant-verification", id, seekerIds.join(",")],
    enabled: ready && seekerIds.length > 0,
    queryFn: async () => {
      const [comparisonRes, reviewsRes] = await Promise.all([
        supabase.from("skill_comparison" as any).select("*").in("candidate_id", seekerIds).order("created_at", { ascending: false }),
        supabase.from("project_reviews" as any).select("*").in("candidate_id", seekerIds).order("created_at", { ascending: false }),
      ]);
      const dedupe = (rows: any[], keyFn: (r: any) => string) => {
        const seen = new Set<string>();
        return rows.filter((r) => {
          const key = keyFn(r);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      };
      return {
        comparison: dedupe((comparisonRes.data as any[]) ?? [], (r) => `${r.candidate_id}:${r.skill}`),
        reviews: dedupe((reviewsRes.data as any[]) ?? [], (r) => `${r.candidate_id}:${r.repository}`),
      };
    },
  });

  const { data: insights } = useQuery({
    queryKey: ["ai-insights", id],
    enabled: ready,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_match_insights" as any)
        .select("*")
        .eq("job_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const seen = new Set<string>();
      return ((data as any[]) ?? []).filter((i) => {
        if (seen.has(i.seeker_id)) return false;
        seen.add(i.seeker_id);
        return true;
      });
    },
  });

  const setStatus = async (appId: string, status: string) => {
    const { error } = await supabase.from("applications").update({ status: status as typeof STATUSES[number] }).eq("id", appId);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["applicants", id] });
  };

  const toggleSelected = (appId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(appId)) next.delete(appId);
      else next.add(appId);
      return next;
    });
  };

  // No date picker here anymore — the scheduling agent fetches this job's
  // interview_dates[] itself and round-robin fills each date in order before
  // moving to the next, so we just hand it the job + selected candidates.
  const handleScheduleInterviews = async () => {
    if (selectedIds.size === 0) return;
    setScheduling(true);
    try {
      const res = await fetch(SCHEDULE_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: id,
          application_ids: Array.from(selectedIds),
          start_hour: 9,
          end_hour: 17,
          slot_duration_minutes: 30,
        }),
      });
      const result = await res.json();
      if (result.success) {
        const scheduledCount = result.scheduled?.length ?? 0;
        const skippedCount = result.skipped?.length ?? 0;
        toast.success(
          `Scheduled ${scheduledCount} interview${scheduledCount === 1 ? "" : "s"}` +
          (skippedCount ? ` — ${skippedCount} could not be scheduled (no available slot).` : "")
        );
        setSelectedIds(new Set());
      } else {
        toast.error(result.error ?? "Scheduling failed");
      }
    } catch (err) {
      toast.error("Failed to reach scheduling agent");
      console.error(err);
    } finally {
      setScheduling(false);
    }
  };

  if (!ready) return null;
  const required = job?.tech_stack ?? [];

  return (
    <AppShell role="company">
      <Link to="/company/jobs" className="mb-3 inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3 w-3" /> back
      </Link>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-mono text-lg font-semibold">~/applicants <span className="text-muted-foreground">// {job?.title}</span></h1>
        {selectedIds.size > 0 && (
          <button
            onClick={handleScheduleInterviews}
            disabled={scheduling}
            className="inline-flex items-center gap-1.5 rounded-sm border border-[color:var(--link)] bg-[color:var(--link)]/10 px-3 py-1.5 font-mono text-xs text-[color:var(--link)] hover:bg-[color:var(--link)]/20 disabled:opacity-50"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            {scheduling ? "scheduling..." : `schedule interviews (${selectedIds.size})`}
          </button>
        )}
      </div>
      <p className="mb-6 font-mono text-xs text-muted-foreground">required: {required.join(", ") || "—"}</p>

      <div className="grid gap-3">
        {(apps ?? []).length === 0 && <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">// no applicants yet</div>}
        {(apps ?? []).map((a) => {
          const cv = a.cv as { full_name?: string; primary_role?: string; location?: string; years_experience?: number; tech_stack?: string[]; github_url?: string; portfolio_url?: string; linkedin_url?: string } | null;

          const comparison = (verification?.comparison ?? []).filter((c: any) => c.candidate_id === a.seeker_id);
          const verified = comparison.filter((c: any) => c.status === "verified").map((c: any) => c.skill);
          const unsupported = comparison.filter((c: any) => c.status === "unsupported_claim").map((c: any) => c.skill);
          const reviews = (verification?.reviews ?? []).filter((r: any) => r.candidate_id === a.seeker_id);
          const hasVerification = comparison.length > 0 || reviews.length > 0;

          const insight = (insights ?? []).find((i: any) => i.seeker_id === a.seeker_id);
          const isSelected = selectedIds.has(a.id);

          return (
            <div key={a.id} className={`rounded-md border p-4 transition-colors ${isSelected ? "border-[color:var(--link)] bg-[color:var(--link)]/5" : "border-border bg-card"}`}>
              <div className="grid gap-4 md:grid-cols-[24px_1fr_260px]">
                <div className="flex items-start pt-1">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelected(a.id)}
                    className="h-4 w-4 cursor-pointer accent-[color:var(--link)]"
                  />
                </div>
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

                  {/* AI Screening / Outreach Agent insight */}
                  {insight && (
                    <div className={`mt-3 rounded-sm border p-3 font-mono text-[10px] ${
                      insight.match_status === "SELECTED"
                        ? "border-[color:var(--success)]/30 bg-[color:var(--success)]/5"
                        : "border-destructive/30 bg-destructive/5"
                    }`}>
                      <div className={`mb-1.5 flex items-center gap-1.5 font-semibold ${
                        insight.match_status === "SELECTED" ? "text-[color:var(--success)]" : "text-destructive"
                      }`}>
                        <Sparkles className="h-3 w-3" /> AI screening: {insight.match_status}
                      </div>
                      {insight.match_status === "SELECTED" && insight.outreach_draft && (
                        <details>
                          <summary className="cursor-pointer text-[color:var(--link)]">view drafted outreach email</summary>
                          <pre className="mt-2 whitespace-pre-wrap font-mono text-[10px] text-muted-foreground">{insight.outreach_draft}</pre>
                        </details>
                      )}
                    </div>
                  )}

                  {/* GitHub Verification Agent panel */}
                  {hasVerification ? (
                    <div className="mt-3 rounded-sm border border-[color:var(--success)]/30 bg-[color:var(--success)]/5 p-3">
                      <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] text-[color:var(--success)]">
                        <ShieldCheck className="h-3 w-3" /> GitHub-verified
                      </div>
                      <div className="space-y-1 font-mono text-[10px]">
                        {verified.map((s: string) => (
                          <div key={"v" + s} className="text-[color:var(--success)]">✓ {s} — confirmed via public repos</div>
                        ))}
                        {unsupported.map((s: string) => (
                          <div key={"u" + s} className="text-destructive">✗ {s} — claimed but no GitHub evidence found</div>
                        ))}
                      </div>
                      {reviews.length > 0 && (
                        <div className="mt-2 space-y-1 border-t border-border/60 pt-2">
                          {reviews.slice(0, 2).map((r: any) => (
                            <div key={r.repository} className="font-mono text-[10px] text-muted-foreground">
                              <span className="text-foreground">{r.repository}</span>: arch {r.architecture_score}/5 · quality {r.code_quality_score}/5 · practices {r.engineering_score}/5 — {r.summary}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 rounded-sm border border-border bg-background p-3">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                        <ShieldCheck className="h-3 w-3 opacity-40" /> GitHub not verified yet
                      </div>
                    </div>
                  )}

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