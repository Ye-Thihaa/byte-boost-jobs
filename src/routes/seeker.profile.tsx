import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { TagInput } from "@/components/tag-input";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Pencil,
  Github,
  Globe,
  Linkedin,
  Briefcase,
  GraduationCap,
  ShieldCheck,
  MapPin,
  Sparkles,
  Layers,
  Award,
  ChevronDown,
} from "lucide-react";
import { triggerEmbed } from "@/lib/trigger-embed";

export const Route = createFileRoute("/seeker/profile")({ component: Page });

const VERIFY_WEBHOOK = "https://apocalyps333.app.n8n.cloud/webhook/github-verify";
const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 90000; // give up after ~90s and let them check back later

type WorkExp = { company: string; role: string; duration: string; description: string };
type Edu = { institution: string; degree: string; year: string };
type CVForm = {
  full_name: string; location: string; years_experience: number; primary_role: string;
  tech_stack: string[]; work_experience: WorkExp[]; education: Edu[];
  portfolio_url: string; github_url: string; linkedin_url: string; available_for_work: boolean;
};
type VerificationResults = {
  verified: string[];
  unsupported: string[];
  additional: string[];
  reviews: any[];
};

const empty: CVForm = {
  full_name: "", location: "", years_experience: 0, primary_role: "",
  tech_stack: [], work_experience: [], education: [],
  portfolio_url: "", github_url: "", linkedin_url: "", available_for_work: false,
};

function Page() {
  const { ready } = useRequireRole("job_seeker");
  const qc = useQueryClient();
  const [verifying, setVerifying] = useState(false);
  const [mode, setMode] = useState<"view" | "edit">("edit");
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: cv, isLoading } = useQuery({
    queryKey: ["my-cv"],
    enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase.from("cvs").select("*").eq("user_id", u.user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // If any skill_comparison rows already exist for this candidate, a
  // verification run has already completed and saved results — lock the
  // button so it can't be re-fired (and re-spend GitHub/Claude calls) until
  // that state is cleared.
  const { data: isVerified } = useQuery({
    queryKey: ["my-verification-status", cv?.user_id],
    enabled: ready && !!cv?.user_id,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("skill_comparison" as any)
        .select("*", { count: "exact", head: true })
        .eq("candidate_id", cv!.user_id);
      if (error) throw error;
      return (count ?? 0) > 0;
    },
  });

  // Full verification breakdown — only fetched once we know a verification
  // run has actually completed, so this doesn't fire pointlessly for
  // never-verified profiles.
  const { data: verificationResults } = useQuery<VerificationResults>({
    queryKey: ["my-verification-results", cv?.user_id],
    enabled: ready && !!cv?.user_id && !!isVerified,
    queryFn: async () => {
      const [comparisonRes, reviewsRes] = await Promise.all([
        supabase.from("skill_comparison" as any).select("*").eq("candidate_id", cv!.user_id),
        supabase
          .from("project_reviews" as any)
          .select("*")
          .eq("candidate_id", cv!.user_id)
          .order("created_at", { ascending: false }),
      ]);
      if (comparisonRes.error) throw comparisonRes.error;
      if (reviewsRes.error) throw reviewsRes.error;
      const rows = (comparisonRes.data ?? []) as any[];

      // De-dupe reviews by repository, keeping only the most recent row per
      // repo. The verification workflow currently fires twice per click
      // (a Supabase DB webhook + a direct frontend call both trigger it),
      // which writes duplicate review rows with slightly different AI
      // wording each time. This keeps the UI clean until that's fixed
      // upstream — sorted newest-first above, so first-seen wins here.
      const seen = new Set<string>();
      const dedupedReviews = ((reviewsRes.data ?? []) as any[]).filter((r) => {
        if (seen.has(r.repository)) return false;
        seen.add(r.repository);
        return true;
      });

      return {
        verified: rows.filter((r) => r.status === "verified").map((r) => r.skill),
        unsupported: rows.filter((r) => r.status === "unsupported_claim").map((r) => r.skill),
        additional: rows.filter((r) => r.status === "additional_skill").map((r) => r.skill),
        reviews: dedupedReviews,
      };
    },
  });

  // Clean up any in-flight poll if the component unmounts mid-wait.
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const [form, setForm] = useState<CVForm>(empty);
  useEffect(() => {
    if (cv) {
      setForm({
        full_name: cv.full_name ?? "", location: cv.location ?? "",
        years_experience: cv.years_experience ?? 0, primary_role: cv.primary_role ?? "",
        tech_stack: cv.tech_stack ?? [],
        work_experience: (cv.work_experience as WorkExp[]) ?? [],
        education: (cv.education as Edu[]) ?? [],
        portfolio_url: cv.portfolio_url ?? "", github_url: cv.github_url ?? "",
        linkedin_url: cv.linkedin_url ?? "", available_for_work: cv.available_for_work ?? false,
      });
      // A CV already exists — land on the read-only view instead of dropping
      // the person straight back into every field they already filled in.
      setMode("view");
    } else {
      // No CV yet: nothing to view, so go straight to editing.
      setMode("edit");
    }
  }, [cv]);

  const save = async () => {
    const { data: u } = await supabase.auth.getUser();
    const payload = { ...form, user_id: u.user!.id };

    // .select().single() so we get the row's id back, whether this was an
    // insert (new CV) or an update (upsert on user_id conflict) — we need
    // the id to trigger re-embedding below.
    const { data, error } = await supabase
      .from("cvs")
      .upsert(payload, { onConflict: "user_id" })
      .select()
      .single();

    if (error) return toast.error(error.message);

    toast.success("CV saved");
    qc.invalidateQueries({ queryKey: ["my-cv"] });
    setMode("view");

    // Fire-and-forget: re-normalize + re-embed since the CV content changed.
    // Deliberately NOT awaited — embedding takes a few seconds (Claude +
    // Gemini round trip) and shouldn't hold up the save confirmation.
    if (data?.id) {
      triggerEmbed("cvs", data.id);
    }
  };

  const toggleAvailable = async () => {
    const v = !form.available_for_work;
    setForm((f) => ({ ...f, available_for_work: v }));
    if (cv) {
      const { error } = await supabase.from("cvs").update({ available_for_work: v }).eq("id", cv.id);
      if (error) toast.error(error.message);
      // Not re-embedding here on purpose: toggling availability doesn't
      // change any of the CV content that feeds normalized_data/embedding
      // (skills, seniority, years_experience, summary), so a re-embed would
      // just waste a Claude + Gemini call for no benefit.
    }
  };

  // Polls verification_requests.status until the n8n workflow's "Mark done"
  // node flips it to "done", then refreshes isVerified + the results query so
  // the button locks in and the report appears without a page reload.
  const pollForCompletion = (requestId: string) => {
    const startedAt = Date.now();

    pollTimerRef.current = setInterval(async () => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
        setVerifying(false);
        toast.info("Still processing — check back in a bit and refresh.");
        return;
      }

      const { data, error } = await supabase
        .from("verification_requests" as any)
        .select("status")
        .eq("id", requestId)
        .maybeSingle();

      if (error) {
        console.error("Failed to poll verification status:", error);
        return; // keep polling; a transient read error shouldn't kill the wait
      }

      if ((data as any)?.status === "done") {
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
        setVerifying(false);
        toast.success("Verification complete!");
        qc.invalidateQueries({ queryKey: ["my-verification-status"] });
        qc.invalidateQueries({ queryKey: ["my-verification-results"] });
      }
    }, POLL_INTERVAL_MS);
  };

  // Explicit, user-triggered request to run the GitHub skill verification
  // agent. Separate from save() on purpose: verification calls the GitHub
  // API + Claude for project review, so it shouldn't silently re-fire on
  // every unrelated CV save — only when the person actually asks for it.
  const requestVerification = async () => {
    if (!form.github_url.trim()) return;
    setVerifying(true);
    try {
      const { data: u } = await supabase.auth.getUser();

      // .select().single() so we get the new row's id back — needed both to
      // trigger the workflow correctly and to poll its status afterward.
      const { data, error } = await supabase
        .from("verification_requests" as any)
        .insert({ candidate_id: u.user!.id })
        .select()
        .single();
      if (error) throw error;

      const requestId = (data as any).id;

      // Fire the workflow directly instead of relying solely on a Supabase
      // Database Webhook. Payload shape mirrors what a DB webhook would send
      // (body.record.*), since every node downstream reads it that way.
      fetch(VERIFY_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "INSERT",
          table: "verification_requests",
          record: {
            id: requestId,
            candidate_id: u.user!.id,
          },
        }),
      }).catch((err) => console.error("Failed to trigger verification webhook:", err));

      toast.success("Verification started — this usually takes under a minute.");
      // Keep "verifying" true and let the poller flip it off once the
      // workflow marks the request done (or the timeout gives up).
      pollForCompletion(requestId);
    } catch (err: any) {
      setVerifying(false);
      toast.error(err.message ?? "Failed to request verification");
    }
  };

  const cancelEdit = () => {
    // Revert any unsaved edits by re-syncing form from the last saved cv,
    // then drop back to view mode. Only relevant when a saved cv exists —
    // the button is hidden otherwise.
    if (cv) {
      setForm({
        full_name: cv.full_name ?? "", location: cv.location ?? "",
        years_experience: cv.years_experience ?? 0, primary_role: cv.primary_role ?? "",
        tech_stack: cv.tech_stack ?? [],
        work_experience: (cv.work_experience as WorkExp[]) ?? [],
        education: (cv.education as Edu[]) ?? [],
        portfolio_url: cv.portfolio_url ?? "", github_url: cv.github_url ?? "",
        linkedin_url: cv.linkedin_url ?? "", available_for_work: cv.available_for_work ?? false,
      });
    }
    setMode("view");
  };

  if (!ready) return null;

  return (
    <AppShell role="job_seeker">
      {/* ── Hero: big typographic name treatment + stat row + availability,
          shown above both view and edit mode so edits preview live. ── */}
      <Hero form={form} onToggleAvailable={toggleAvailable} onEdit={() => setMode("edit")} showEdit={mode === "view"} />

      {isLoading ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Loading profile…</div>
      ) : mode === "view" ? (
        <ProfileView form={form} verificationResults={verificationResults} />
      ) : (
        <div className="mt-5 space-y-4">
          <Card title="Identity">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name"><Input value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} /></Field>
              <Field label="Location"><Input value={form.location} onChange={(v) => setForm({ ...form, location: v })} placeholder="Berlin, DE" /></Field>
              <Field label="Primary role"><Input value={form.primary_role} onChange={(v) => setForm({ ...form, primary_role: v })} placeholder="Backend Developer" /></Field>
              <Field label="Years of experience">
                <Input type="number" value={String(form.years_experience)} onChange={(v) => setForm({ ...form, years_experience: parseInt(v) || 0 })} />
              </Field>
            </div>
          </Card>

          <Card title="Skills" icon={<Sparkles className="h-4 w-4" />}>
            <p className="mb-2 text-xs text-muted-foreground">These render as highlighted tags on your profile — add the skills you want recruiters to notice first.</p>
            <TagInput value={form.tech_stack} onChange={(v) => setForm({ ...form, tech_stack: v })} placeholder="react, typescript, postgres..." />
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card
              title="Work Experience"
              action={
                <button
                  onClick={() => setForm({ ...form, work_experience: [...form.work_experience, { company: "", role: "", duration: "", description: "" }] })}
                  className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  <Plus className="h-3 w-3" /> Add role
                </button>
              }
            >
              {form.work_experience.length === 0 && <Empty>No roles added yet.</Empty>}
              <div className="space-y-3">
                {form.work_experience.map((w, i) => (
                  <div key={i} className="rounded-xl border border-border bg-background p-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Company"><Input value={w.company} onChange={(v) => updateArr(setForm, "work_experience", i, { ...w, company: v })} /></Field>
                      <Field label="Role"><Input value={w.role} onChange={(v) => updateArr(setForm, "work_experience", i, { ...w, role: v })} /></Field>
                      <Field label="Duration" className="sm:col-span-2"><Input value={w.duration} onChange={(v) => updateArr(setForm, "work_experience", i, { ...w, duration: v })} placeholder="2021 - now" /></Field>
                    </div>
                    <Field label="Description" className="mt-3">
                      <textarea
                        value={w.description}
                        onChange={(e) => updateArr(setForm, "work_experience", i, { ...w, description: e.target.value })}
                        rows={2}
                        className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
                      />
                    </Field>
                    <div className="mt-2 flex justify-end">
                      <button
                        onClick={() => setForm((f) => ({ ...f, work_experience: f.work_experience.filter((_, j) => j !== i) }))}
                        className="inline-flex items-center gap-1 text-xs font-medium text-destructive hover:underline"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card
              title="Education"
              action={
                <button
                  onClick={() => setForm({ ...form, education: [...form.education, { institution: "", degree: "", year: "" }] })}
                  className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
                >
                  <Plus className="h-3 w-3" /> Add entry
                </button>
              }
            >
              {form.education.length === 0 && <Empty>No education added yet.</Empty>}
              <div className="space-y-3">
                {form.education.map((e, i) => (
                  <div key={i} className="rounded-xl border border-border bg-background p-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Institution" className="sm:col-span-2"><Input value={e.institution} onChange={(v) => updateArr(setForm, "education", i, { ...e, institution: v })} /></Field>
                      <Field label="Degree"><Input value={e.degree} onChange={(v) => updateArr(setForm, "education", i, { ...e, degree: v })} /></Field>
                      <Field label="Year"><Input value={e.year} onChange={(v) => updateArr(setForm, "education", i, { ...e, year: v })} /></Field>
                    </div>
                    <div className="mt-2 flex justify-end">
                      <button
                        onClick={() => setForm((f) => ({ ...f, education: f.education.filter((_, j) => j !== i) }))}
                        className="inline-flex items-center gap-1 text-xs font-medium text-destructive hover:underline"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card title="Links">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Portfolio URL"><Input value={form.portfolio_url} onChange={(v) => setForm({ ...form, portfolio_url: v })} placeholder="https://" /></Field>
              <Field label="GitHub URL">
                <div className="flex gap-2">
                  <Input value={form.github_url} onChange={(v) => setForm({ ...form, github_url: v })} placeholder="https://github.com/..." />
                  <button
                    type="button"
                    onClick={requestVerification}
                    disabled={!form.github_url.trim() || verifying || isVerified}
                    className="inline-flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[color:var(--accent)]/50 px-2.5 py-2 text-xs font-semibold text-[color:var(--accent)] transition-colors hover:bg-[color:var(--accent)]/10 disabled:opacity-40"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {isVerified ? "Verified" : verifying ? "Verifying…" : "Verify"}
                  </button>
                </div>
                {isVerified && verificationResults && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {verificationResults.verified.length} skill{verificationResults.verified.length === 1 ? "" : "s"} confirmed
                    {verificationResults.unsupported.length > 0 && `, ${verificationResults.unsupported.length} unsupported`} — see full report below after saving.
                  </p>
                )}
              </Field>
              <Field label="LinkedIn URL"><Input value={form.linkedin_url} onChange={(v) => setForm({ ...form, linkedin_url: v })} placeholder="https://linkedin.com/in/..." /></Field>
            </div>
          </Card>

          <div className="sticky bottom-4 z-10 flex justify-end gap-2 pt-2">
            {cv && (
              <button onClick={cancelEdit} className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-secondary">
                Cancel
              </button>
            )}
            <button
              onClick={save}
              className="glow-crimson inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-6 py-2.5 text-sm font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5"
            >
              Save Profile
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}

// Bold typographic hero: a giant watermark initial behind the name (nods to
// the huge "PORTFOLIO" wordmark reference), a stat row of quick numbers
// (nods to the icon-card stats reference), and a tappable availability
// badge. One merged block instead of two separate hero styles.
function Hero({ form, onToggleAvailable, onEdit, showEdit }: { form: CVForm; onToggleAvailable: () => void; onEdit: () => void; showEdit: boolean }) {
  const initial = form.full_name.trim().charAt(0).toUpperCase() || "?";
  const stats = [
    { icon: <Award className="h-4 w-4" />, value: `${form.years_experience}+`, label: "Years experience" },
    { icon: <Briefcase className="h-4 w-4" />, value: String(form.work_experience.length), label: "Roles held" },
    { icon: <GraduationCap className="h-4 w-4" />, value: String(form.education.length), label: "Qualifications" },
    { icon: <Layers className="h-4 w-4" />, value: String(form.tech_stack.length), label: "Skills listed" },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-navy-border bg-navy p-5 sm:p-8">
      <div className="pointer-events-none absolute right-0 top-0 h-[280px] w-[280px] rounded-full bg-[color:var(--accent)]/15 blur-[100px]" />

      {/* giant watermark initial */}
      <span className="pointer-events-none absolute -right-4 -top-10 select-none text-[220px] font-black leading-none text-white/[0.035] sm:text-[280px]">
        {initial}
      </span>

      <div className="relative flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-[color:var(--accent)]">
          {form.primary_role || "Your Role"}
        </span>
        <div className="flex flex-shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleAvailable}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
              form.available_for_work ? "bg-[color:var(--accent)]/15 text-[color:var(--accent)]" : "bg-white/10 text-navy-muted"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${form.available_for_work ? "bg-[color:var(--accent)] shadow-[0_0_6px_var(--accent)]" : "bg-navy-muted"}`} />
            {form.available_for_work ? "Available for work" : "Not available"}
          </button>
          {showEdit && (
            <button
              onClick={onEdit}
              className="glow-crimson inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>
      </div>

      <div className="relative mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-navy-muted">Hello, I'm</p>
          <h1 className="mt-1 text-4xl font-black leading-[0.95] tracking-tight text-navy-foreground sm:text-6xl">
            {form.full_name || "Your Name"}
          </h1>
          {form.location && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-navy-muted">
              <MapPin className="h-3.5 w-3.5 text-[color:var(--accent)]" /> {form.location}
            </p>
          )}
        </div>

        <div className="grid flex-shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4 lg:w-auto lg:min-w-[360px]">
          {stats.map((s) => (
            <div key={s.label} className="glass-panel rounded-xl px-3 py-3 text-left">
              <span className="text-[color:var(--accent)]">{s.icon}</span>
              <div className="mt-1.5 text-xl font-bold text-navy-foreground">{s.value}</div>
              <div className="text-[10px] leading-tight text-navy-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* highlighted skills strip inside the hero, so the most important
          signal — what this person is skilled at — is visible immediately */}
      {form.tech_stack.length > 0 && (
        <div className="relative mt-6 flex flex-wrap gap-2">
          {form.tech_stack.map((t) => (
            <span
              key={t}
              className="rounded-full bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-3.5 py-1.5 text-xs font-bold text-[color:var(--primary-foreground)] shadow-[0_0_16px_rgba(255,43,43,0.35)]"
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// GitHub verification report: skill-by-skill breakdown plus AI project
// reviews, so "Verified" on the button means something concrete instead of
// a bare checkbox. Collapsed by default — click the header to expand.
function VerificationReport({ results }: { results: VerificationResults }) {
  const [expanded, setExpanded] = useState(false);
  const { verified, unsupported, additional, reviews } = results;
  if (!verified.length && !unsupported.length && !additional.length) return null;

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="text-[color:var(--accent)]"><ShieldCheck className="h-4 w-4" /></span>
          GitHub Verification
        </h2>
        <span className="flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground">
            {verified.length} verified{unsupported.length > 0 ? ` · ${unsupported.length} unsupported` : ""}
          </span>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
        </span>
      </button>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-border pt-3 text-sm">
          {verified.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[color:var(--link)]">
                Verified from your repos ({verified.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {verified.map((s) => (
                  <span key={s} className="rounded-full bg-[color:var(--link)]/15 px-2.5 py-1 text-xs font-medium text-[color:var(--link)]">✓ {s}</span>
                ))}
              </div>
            </div>
          )}
          {unsupported.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-destructive">
                Listed but no GitHub evidence found ({unsupported.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {unsupported.map((s) => (
                  <span key={s} className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">✗ {s}</span>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Consider adding a project that demonstrates these, or removing them from your skills list.
              </p>
            </div>
          )}
          {additional.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Found on GitHub but not listed on your CV ({additional.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {additional.map((s) => (
                  <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-foreground">+ {s}</span>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                You might want to add these to your skills list — recruiters can't match on what isn't there.
              </p>
            </div>
          )}
          {reviews.length > 0 && (
            <div className="border-t border-border pt-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                AI project reviews
              </div>
              <div className="space-y-2">
                {reviews.map((r) => (
                  <div key={r.repository} className="rounded-lg border border-border bg-background p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-foreground">{r.repository}</span>
                      <span className="text-[11px] text-muted-foreground">
                        arch {r.architecture_score}/5 · quality {r.code_quality_score}/5 · practices {r.engineering_score}/5
                      </span>
                    </div>
                    {r.summary && <p className="mt-1 text-xs text-muted-foreground">{r.summary}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// Read-only body: work experience as a numbered vertical timeline, education
// as a matching timeline, portfolio links, then the verification report.
function ProfileView({ form, verificationResults }: { form: CVForm; verificationResults?: VerificationResults }) {
  const isEmpty = !form.full_name && !form.primary_role && form.tech_stack.length === 0;

  if (isEmpty) {
    return (
      <div className="mt-4 rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center text-sm text-muted-foreground">
        No profile yet — click "Edit" to fill one in.
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Work Experience" icon={<Briefcase className="h-4 w-4" />}>
          {form.work_experience.length === 0 ? (
            <Empty>No roles added yet.</Empty>
          ) : (
            <Timeline
              items={form.work_experience.map((w) => ({
                title: w.role || "—",
                subtitle: w.company || "—",
                meta: w.duration,
                description: w.description,
              }))}
            />
          )}
        </Card>

        <Card title="Education" icon={<GraduationCap className="h-4 w-4" />}>
          {form.education.length === 0 ? (
            <Empty>No education added yet.</Empty>
          ) : (
            <Timeline
              items={form.education.map((e) => ({
                title: e.degree || "—",
                subtitle: e.institution || "—",
                meta: e.year,
              }))}
            />
          )}
        </Card>
      </div>

      <Card title="Portfolio">
        {!form.portfolio_url && !form.github_url && !form.linkedin_url ? (
          <Empty>No links added yet.</Empty>
        ) : (
          <div className="flex flex-wrap gap-2">
            {form.portfolio_url && (
              <a href={form.portfolio_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary/70">
                <Globe className="h-3.5 w-3.5 text-[color:var(--accent)]" /> Portfolio
              </a>
            )}
            {form.github_url && (
              <a href={form.github_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary/70">
                <Github className="h-3.5 w-3.5 text-[color:var(--accent)]" /> GitHub
              </a>
            )}
            {form.linkedin_url && (
              <a href={form.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary/70">
                <Linkedin className="h-3.5 w-3.5 text-[color:var(--accent)]" /> LinkedIn
              </a>
            )}
          </div>
        )}
      </Card>

      {verificationResults && <VerificationReport results={verificationResults} />}
    </div>
  );
}

// Numbered vertical timeline: connecting line + numbered node per entry,
// echoing the "Work Process" step list from the reference design.
function Timeline({ items }: { items: { title: string; subtitle: string; meta?: string; description?: string }[] }) {
  return (
    <div className="relative pl-8">
      <div className="absolute left-[11px] top-1 bottom-1 w-px bg-border" />
      <div className="space-y-5">
        {items.map((item, i) => (
          <div key={i} className="relative">
            <span className="absolute -left-8 top-0 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[color:var(--primary)] text-[10px] font-bold text-[color:var(--primary-foreground)] shadow-[0_0_12px_rgba(255,43,43,0.4)]">
              {i + 1}
            </span>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-foreground">{item.title}</span>
              {item.meta && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">{item.meta}</span>}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">{item.subtitle}</div>
            {item.description && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.description}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function updateArr<K extends "work_experience" | "education">(
  setForm: React.Dispatch<React.SetStateAction<CVForm>>,
  key: K, i: number, item: CVForm[K][number],
) {
  setForm((f) => ({ ...f, [key]: f[key].map((x, j) => (j === i ? item : x)) }) as CVForm);
}

function Card({ title, icon, children, action }: { title: string; icon?: React.ReactNode; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          {icon && <span className="text-[color:var(--accent)]">{icon}</span>}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={"block " + (className ?? "")}>
      <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
      {children}
    </label>
  );
}
function Input({ value, onChange, placeholder, type = "text" }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <input
      type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
      className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
    />
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <div className="text-xs text-muted-foreground">{children}</div>;
}