import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { SkillDiff } from "@/components/skill-diff";
import { toast } from "sonner";
import {
  ArrowLeft,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
  CalendarClock,
  CalendarCheck,
  Github,
  Globe,
  Linkedin,
  ChevronDown,
  Check,
  Wand2,
  Ban,
  Star,
} from "lucide-react";

export const Route = createFileRoute("/company/jobs_/$id/applicants")({ component: Page });

const STATUSES = ["applied", "shortlisted", "interview_scheduled", "rejected"] as const;
const SCHEDULE_WEBHOOK = "https://apocalyps333.app.n8n.cloud/webhook/schedule-interviews";
// Auto-triage: n8n receives the job_id, evaluates every "applied" candidate
// itself via the AI Agent node, and sends the "sorry, not this time" /
// "you're suitable, sit tight for an interview" emails — same pattern as the
// scheduling webhook. Selected candidates are marked "shortlisted" by the
// workflow itself once the email sends.
const TRIAGE_WEBHOOK = "https://apoc4lyps3.app.n8n.cloud/webhook/job-triage-a7f3c91e";

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, inView };
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`h-full transition-all duration-500 ease-out ${
        inView ? "translate-y-0 scale-100 opacity-100" : "translate-y-6 scale-95 opacity-0"
      }`}
    >
      {children}
    </div>
  );
}

// Webhook responses aren't always JSON (n8n can time out, error before the
// "Respond to Webhook" node, or return an empty body) — res.json() throws a
// cryptic "Unexpected end of JSON input" in that case. Read as text first so
// we can surface a real error message instead of crashing.
async function safeJson(res: Response): Promise<{ success?: boolean; error?: string; [key: string]: any }> {
  const raw = await res.text();
  if (!raw) {
    return { success: false, error: `Empty response from server (status ${res.status})` };
  }
  try {
    return JSON.parse(raw);
  } catch {
    return { success: false, error: `Unexpected response from server (status ${res.status})` };
  }
}

function Page() {
  const { ready } = useRequireRole("company");
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [scheduling, setScheduling] = useState(false);
  const [triaging, setTriaging] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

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
      const { data: cvs, error: cvsError } = await supabase.from("cvs").select("*").in("user_id", ids);
      if (cvsError) console.error("Failed to fetch applicant CVs:", cvsError);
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

  // Confirmed interview details (date/time + meet link), so the card shows
  // real proof of scheduling instead of just a status label.
  const { data: interviewProposals } = useQuery({
    queryKey: ["interview-proposals", id],
    enabled: ready && (apps ?? []).length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("interview_proposals" as any)
        .select("*")
        .in("application_id", (apps ?? []).map((a) => a.id));
      if (error) throw error;
      return (data as any[]) ?? [];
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

  const toggleExpanded = (appId: string) => {
    setExpandedIds((prev) => {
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
      const result = await safeJson(res);

      if (result.success) {
        const scheduled = result.scheduled ?? [];
        const skipped = result.skipped ?? [];

        // Reflect the outcome in applications.status so the dropdown/state
        // actually changes instead of silently staying "applied".
        if (scheduled.length > 0) {
          const scheduledIds = scheduled.map((s: any) => s.application_id);
          const { error: statusError } = await supabase
            .from("applications")
            .update({ status: "interview_scheduled" as any })
            .in("id", scheduledIds);
          if (statusError) console.error("Failed to update application status:", statusError);
        }

        toast.success(
          `Scheduled ${scheduled.length} interview${scheduled.length === 1 ? "" : "s"}` +
          (skipped.length ? ` — ${skipped.length} could not be scheduled (no available slot).` : "")
        );
        setSelectedIds(new Set());
        // Refresh both the applicant list (new status) and the interview
        // records (new scheduled entries) so the UI reflects what just happened.
        qc.invalidateQueries({ queryKey: ["applicants", id] });
        qc.invalidateQueries({ queryKey: ["interview-proposals", id] });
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

  // Hands every still-"applied" candidate to n8n, which evaluates each one
  // itself (AI Agent node decides SELECTED/DENIED), emails the reject /
  // "you're suitable, hang tight" message directly, and marks selected
  // candidates "shortlisted" on its own — no AI decision is persisted here,
  // n8n only flips statuses.
  const handleRunTriage = async () => {
    const candidates = (apps ?? []).filter((a) => a.status === "applied");

    if (candidates.length === 0) {
      toast.error("No applicants pending triage.");
      return;
    }

    setTriaging(true);
    try {
      const res = await fetch(TRIAGE_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job_id: id }),
      });
      const result = await safeJson(res);

      if (result.success) {
        toast.success(
          `Triage complete — ${result.processed ?? candidates.length} applicant${
            (result.processed ?? candidates.length) === 1 ? "" : "s"
          } evaluated and notified.`
        );
        qc.invalidateQueries({ queryKey: ["applicants", id] });
      } else {
        toast.error(result.error ?? "Triage failed");
      }
    } catch (err) {
      toast.error("Failed to reach triage agent");
      console.error(err);
    } finally {
      setTriaging(false);
    }
  };

  if (!ready) return null;
  const required = job?.tech_stack ?? [];
  const untriagedCount = (apps ?? []).filter((a) => a.status === "applied").length;

  return (
    <AppShell role="company">
      <Link
        to="/company/jobs"
        className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-navy-foreground transition-colors hover:bg-white/15"
      >
        <ArrowLeft className="h-3 w-3" /> Back to jobs
      </Link>

      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <span className="glass-panel inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent)]">
          <Sparkles className="h-3 w-3" /> Applicants
        </span>

        {untriagedCount > 0 && (
          <button
            onClick={handleRunTriage}
            disabled={triaging}
            className="glow-crimson inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-4 py-1.5 text-xs font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
            title={`Let AI evaluate every pending applicant and send the emails — ${untriagedCount} pending`}
          >
            <Wand2 className="h-3.5 w-3.5" />
            {triaging ? "Running triage…" : `Run AI Triage (${untriagedCount})`}
          </button>
        )}
      </div>

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-navy-foreground sm:text-3xl">{job?.title ?? "…"}</h1>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {required.length ? (
          required.map((s: string) => (
            <span key={s} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-navy-muted">
              {s}
            </span>
          ))
        ) : (
          <span className="text-xs text-navy-muted">No required skills listed.</span>
        )}
      </div>

      <div className="mt-8 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {(apps ?? []).length === 0 && (
          <div className="glass-panel col-span-full rounded-2xl p-8 text-center text-sm text-navy-muted">No applicants yet.</div>
        )}
        {(apps ?? []).map((a, i) => {
          const cv = a.cv as { full_name?: string; primary_role?: string; location?: string; years_experience?: number; tech_stack?: string[]; github_url?: string; portfolio_url?: string; linkedin_url?: string } | null;

          const comparison = (verification?.comparison ?? []).filter((c: any) => c.candidate_id === a.seeker_id);
          const verified = comparison.filter((c: any) => c.status === "verified").map((c: any) => c.skill);
          const unsupported = comparison.filter((c: any) => c.status === "unsupported_claim").map((c: any) => c.skill);
          const reviews = (verification?.reviews ?? []).filter((r: any) => r.candidate_id === a.seeker_id);
          const hasVerification = comparison.length > 0 || reviews.length > 0;

          const proposal = (interviewProposals ?? []).find((p: any) => p.application_id === a.id);
          const isSelected = selectedIds.has(a.id);
          const isExpanded = expandedIds.has(a.id);
          const alreadyScheduled = a.status === "interview_scheduled";
          const isRejected = a.status === "rejected";
          const isShortlisted = a.status === "shortlisted";
          const isLocked = alreadyScheduled || isRejected;
          const initials = (cv?.full_name ?? "??").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

          return (
            <Reveal key={a.id} delay={Math.min(i, 8) * 60}>
              {/* Gradient-rim "trading card" wrapper */}
              <div
                className={`group relative rounded-[28px] p-[1.5px] transition-all duration-300 ${
                  isSelected
                    ? "bg-gradient-to-b from-[#FF9A6B] via-[color:var(--accent)] to-[#FF3B3B] shadow-[0_0_40px_rgba(255,43,43,0.55)]"
                    : "bg-gradient-to-b from-white/25 via-[color:var(--accent)]/40 to-transparent shadow-[0_0_25px_rgba(255,43,43,0.15)] group-hover:shadow-[0_0_35px_rgba(255,43,43,0.3)]"
                }`}
              >
                <div className="relative flex h-full flex-col overflow-hidden rounded-[26px] bg-[#0c0f1a] p-5">
                  {/* ambient glow behind portrait */}
                  <div className="pointer-events-none absolute left-1/2 top-6 h-32 w-32 -translate-x-1/2 rounded-full bg-[color:var(--accent)]/25 blur-3xl" />

                  {/* status corner chip */}
                  <div className="absolute right-3 top-3 z-10">
                    <select
                      value={a.status}
                      onChange={(e) => setStatus(a.id, e.target.value)}
                      disabled={isLocked}
                      className={`peer appearance-none rounded-full border px-2.5 py-1 pr-5 text-[10px] font-semibold capitalize outline-none backdrop-blur-sm transition-colors ${
                        isLocked
                          ? isRejected
                            ? "cursor-not-allowed border-destructive/30 bg-destructive/10 text-destructive opacity-90"
                            : "cursor-not-allowed border-[color:var(--link)]/30 bg-[color:var(--link)]/10 text-[color:var(--link)] opacity-90"
                          : isShortlisted
                          ? "border-[color:var(--accent)]/30 bg-[color:var(--accent)]/10 text-[color:var(--accent)] focus:border-[color:var(--accent)]/60"
                          : "border-white/15 bg-black/50 text-navy-foreground focus:border-[color:var(--accent)]/60"
                      }`}
                    >
                      {STATUSES.filter((s) => !(isLocked && s !== a.status)).map((s) => (
                        <option key={s} value={s} className="bg-neutral-900 text-navy-foreground">{s.replace("_", " ")}</option>
                      ))}
                    </select>
                    <ChevronDown
                      className={`pointer-events-none absolute right-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 transition-transform peer-focus:rotate-180 ${
                        isLocked
                          ? isRejected ? "text-destructive" : "text-[color:var(--link)]"
                          : isShortlisted ? "text-[color:var(--accent)]" : "text-navy-muted"
                      }`}
                    />
                  </div>

                  {/* portrait */}
                  <div className="relative flex flex-col items-center pt-2 text-center">
                    <div
                      className={`flex h-16 w-16 items-center justify-center rounded-2xl text-lg font-black transition-all duration-300 ${
                        isSelected
                          ? "bg-[color:var(--accent)] text-white shadow-[0_0_25px_rgba(255,43,43,0.6)]"
                          : "bg-white/10 text-navy-foreground shadow-[0_0_20px_rgba(255,43,43,0.15)] group-hover:shadow-[0_0_25px_rgba(255,43,43,0.3)]"
                      }`}
                    >
                      {initials}
                    </div>
                    <div className="mt-3 text-sm font-bold text-navy-foreground">{cv?.full_name ?? "(no cv)"}</div>
                    <div className="mt-0.5 text-[11px] text-navy-muted">
                      {cv?.primary_role ?? "—"} · {cv?.location ?? "—"} · {cv?.years_experience ?? 0}y
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                      {hasVerification ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--link)]/15 px-2 py-0.5 text-[9px] font-medium text-[color:var(--link)]">
                          <ShieldCheck className="h-2.5 w-2.5" /> {verified.length} verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-medium text-navy-muted">
                          <ShieldQuestion className="h-2.5 w-2.5" /> unverified
                        </span>
                      )}
                      {isShortlisted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--accent)]/15 px-2 py-0.5 text-[9px] font-medium text-[color:var(--accent)]">
                          <Star className="h-2.5 w-2.5" /> shortlisted
                        </span>
                      )}
                      {proposal && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--link)]/15 px-2 py-0.5 text-[9px] font-medium text-[color:var(--link)]">
                          <CalendarCheck className="h-2.5 w-2.5" /> interview set
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-center gap-3">
                      {cv?.github_url && (
                        <a href={cv.github_url} target="_blank" rel="noreferrer" className="text-navy-muted transition-colors hover:text-[color:var(--link)]">
                          <Github className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {cv?.portfolio_url && (
                        <a href={cv.portfolio_url} target="_blank" rel="noreferrer" className="text-navy-muted transition-colors hover:text-[color:var(--link)]">
                          <Globe className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {cv?.linkedin_url && (
                        <a href={cv.linkedin_url} target="_blank" rel="noreferrer" className="text-navy-muted transition-colors hover:text-[color:var(--link)]">
                          <Linkedin className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* confirmed interview details, shown right on the card, not hidden behind expand */}
                  {proposal && (
                    <div className="relative mt-3 rounded-xl border border-[color:var(--link)]/30 bg-[color:var(--link)]/5 p-2.5 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold text-[color:var(--link)]">
                        <CalendarCheck className="h-3 w-3" /> Interview scheduled
                      </div>
                      {proposal.confirmed_time && (
                        <div className="mt-0.5 text-[10px] text-navy-foreground">
                          {new Date(proposal.confirmed_time).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                        </div>
                      )}
                      {proposal.meet_link && (
                        <a href={proposal.meet_link} target="_blank" rel="noreferrer" className="mt-0.5 inline-block text-[10px] text-[color:var(--link)] underline">
                          join meeting↗
                        </a>
                      )}
                    </div>
                  )}

                  {/* expand toggle */}
                  <button
                    onClick={() => toggleExpanded(a.id)}
                    className="relative mt-4 flex w-full items-center justify-center gap-1 text-[11px] font-medium text-navy-muted transition-colors hover:text-navy-foreground"
                  >
                    <ChevronDown className={`h-3 w-3 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                    {isExpanded ? "Hide details" : "Skill breakdown & AI details"}
                  </button>

                  {isExpanded && (
                    <div className="relative mt-3 space-y-2.5 border-t border-white/10 pt-3">
                      <div className="rounded-xl border border-navy-border bg-black/25 p-3">
                        <SkillDiff candidate={cv?.tech_stack ?? []} required={required} />
                      </div>

                      {hasVerification && (
                        <div className="rounded-xl border border-navy-border bg-black/25 p-3 text-[11px]">
                          <div className="space-y-1">
                            {verified.map((s: string) => (
                              <div key={"v" + s} className="text-[color:var(--link)]">✓ {s} — confirmed via public repos</div>
                            ))}
                            {unsupported.map((s: string) => (
                              <div key={"u" + s} className="text-destructive">✗ {s} — claimed but no GitHub evidence found</div>
                            ))}
                          </div>
                          {reviews.length > 0 && (
                            <div className="mt-2 space-y-1 border-t border-white/10 pt-2 text-navy-muted">
                              {reviews.slice(0, 2).map((r: any) => (
                                <div key={r.repository}>
                                  <span className="text-navy-foreground">{r.repository}</span>: arch {r.architecture_score}/5 · quality {r.code_quality_score}/5 · practices {r.engineering_score}/5 — {r.summary}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* bottom glowing pill button — "Play Me" style */}
                  <button
                    onClick={() => !isLocked && toggleSelected(a.id)}
                    disabled={isLocked}
                    className={`glow-crimson relative mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-wide transition-all duration-200 active:scale-95 ${
                      isLocked
                        ? "cursor-not-allowed bg-white/5 text-navy-muted opacity-50"
                        : isSelected
                        ? "bg-gradient-to-b from-[#FF9A6B] to-[color:var(--accent)] text-white"
                        : "bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] text-[color:var(--primary-foreground)] hover:-translate-y-0.5"
                    }`}
                  >
                    {alreadyScheduled ? (
                      <>
                        <CalendarCheck className="h-3.5 w-3.5" /> Interview Scheduled
                      </>
                    ) : isRejected ? (
                      <>
                        <Ban className="h-3.5 w-3.5" /> Rejected
                      </>
                    ) : isSelected ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Selected
                      </>
                    ) : (
                      "Select for Interview"
                    )}
                  </button>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>

      {/* Floating scheduling bar — slides up from the bottom once candidates are selected */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4 transition-all duration-300 ease-out ${
          selectedIds.size > 0 ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0"
        }`}
      >
        <div className="glass-panel pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <span className="text-xs font-medium text-navy-foreground">
            {selectedIds.size} candidate{selectedIds.size === 1 ? "" : "s"} selected
          </span>
          <button
            onClick={handleScheduleInterviews}
            disabled={scheduling}
            className="glow-crimson inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-4 py-1.5 text-xs font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            {scheduling ? "Scheduling…" : "Schedule interviews"}
          </button>
        </div>
      </div>
    </AppShell>
  );
}