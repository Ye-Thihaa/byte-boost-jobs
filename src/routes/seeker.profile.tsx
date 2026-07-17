import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { TagInput } from "@/components/tag-input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { triggerEmbed } from "@/lib/trigger-embed";

export const Route = createFileRoute("/seeker/profile")({ component: Page });

type WorkExp = { company: string; role: string; duration: string; description: string };
type Edu = { institution: string; degree: string; year: string };
type CVForm = {
  full_name: string; location: string; years_experience: number; primary_role: string;
  tech_stack: string[]; work_experience: WorkExp[]; education: Edu[];
  portfolio_url: string; github_url: string; linkedin_url: string; available_for_work: boolean;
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
  const [form, setForm] = useState<CVForm>(empty);
  useEffect(() => {
    if (cv) setForm({
      full_name: cv.full_name ?? "", location: cv.location ?? "",
      years_experience: cv.years_experience ?? 0, primary_role: cv.primary_role ?? "",
      tech_stack: cv.tech_stack ?? [],
      work_experience: (cv.work_experience as WorkExp[]) ?? [],
      education: (cv.education as Edu[]) ?? [],
      portfolio_url: cv.portfolio_url ?? "", github_url: cv.github_url ?? "",
      linkedin_url: cv.linkedin_url ?? "", available_for_work: cv.available_for_work ?? false,
    });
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

    // Fire-and-forget: re-normalize + re-embed since the CV content changed.
    // Deliberately NOT awaited — embedding takes a few seconds (Claude +
    // Gemini round trip) and shouldn't hold up the save confirmation.
    if (data?.id) {
      triggerEmbed("cvs", data.id);
    }
  };

  const toggleAvailable = async (v: boolean) => {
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

  // Explicit, user-triggered request to run the GitHub skill verification
  // agent. Separate from save() on purpose: verification calls the GitHub
  // API + Claude for project review, so it shouldn't silently re-fire on
  // every unrelated CV save — only when the person actually asks for it.
  const requestVerification = async () => {
    if (!form.github_url.trim()) return;
    setVerifying(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("verification_requests" as any)
        .insert({ candidate_id: u.user!.id });
      if (error) throw error;
      toast.success("Verification requested — check back in a moment for results.");
    } catch (err: any) {
      toast.error(err.message ?? "Failed to request verification");
    } finally {
      setVerifying(false);
    }
  };

  if (!ready) return null;

  return (
    <AppShell role="job_seeker">
      <div className="mb-6">
        <h1 className="font-mono text-lg font-semibold">~/profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">canonical CV template — structured, not free-text.</p>
      </div>

      <div className="mb-6 flex items-center justify-between rounded-md border border-border bg-card p-4">
        <div>
          <div className="font-mono text-xs text-muted-foreground">availability_status</div>
          <div className="mt-0.5 font-mono text-sm">
            {form.available_for_work ? (
              <span className="text-[color:var(--success)]">● available_for_work = true</span>
            ) : (
              <span className="text-muted-foreground">○ available_for_work = false</span>
            )}
          </div>
        </div>
        <Switch checked={form.available_for_work} onCheckedChange={toggleAvailable} />
      </div>

      {isLoading ? (
        <div className="font-mono text-sm text-muted-foreground">loading...</div>
      ) : (
        <div className="space-y-6">
          <Section title="identity">
            <Grid>
              <Field label="full_name"><Input value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} /></Field>
              <Field label="location"><Input value={form.location} onChange={(v) => setForm({ ...form, location: v })} placeholder="Berlin, DE" /></Field>
              <Field label="primary_role"><Input value={form.primary_role} onChange={(v) => setForm({ ...form, primary_role: v })} placeholder="Backend Developer" /></Field>
              <Field label="years_experience">
                <Input type="number" value={String(form.years_experience)} onChange={(v) => setForm({ ...form, years_experience: parseInt(v) || 0 })} />
              </Field>
            </Grid>
          </Section>

          <Section title="tech_stack[]">
            <TagInput value={form.tech_stack} onChange={(v) => setForm({ ...form, tech_stack: v })} placeholder="react, typescript, postgres..." />
          </Section>

          <Section title="work_experience[]" action={
            <button onClick={() => setForm({ ...form, work_experience: [...form.work_experience, { company: "", role: "", duration: "", description: "" }] })}
              className="inline-flex items-center gap-1 rounded-sm border border-border px-2 py-1 font-mono text-xs hover:bg-secondary">
              <Plus className="h-3 w-3" /> push
            </button>
          }>
            {form.work_experience.length === 0 && <Empty>[]</Empty>}
            {form.work_experience.map((w, i) => (
              <div key={i} className="rounded-sm border border-border bg-background p-3">
                <Grid>
                  <Field label="company"><Input value={w.company} onChange={(v) => updateArr(setForm, "work_experience", i, { ...w, company: v })} /></Field>
                  <Field label="role"><Input value={w.role} onChange={(v) => updateArr(setForm, "work_experience", i, { ...w, role: v })} /></Field>
                  <Field label="duration"><Input value={w.duration} onChange={(v) => updateArr(setForm, "work_experience", i, { ...w, duration: v })} placeholder="2021 - 2023" /></Field>
                </Grid>
                <Field label="description" className="mt-2">
                  <textarea value={w.description} onChange={(e) => updateArr(setForm, "work_experience", i, { ...w, description: e.target.value })}
                    rows={2}
                    className="w-full rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-xs outline-none focus:border-[color:var(--link)]" />
                </Field>
                <div className="mt-2 flex justify-end">
                  <button onClick={() => setForm((f) => ({ ...f, work_experience: f.work_experience.filter((_, j) => j !== i) }))}
                    className="inline-flex items-center gap-1 font-mono text-xs text-destructive hover:underline">
                    <Trash2 className="h-3 w-3" /> pop
                  </button>
                </div>
              </div>
            ))}
          </Section>

          <Section title="education[]" action={
            <button onClick={() => setForm({ ...form, education: [...form.education, { institution: "", degree: "", year: "" }] })}
              className="inline-flex items-center gap-1 rounded-sm border border-border px-2 py-1 font-mono text-xs hover:bg-secondary">
              <Plus className="h-3 w-3" /> push
            </button>
          }>
            {form.education.length === 0 && <Empty>[]</Empty>}
            {form.education.map((e, i) => (
              <div key={i} className="rounded-sm border border-border bg-background p-3">
                <Grid>
                  <Field label="institution"><Input value={e.institution} onChange={(v) => updateArr(setForm, "education", i, { ...e, institution: v })} /></Field>
                  <Field label="degree"><Input value={e.degree} onChange={(v) => updateArr(setForm, "education", i, { ...e, degree: v })} /></Field>
                  <Field label="year"><Input value={e.year} onChange={(v) => updateArr(setForm, "education", i, { ...e, year: v })} /></Field>
                </Grid>
                <div className="mt-2 flex justify-end">
                  <button onClick={() => setForm((f) => ({ ...f, education: f.education.filter((_, j) => j !== i) }))}
                    className="inline-flex items-center gap-1 font-mono text-xs text-destructive hover:underline">
                    <Trash2 className="h-3 w-3" /> pop
                  </button>
                </div>
              </div>
            ))}
          </Section>

          <Section title="links">
            <Grid>
              <Field label="portfolio_url"><Input value={form.portfolio_url} onChange={(v) => setForm({ ...form, portfolio_url: v })} placeholder="https://" /></Field>
              <Field label="github_url">
                <div className="flex gap-2">
                  <Input value={form.github_url} onChange={(v) => setForm({ ...form, github_url: v })} placeholder="https://github.com/..." />
                  <button
                    type="button"
                    onClick={requestVerification}
                    disabled={!form.github_url.trim() || verifying}
                    className="whitespace-nowrap rounded-sm border border-[color:var(--link)] px-2 py-1.5 font-mono text-xs text-[color:var(--link)] hover:bg-[color:var(--link)]/10 disabled:opacity-40"
                  >
                    {verifying ? "verifying..." : "$ verify"}
                  </button>
                </div>
              </Field>
              <Field label="linkedin_url"><Input value={form.linkedin_url} onChange={(v) => setForm({ ...form, linkedin_url: v })} placeholder="https://linkedin.com/in/..." /></Field>
            </Grid>
          </Section>

          <div className="sticky bottom-4 z-10 flex justify-end">
            <button onClick={save}
              className="rounded-sm border border-[color:var(--success)] bg-[color:var(--success)]/10 px-5 py-2 font-mono text-sm text-[color:var(--success)] hover:bg-[color:var(--success)]/20">
              $ git commit -m "update cv"
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function updateArr<K extends "work_experience" | "education">(
  setForm: React.Dispatch<React.SetStateAction<CVForm>>,
  key: K, i: number, item: CVForm[K][number],
) {
  setForm((f) => ({ ...f, [key]: f[key].map((x, j) => (j === i ? item : x)) }) as CVForm);
}

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-md border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-mono text-xs font-semibold text-[color:var(--link)]">{title}</h2>
        {action}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2">{children}</div>;
}
function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={"block " + (className ?? "")}>
      <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      {children}
    </label>
  );
}
function Input({ value, onChange, placeholder, type = "text" }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <input
      type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
      className="w-full rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-xs outline-none focus:border-[color:var(--link)]"
    />
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-xs text-muted-foreground">{children}</div>;
}