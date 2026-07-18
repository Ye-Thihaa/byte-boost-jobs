import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { TagInput } from "@/components/tag-input";
import { toast } from "sonner";
import { triggerEmbed } from "@/lib/trigger-embed";
import { Sparkles, X, CalendarPlus, Rocket, Bot, AlertTriangle, MapPin, Layers, Wallet } from "lucide-react";

export const Route = createFileRoute("/company/post-job")({ component: Page });

const DRAFT_WEBHOOK = "https://apocalyps333.app.n8n.cloud/webhook/draft-job-post";

type JobForm = {
  title: string; location: string; work_mode: "remote" | "hybrid" | "onsite";
  seniority: "junior" | "mid" | "senior" | "staff" | "principal";
  tech_stack: string[]; description: string; salary_min: string; salary_max: string;
  interview_dates: string[];
};

const empty: JobForm = {
  title: "", location: "", work_mode: "remote", seniority: "mid",
  tech_stack: [], description: "", salary_min: "", salary_max: "",
  interview_dates: [],
};

function Page() {
  const { ready } = useRequireRole("company");
  const navigate = useNavigate();
  const [form, setForm] = useState<JobForm>(empty);
  const [aiPrompt, setAiPrompt] = useState("");
  const [drafting, setDrafting] = useState(false);

  const { data: company } = useQuery({
    queryKey: ["my-company"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("companies").select("*").eq("owner_id", u.user!.id).maybeSingle();
      return data;
    },
  });

  const generateDraft = async () => {
    if (!aiPrompt.trim()) return;
    setDrafting(true);
    try {
      const res = await fetch(DRAFT_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company_description: aiPrompt }),
      });
      const draft = await res.json();
      if (draft.error) {
        toast.error(draft.error);
        return;
      }
      setForm((f) => ({
        ...f,
        title: draft.title || f.title,
        tech_stack: draft.tech_stack?.length ? draft.tech_stack : f.tech_stack,
        seniority: draft.seniority || f.seniority,
        description: draft.description || f.description,
      }));
      toast.success("Draft generated — review and edit before posting.");
    } catch (err) {
      toast.error("Could not generate draft, please fill in manually.");
      console.error(err);
    } finally {
      setDrafting(false);
    }
  };

  const toggleInterviewDate = (date: string) => {
    setForm((f) =>
      f.interview_dates.includes(date)
        ? { ...f, interview_dates: f.interview_dates.filter((d) => d !== date) }
        : { ...f, interview_dates: [...f.interview_dates, date].sort() }
    );
  };

  const removeInterviewDate = (date: string) => {
    setForm((f) => ({ ...f, interview_dates: f.interview_dates.filter((d) => d !== date) }));
  };

  const submit = async () => {
    if (!company) return toast.error("create your company profile first");
    if (form.interview_dates.length === 0) {
      toast.error("add at least one interview date before posting");
      return;
    }
    const { data: u } = await supabase.auth.getUser();

    // .select().single() so we get the new row's id back — needed to
    // trigger normalize+embed below, same pattern as seeker/profile.tsx.
    //
    // NOTE: `interview_dates` is cast via `as never` -> `as any` below because
    // the generated Supabase types (database.types.ts) don't yet know about
    // this column. Regenerate types after adding the column so this cast can
    // be removed: `npx supabase gen types typescript --project-id <id> > src/integrations/supabase/database.types.ts`
    const { data, error } = await supabase
      .from("jobs")
      .insert({
        company_id: company.id, posted_by: u.user!.id,
        title: form.title, location: form.location, work_mode: form.work_mode,
        seniority: form.seniority, tech_stack: form.tech_stack, description: form.description,
        salary_min: form.salary_min ? parseInt(form.salary_min) : null,
        salary_max: form.salary_max ? parseInt(form.salary_max) : null,
        interview_dates: form.interview_dates,
      } as never)
      .select()
      .single();

    if (error) return toast.error(error.message);

    toast.success("job posted");

    // Fire-and-forget: normalize + embed the new job so it's matchable via
    // match_cvs/match_jobs. Not awaited — shouldn't delay navigation.
    if (data?.id) {
      triggerEmbed("jobs", data.id);
    }

    navigate({ to: "/company/jobs" });
  };
  if (!ready) return null;

  return (
    <AppShell role="company">
      <div className="mb-5">
        <span className="glass-panel inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[color:var(--accent)]">
          <Rocket className="h-3 w-3" /> New Job Posting
        </span>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-navy-foreground">Post a Role</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        {/* ── Main column ── */}
        <div className="space-y-4">
          {/* Agent draft panel */}
          <div className="relative overflow-hidden rounded-xl border border-[color:var(--accent)]/25 bg-gradient-to-b from-[color:var(--accent)]/[0.08] to-transparent p-4">
            <div className="relative flex items-center gap-2">
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[color:var(--accent)]/15 text-[color:var(--accent)]">
                <Bot className="h-3.5 w-3.5" />
              </span>
              <div className="text-xs font-bold text-navy-foreground">Drafting Agent</div>
              <span className="text-[11px] text-navy-muted">— describe the role, it fills the fields below</span>
            </div>
            <div className="relative mt-2.5 flex gap-2">
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g. need someone to build and maintain our website + database"
                className="w-full rounded-lg border border-navy-border bg-black/30 px-3 py-2 text-xs text-navy-foreground placeholder:text-navy-muted/60 outline-none transition-colors focus:border-[color:var(--accent)]/60"
              />
              <button
                onClick={generateDraft}
                disabled={!aiPrompt.trim() || drafting}
                className="glow-crimson inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-3.5 py-2 text-xs font-semibold text-[color:var(--primary-foreground)] transition-all active:scale-95 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" /> {drafting ? "…" : "Draft"}
              </button>
            </div>
          </div>

          {!company && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" /> Create your company profile before posting.
            </div>
          )}

          {/* Basic info + tech stack combined */}
          <div className="glass-panel rounded-xl p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <F label="Title"><I v={form.title} on={(v) => setForm({ ...form, title: v })} /></F>
              <F label="Location"><I v={form.location} on={(v) => setForm({ ...form, location: v })} /></F>
              <F label="Work Mode">
                <Select v={form.work_mode} on={(v) => setForm({ ...form, work_mode: v as JobForm["work_mode"] })}
                  opts={["remote", "hybrid", "onsite"]} />
              </F>
              <F label="Seniority">
                <Select v={form.seniority} on={(v) => setForm({ ...form, seniority: v as JobForm["seniority"] })}
                  opts={["junior", "mid", "senior", "staff", "principal"]} />
              </F>
              <F label="Salary min"><I v={form.salary_min} on={(v) => setForm({ ...form, salary_min: v })} type="number" /></F>
              <F label="Salary max"><I v={form.salary_max} on={(v) => setForm({ ...form, salary_max: v })} type="number" /></F>
            </div>
            <div className="mt-3 border-t border-white/10 pt-3">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-navy-muted">Required Tech Stack</div>
              <TagInput value={form.tech_stack} onChange={(v) => setForm({ ...form, tech_stack: v })} />
            </div>
          </div>

          {/* Description */}
          <div className="glass-panel rounded-xl p-4">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-navy-muted">Description</div>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={4}
              className="w-full rounded-lg border border-navy-border bg-black/30 px-3 py-2 text-sm text-navy-foreground placeholder:text-navy-muted/60 outline-none transition-colors focus:border-[color:var(--accent)]/60"
            />
          </div>

          {/* Interview dates */}
          <div className="glass-panel rounded-xl p-4">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-navy-muted">Interview Dates</div>
              {form.interview_dates.length === 0 && (
                <span className="text-[10px] text-navy-muted">at least 1 required</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <InterviewDateCalendar selected={form.interview_dates} onToggle={toggleInterviewDate} />
              {form.interview_dates.map((d) => (
                <span key={d} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-navy-foreground">
                  {d}
                  <button type="button" onClick={() => removeInterviewDate(d)} className="text-navy-muted transition-colors hover:text-destructive">
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-end pb-1">
            <button
              onClick={submit}
              className="glow-crimson inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-5 py-2.5 text-sm font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5 active:scale-95"
            >
              <Rocket className="h-4 w-4" /> Post Job
            </button>
          </div>
        </div>

        {/* ── Live preview sidebar ── */}
        <div className="hidden lg:block">
          <div className="sticky top-24 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-navy-muted">Live Preview</div>
            <div className="glass-panel relative overflow-hidden rounded-xl p-4 shadow-[0_0_60px_rgba(255,43,43,0.1)]">
              <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[color:var(--accent)]/20 blur-3xl" />
              <div className="relative text-sm font-bold text-navy-foreground">{form.title || "Untitled role"}</div>
              <div className="relative mt-0.5 text-[11px] text-navy-muted">{company?.name ?? "Your company"}</div>

              <div className="relative mt-2.5 space-y-1 text-[11px] text-navy-muted">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 flex-shrink-0" /> {form.location || "—"} · {form.work_mode}
                </div>
                <div className="flex items-center gap-1.5">
                  <Layers className="h-3 w-3 flex-shrink-0" /> {form.seniority} · {form.tech_stack.length} skills
                </div>
                {(form.salary_min || form.salary_max) && (
                  <div className="flex items-center gap-1.5">
                    <Wallet className="h-3 w-3 flex-shrink-0" />
                    {form.salary_min ? `$${Number(form.salary_min).toLocaleString()}` : "?"} – {form.salary_max ? `$${Number(form.salary_max).toLocaleString()}` : "?"}
                  </div>
                )}
              </div>

              {form.tech_stack.length > 0 && (
                <div className="relative mt-2.5 flex flex-wrap gap-1.5">
                  {form.tech_stack.slice(0, 8).map((s) => (
                    <span key={s} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-navy-muted">{s}</span>
                  ))}
                </div>
              )}

              {form.description && (
                <p className="relative mt-2.5 line-clamp-3 text-[11px] leading-relaxed text-navy-muted">{form.description}</p>
              )}

              <div className="relative mt-2.5 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-[10px] text-navy-muted">
                <CalendarPlus className="h-3 w-3" />
                {form.interview_dates.length ? `${form.interview_dates.length} interview date${form.interview_dates.length === 1 ? "" : "s"} set` : "No interview dates yet"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-navy-muted">{label}</div>
      {children}
    </label>
  );
}
function I({ v, on, type = "text", disabled }: { v: string; on: (v: string) => void; type?: string; disabled?: boolean }) {
  return (
    <input
      disabled={disabled}
      type={type}
      value={v}
      onChange={(e) => on(e.target.value)}
      className="w-full rounded-lg border border-navy-border bg-black/30 px-3 py-1.5 text-sm text-navy-foreground placeholder:text-navy-muted/60 outline-none transition-colors focus:border-[color:var(--accent)]/60 disabled:opacity-60"
    />
  );
}
function Select({ v, on, opts }: { v: string; on: (v: string) => void; opts: string[] }) {
  return (
    <select
      value={v}
      onChange={(e) => on(e.target.value)}
      className="w-full rounded-lg border border-navy-border bg-black/30 px-3 py-1.5 text-sm capitalize text-navy-foreground outline-none transition-colors focus:border-[color:var(--accent)]/60"
    >
      {opts.map((o) => <option key={o} value={o} className="bg-neutral-900">{o}</option>)}
    </select>
  );
}

function InterviewDateCalendar({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (date: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Lock background scroll while the modal is open, and restore on close/unmount.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const fmt = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const today = fmt(new Date());
  const monthLabel = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const firstDayIdx = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array(firstDayIdx).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i + 1)),
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-navy-border bg-black/30 px-3 py-1.5 text-xs font-medium text-navy-foreground transition-colors hover:border-[color:var(--accent)]/60"
      >
        <CalendarPlus className="h-3.5 w-3.5 text-[color:var(--accent)]" />
        Add interview date
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="glass-panel w-full max-w-xs rounded-xl border border-navy-border bg-neutral-950 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1))}
                className="rounded-md px-2 py-1 text-sm text-navy-muted transition-colors hover:bg-white/10 hover:text-navy-foreground"
              >
                ‹
              </button>
              <div className="text-sm font-semibold text-navy-foreground">{monthLabel}</div>
              <button
                type="button"
                onClick={() => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1))}
                className="rounded-md px-2 py-1 text-sm text-navy-muted transition-colors hover:bg-white/10 hover:text-navy-foreground"
              >
                ›
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <div key={i} className="text-[10px] font-medium text-navy-muted">{d}</div>
              ))}
              {cells.map((d, i) => {
                if (!d) return <div key={i} />;
                const key = fmt(d);
                const isPast = key < today;
                const isSelected = selected.includes(key);
                const isToday = key === today;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={isPast}
                    onClick={() => onToggle(key)}
                    className={[
                      "flex h-8 w-8 items-center justify-center rounded-full text-xs transition-all",
                      isPast
                        ? "cursor-not-allowed text-navy-muted/30"
                        : isSelected
                        ? "glow-crimson bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] font-semibold text-[color:var(--primary-foreground)]"
                        : isToday
                        ? "border border-[color:var(--accent)]/60 text-navy-foreground hover:bg-white/10"
                        : "text-navy-foreground hover:bg-white/10",
                    ].join(" ")}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-[10px] text-navy-muted">Tap a date to add or remove it</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-navy-foreground transition-colors hover:bg-white/20"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}