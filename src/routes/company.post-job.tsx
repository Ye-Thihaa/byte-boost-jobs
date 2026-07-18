import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { TagInput } from "@/components/tag-input";
import { toast } from "sonner";
import { triggerEmbed } from "@/lib/trigger-embed";
import { Sparkles, X, CalendarPlus } from "lucide-react";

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
  const [dateInput, setDateInput] = useState("");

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

  const addInterviewDate = () => {
    if (!dateInput) return;
    if (form.interview_dates.includes(dateInput)) {
      toast.info("That date is already added.");
      return;
    }
    setForm((f) => ({
      ...f,
      interview_dates: [...f.interview_dates, dateInput].sort(),
    }));
    setDateInput("");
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
    const { data, error } = await supabase
      .from("jobs")
      .insert({
        company_id: company.id, posted_by: u.user!.id,
        title: form.title, location: form.location, work_mode: form.work_mode,
        seniority: form.seniority, tech_stack: form.tech_stack, description: form.description,
        salary_min: form.salary_min ? parseInt(form.salary_min) : null,
        salary_max: form.salary_max ? parseInt(form.salary_max) : null,
        interview_dates: form.interview_dates,
      })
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
      <h1 className="mb-4 font-mono text-lg font-semibold">~/post_job</h1>

      <div className="mb-4 max-w-3xl rounded-md border border-[color:var(--link)]/30 bg-[color:var(--link)]/5 p-5">
        <div className="mb-2 flex items-center gap-1.5 font-mono text-xs font-semibold text-[color:var(--link)]">
          <Sparkles className="h-3.5 w-3.5" /> not sure what to write? describe the role in plain English
        </div>
        <textarea
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          rows={3}
          placeholder="e.g. we need someone to build and maintain our website, make sure it doesn't crash, and can also help with our database"
          className="w-full rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-xs outline-none focus:border-[color:var(--link)]"
        />
        <div className="mt-2 flex justify-end">
          <button
            onClick={generateDraft}
            disabled={!aiPrompt.trim() || drafting}
            className="rounded-sm border border-[color:var(--link)] px-3 py-1.5 font-mono text-xs text-[color:var(--link)] hover:bg-[color:var(--link)]/10 disabled:opacity-50"
          >
            {drafting ? "generating..." : "$ generate draft"}
          </button>
        </div>
        <p className="mt-2 font-mono text-[10px] text-muted-foreground">
          fills in title, tech stack, seniority, and description below — review and edit before posting. salary, location, and work mode are still up to you.
        </p>
      </div>

      <div className="max-w-3xl space-y-4 rounded-md border border-border bg-card p-5">
        {!company && <div className="rounded-sm border border-destructive/50 bg-destructive/10 p-2 font-mono text-xs text-destructive">// warn: create company profile before posting</div>}
        <div className="grid gap-3 sm:grid-cols-2">
          <F label="title"><I v={form.title} on={(v) => setForm({ ...form, title: v })} /></F>
          <F label="company"><I v={company?.name ?? "(auto-filled)"} on={() => {}} disabled /></F>
          <F label="location"><I v={form.location} on={(v) => setForm({ ...form, location: v })} /></F>
          <F label="work_mode">
            <Select v={form.work_mode} on={(v) => setForm({ ...form, work_mode: v as JobForm["work_mode"] })}
              opts={["remote", "hybrid", "onsite"]} />
          </F>
          <F label="seniority">
            <Select v={form.seniority} on={(v) => setForm({ ...form, seniority: v as JobForm["seniority"] })}
              opts={["junior", "mid", "senior", "staff", "principal"]} />
          </F>
          <F label="salary_min (usd)"><I v={form.salary_min} on={(v) => setForm({ ...form, salary_min: v })} type="number" /></F>
          <F label="salary_max (usd)"><I v={form.salary_max} on={(v) => setForm({ ...form, salary_max: v })} type="number" /></F>
        </div>
        <F label="required_tech_stack[]">
          <TagInput value={form.tech_stack} onChange={(v) => setForm({ ...form, tech_stack: v })} />
        </F>
        <F label="description">
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={8}
            className="w-full rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-sm outline-none focus:border-[color:var(--link)]" />
        </F>

        <F label="interview_dates[] — candidates will pick from these when applying">
          <div className="flex gap-2">
            <input
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-sm outline-none focus:border-[color:var(--link)]"
            />
            <button
              type="button"
              onClick={addInterviewDate}
              disabled={!dateInput}
              className="inline-flex items-center gap-1 rounded-sm border border-[color:var(--link)] px-2 py-1.5 font-mono text-xs text-[color:var(--link)] hover:bg-[color:var(--link)]/10 disabled:opacity-40"
            >
              <CalendarPlus className="h-3 w-3" /> add date
            </button>
          </div>
          {form.interview_dates.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {form.interview_dates.map((d) => (
                <span key={d} className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-2 py-1 font-mono text-xs">
                  {d}
                  <button type="button" onClick={() => removeInterviewDate(d)} className="text-muted-foreground hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          {form.interview_dates.length === 0 && (
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">// at least one date required before posting</p>
          )}
        </F>

        <div className="flex justify-end">
          <button onClick={submit}
            className="rounded-sm border border-[color:var(--success)] bg-[color:var(--success)]/10 px-4 py-2 font-mono text-sm text-[color:var(--success)] hover:bg-[color:var(--success)]/20">
            $ post_job
          </button>
        </div>
      </div>
    </AppShell>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>{children}</label>;
}
function I({ v, on, type = "text", disabled }: { v: string; on: (v: string) => void; type?: string; disabled?: boolean }) {
  return <input disabled={disabled} type={type} value={v} onChange={(e) => on(e.target.value)}
    className="w-full rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-sm outline-none focus:border-[color:var(--link)] disabled:opacity-60" />;
}
function Select({ v, on, opts }: { v: string; on: (v: string) => void; opts: string[] }) {
  return (
    <select value={v} onChange={(e) => on(e.target.value)}
      className="w-full rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-sm outline-none focus:border-[color:var(--link)]">
      {opts.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}