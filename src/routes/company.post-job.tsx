import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { TagInput } from "@/components/tag-input";
import { toast } from "sonner";
import { triggerEmbed } from "@/lib/trigger-embed";

export const Route = createFileRoute("/company/post-job")({ component: Page });

type JobForm = {
  title: string; location: string; work_mode: "remote" | "hybrid" | "onsite";
  seniority: "junior" | "mid" | "senior" | "staff" | "principal";
  tech_stack: string[]; description: string; salary_min: string; salary_max: string;
};

const empty: JobForm = {
  title: "", location: "", work_mode: "remote", seniority: "mid",
  tech_stack: [], description: "", salary_min: "", salary_max: "",
};

function Page() {
  const { ready } = useRequireRole("company");
  const navigate = useNavigate();
  const [form, setForm] = useState<JobForm>(empty);
  const { data: company } = useQuery({
    queryKey: ["my-company"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("companies").select("*").eq("owner_id", u.user!.id).maybeSingle();
      return data;
    },
  });
  const submit = async () => {
    if (!company) return toast.error("create your company profile first");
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