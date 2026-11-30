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
  Globe,
  Linkedin,
  Briefcase,
  GraduationCap,
  MapPin,
  Sparkles,
  Layers,
  Award,
  Mail,
  Phone,
  DollarSign,
  Languages as LanguagesIcon,
  FileText,
  UploadCloud,
  Wand2,
  Code2,
  Palette,
  School,
  Stethoscope,
  Calculator,
  Megaphone,
  Handshake,
  Users,
  Cog,
  BadgeCheck,
  FolderGit2,
  X,
} from "lucide-react";
import { triggerEmbed } from "@/lib/trigger-embed";

export const Route = createFileRoute("/seeker/profile")({ component: Page });

const ANALYZE_WEBHOOK = "https://apocalyps333.app.n8n.cloud/webhook/cv-analyze";
const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 90000; // give up after ~90s and let them check back later
const RESUME_BUCKET = "resumes";

// ─────────────────────────────────────────────────────────────────────────
// Profession registry — the only place you touch to support a new
// profession. Each entry defines the extra fields that appear once that
// profession is selected. `type` drives which input renders:
//   text  -> single-line input
//   url   -> single-line input, rendered as a link in view mode
//   tags  -> TagInput (chip list)
//   textarea -> multi-line
// ─────────────────────────────────────────────────────────────────────────
type ProfessionFieldType = "text" | "url" | "tags" | "textarea";
type ProfessionFieldDef = { key: string; label: string; type: ProfessionFieldType; placeholder?: string };
type ProfessionConfig = { label: string; icon: React.ReactNode; fields: ProfessionFieldDef[] };

const PROFESSION_CONFIGS: Record<string, ProfessionConfig> = {
  software_engineer: {
    label: "Software Engineer / Developer",
    icon: <Code2 className="h-4 w-4" />,
    fields: [
      { key: "github_url", label: "GitHub URL", type: "url", placeholder: "https://github.com/..." },
      { key: "programming_languages", label: "Programming Languages", type: "tags", placeholder: "typescript, python, go..." },
    ],
  },
  designer: {
    label: "Designer",
    icon: <Palette className="h-4 w-4" />,
    fields: [
      { key: "behance_url", label: "Behance URL", type: "url", placeholder: "https://behance.net/..." },
      { key: "dribbble_url", label: "Dribbble URL", type: "url", placeholder: "https://dribbble.com/..." },
      { key: "figma_url", label: "Figma Portfolio URL", type: "url", placeholder: "https://figma.com/@..." },
    ],
  },
  teacher: {
    label: "Teacher / Educator",
    icon: <School className="h-4 w-4" />,
    fields: [
      { key: "teaching_subjects", label: "Teaching Subjects", type: "tags", placeholder: "math, physics, english..." },
      { key: "teaching_experience", label: "Grade Levels & Curricula", type: "textarea", placeholder: "e.g. IGCSE Grades 9-11, IB MYP..." },
    ],
  },
  nurse: {
    label: "Nurse / Healthcare",
    icon: <Stethoscope className="h-4 w-4" />,
    fields: [
      { key: "medical_license", label: "Medical / Nursing License No.", type: "text" },
      { key: "hospital_experience", label: "Clinical / Hospital Experience", type: "textarea", placeholder: "Wards, specialties, patient load..." },
    ],
  },
  accountant: {
    label: "Accountant / Finance",
    icon: <Calculator className="h-4 w-4" />,
    fields: [
      { key: "cpa_license", label: "CPA / Professional License No.", type: "text" },
      { key: "accounting_software", label: "Accounting Software", type: "tags", placeholder: "quickbooks, sap, xero..." },
    ],
  },
  marketing: {
    label: "Marketing",
    icon: <Megaphone className="h-4 w-4" />,
    fields: [
      { key: "campaigns", label: "Notable Campaigns", type: "textarea", placeholder: "What you ran and the results..." },
      { key: "marketing_tools", label: "SEO / Analytics Tools", type: "tags", placeholder: "google analytics, semrush, hubspot..." },
    ],
  },
  sales: {
    label: "Sales",
    icon: <Handshake className="h-4 w-4" />,
    fields: [
      { key: "quota_performance", label: "Quota / Target Performance", type: "text", placeholder: "e.g. 120% of annual quota" },
      { key: "crm_tools", label: "CRM Tools", type: "tags", placeholder: "salesforce, hubspot..." },
    ],
  },
  hr: {
    label: "Human Resources",
    icon: <Users className="h-4 w-4" />,
    fields: [
      { key: "hris_tools", label: "HR Systems (HRIS)", type: "tags", placeholder: "workday, bamboohr..." },
      { key: "recruitment_focus", label: "Recruitment / HR Focus Areas", type: "textarea", placeholder: "Talent acquisition, comp & benefits..." },
    ],
  },
  mechanical_engineer: {
    label: "Mechanical Engineer",
    icon: <Cog className="h-4 w-4" />,
    fields: [
      { key: "cad_tools", label: "CAD Software", type: "tags", placeholder: "solidworks, autocad, catia..." },
      { key: "engineering_license", label: "Engineering License (e.g. PE)", type: "text" },
    ],
  },
  other: {
    label: "Other / General",
    icon: <Sparkles className="h-4 w-4" />,
    fields: [],
  },
};

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Freelance", "Internship"];
const WORK_MODES = ["Remote", "Hybrid", "On-site"];
const PROFICIENCIES = ["Basic", "Conversational", "Fluent", "Native"];

type WorkExp = { company: string; role: string; duration: string; description: string };
type Edu = { institution: string; degree: string; year: string };
type Cert = { name: string; issuer: string; year: string };
type Lang = { language: string; proficiency: string };
type Project = { name: string; description: string; url: string };

type CVForm = {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  headline: string; // e.g. "Senior Accountant", "Registered Nurse"
  profession: string; // key into PROFESSION_CONFIGS
  years_experience: number;
  professional_summary: string;
  work_experience: WorkExp[];
  education: Edu[];
  skills_technical: string[];
  skills_soft: string[];
  certifications: Cert[];
  languages: Lang[];
  projects: Project[];
  portfolio_url: string;
  linkedin_url: string;
  resume_url: string;
  job_type: string;
  work_mode: string;
  salary_expectation: string;
  available_for_work: boolean;
  profession_fields: Record<string, string | string[]>;
};

const empty: CVForm = {
  full_name: "", email: "", phone: "", location: "", headline: "", profession: "other",
  years_experience: 0, professional_summary: "",
  work_experience: [], education: [], skills_technical: [], skills_soft: [],
  certifications: [], languages: [], projects: [],
  portfolio_url: "", linkedin_url: "", resume_url: "",
  job_type: "", work_mode: "", salary_expectation: "",
  available_for_work: false, profession_fields: {},
};

function formFromCv(cv: any): CVForm {
  return {
    full_name: cv?.full_name ?? "", email: cv?.email ?? "", phone: cv?.phone ?? "",
    location: cv?.location ?? "", headline: cv?.headline ?? cv?.primary_role ?? "",
    profession: cv?.profession ?? "other",
    years_experience: cv?.years_experience ?? 0,
    professional_summary: cv?.professional_summary ?? "",
    work_experience: (cv?.work_experience as WorkExp[]) ?? [],
    education: (cv?.education as Edu[]) ?? [],
    skills_technical: cv?.skills_technical ?? cv?.tech_stack ?? [],
    skills_soft: cv?.skills_soft ?? [],
    certifications: (cv?.certifications as Cert[]) ?? [],
    languages: (cv?.languages as Lang[]) ?? [],
    projects: (cv?.projects as Project[]) ?? [],
    portfolio_url: cv?.portfolio_url ?? "", linkedin_url: cv?.linkedin_url ?? "",
    resume_url: cv?.resume_url ?? "",
    job_type: cv?.job_type ?? "", work_mode: cv?.work_mode ?? "",
    salary_expectation: cv?.salary_expectation ?? "",
    available_for_work: cv?.available_for_work ?? false,
    profession_fields: (cv?.profession_fields as Record<string, string | string[]>) ?? {},
  };
}

function Page() {
  const { ready } = useRequireRole("job_seeker");
  const qc = useQueryClient();
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState<any | null>(null); // extracted_data awaiting review
  const [mode, setMode] = useState<"view" | "edit">("edit");
  const analyzePollRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  useEffect(() => {
    return () => {
      if (analyzePollRef.current) clearInterval(analyzePollRef.current);
    };
  }, []);

  const [form, setForm] = useState<CVForm>(empty);
  useEffect(() => {
    if (cv) {
      setForm(formFromCv(cv));
      setMode("view");
    } else {
      setMode("edit");
    }
  }, [cv]);

  const save = async () => {
    const { data: u } = await supabase.auth.getUser();
    const payload = { ...form, user_id: u.user!.id };

    const { data, error } = await supabase.from("cvs").upsert(payload, { onConflict: "user_id" }).select().single();
    if (error) return toast.error(error.message);

    toast.success("Profile saved");
    qc.invalidateQueries({ queryKey: ["my-cv"] });
    setMode("view");

    // Fire-and-forget re-embed since profile content changed.
    if (data?.id) triggerEmbed("cvs", data.id);
  };

  const toggleAvailable = async () => {
    const v = !form.available_for_work;
    setForm((f) => ({ ...f, available_for_work: v }));
    if (cv) {
      const { error } = await supabase.from("cvs").update({ available_for_work: v }).eq("id", cv.id);
      if (error) toast.error(error.message);
    }
  };

  const cancelEdit = () => {
    if (cv) setForm(formFromCv(cv));
    setMode("view");
  };

  // ── Resume upload + AI CV analyzer ─────────────────────────────────────
  const uploadResume = async (file: File) => {
    if (!/\.(pdf|docx)$/i.test(file.name)) {
      toast.error("Please upload a PDF or DOCX file.");
      return;
    }
    const { data: u } = await supabase.auth.getUser();
    const path = `${u.user!.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from(RESUME_BUCKET).upload(path, file, { upsert: true });
    if (error) return toast.error(error.message);
    const { data: pub } = supabase.storage.from(RESUME_BUCKET).getPublicUrl(path);
    setForm((f) => ({ ...f, resume_url: pub.publicUrl }));
    toast.success("Resume uploaded — you can now analyze it with AI.");
  };

  const pollForAnalysis = (requestId: string) => {
    const startedAt = Date.now();
    analyzePollRef.current = setInterval(async () => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        if (analyzePollRef.current) clearInterval(analyzePollRef.current);
        analyzePollRef.current = null;
        setAnalyzing(false);
        toast.info("Still processing — check back in a bit and refresh.");
        return;
      }
      const { data, error } = await supabase
        .from("resume_analysis_requests" as any)
        .select("status, extracted_data")
        .eq("id", requestId)
        .maybeSingle();
      if (error) { console.error("Failed to poll analysis status:", error); return; }
      if ((data as any)?.status === "done") {
        if (analyzePollRef.current) clearInterval(analyzePollRef.current);
        analyzePollRef.current = null;
        setAnalyzing(false);
        setAnalyzed((data as any).extracted_data ?? {});
        toast.success("Resume analyzed — review the extracted details below.");
      }
    }, POLL_INTERVAL_MS);
  };

  const requestAnalysis = async () => {
    if (!form.resume_url) return;
    setAnalyzing(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("resume_analysis_requests" as any)
        .insert({ candidate_id: u.user!.id, resume_url: form.resume_url })
        .select()
        .single();
      if (error) throw error;
      const requestId = (data as any).id;

      fetch(ANALYZE_WEBHOOK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "INSERT",
          table: "resume_analysis_requests",
          record: { id: requestId, candidate_id: u.user!.id, resume_url: form.resume_url },
        }),
      }).catch((err) => console.error("Failed to trigger analyze webhook:", err));

      toast.success("Analyzing your resume — this usually takes under a minute.");
      pollForAnalysis(requestId);
    } catch (err: any) {
      setAnalyzing(false);
      toast.error(err.message ?? "Failed to start analysis");
    }
  };

  // Merge accepted fields from the AI extraction into the live form. Called
  // from the review panel once the person confirms what to keep.
  const applyExtracted = (accepted: Record<string, any>) => {
    setForm((f) => ({
      ...f,
      ...accepted,
      profession_fields: { ...f.profession_fields, ...(accepted.profession_fields ?? {}) },
    }));
    setAnalyzed(null);
    setMode("edit");
    toast.success("Applied — review the form and save when ready.");
  };

  if (!ready) return null;

  return (
    <AppShell role="job_seeker">
      <Hero form={form} onToggleAvailable={toggleAvailable} onEdit={() => setMode("edit")} showEdit={mode === "view"} />

      {isLoading ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Loading profile…</div>
      ) : (
        <>
          {!cv && mode === "edit" && (
            <ResumeImportBanner
              resumeUrl={form.resume_url}
              analyzing={analyzing}
              onUpload={uploadResume}
              onAnalyze={requestAnalysis}
            />
          )}

          {analyzed && <AnalyzedReviewPanel data={analyzed} onApply={applyExtracted} onDismiss={() => setAnalyzed(null)} />}

          {mode === "view" ? (
            <ProfileView form={form} />
          ) : (
            <div className="mt-5 space-y-4">
              <Card title="Resume">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary">
                    <UploadCloud className="h-3.5 w-3.5" />
                    {form.resume_url ? "Replace resume" : "Upload resume (PDF/DOCX)"}
                    <input
                      type="file"
                      accept=".pdf,.docx"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && uploadResume(e.target.files[0])}
                    />
                  </label>
                  {form.resume_url && (
                    <a href={form.resume_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[color:var(--link)] hover:underline">
                      <FileText className="h-3.5 w-3.5" /> View current resume
                    </a>
                  )}
                  {form.resume_url && (
                    <button
                      type="button"
                      onClick={requestAnalysis}
                      disabled={analyzing}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--accent)]/50 px-3 py-2 text-xs font-semibold text-[color:var(--accent)] hover:bg-[color:var(--accent)]/10 disabled:opacity-40"
                    >
                      <Wand2 className="h-3.5 w-3.5" /> {analyzing ? "Analyzing…" : "Analyze with AI"}
                    </button>
                  )}
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Upload your resume and let AI fill in the fields below — you'll review everything before it's saved.
                </p>
              </Card>

              <Card title="Personal Information">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Full name"><Input value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} /></Field>
                  <Field label="Job title / Headline"><Input value={form.headline} onChange={(v) => setForm({ ...form, headline: v })} placeholder="e.g. Senior Accountant" /></Field>
                  <Field label="Email"><Input type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} /></Field>
                  <Field label="Phone"><Input value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} /></Field>
                  <Field label="Location"><Input value={form.location} onChange={(v) => setForm({ ...form, location: v })} placeholder="Yangon, MM" /></Field>
                  <Field label="Years of experience">
                    <Input type="number" value={String(form.years_experience)} onChange={(v) => setForm({ ...form, years_experience: parseInt(v) || 0 })} />
                  </Field>
                </div>
              </Card>

              <Card title="Profession">
                <Field label="Select your profession">
                  <select
                    value={form.profession}
                    onChange={(e) => setForm({ ...form, profession: e.target.value })}
                    className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
                  >
                    {Object.entries(PROFESSION_CONFIGS).map(([key, cfg]) => (
                      <option key={key} value={key}>{cfg.label}</option>
                    ))}
                  </select>
                </Field>
                <p className="mt-1.5 text-[11px] text-muted-foreground">This unlocks fields specific to your field below.</p>
              </Card>

              <Card title="Professional Summary">
                <textarea
                  value={form.professional_summary}
                  onChange={(e) => setForm({ ...form, professional_summary: e.target.value })}
                  rows={4}
                  placeholder="A short pitch — who you are, your strengths, what you're looking for..."
                  className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
                />
              </Card>

              {PROFESSION_CONFIGS[form.profession]?.fields.length > 0 && (
                <Card title={PROFESSION_CONFIGS[form.profession].label} icon={PROFESSION_CONFIGS[form.profession].icon}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {PROFESSION_CONFIGS[form.profession].fields.map((fdef) => (
                      <ProfessionFieldInput
                        key={fdef.key}
                        def={fdef}
                        value={form.profession_fields[fdef.key]}
                        onChange={(v) => setForm({ ...form, profession_fields: { ...form.profession_fields, [fdef.key]: v } })}
                      />
                    ))}
                  </div>
                </Card>
              )}

              <Card title="Skills" icon={<Sparkles className="h-4 w-4" />}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Technical / hard skills</p>
                    <TagInput value={form.skills_technical} onChange={(v) => setForm({ ...form, skills_technical: v })} placeholder="excel, salesforce, welding..." />
                  </div>
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Soft skills</p>
                    <TagInput value={form.skills_soft} onChange={(v) => setForm({ ...form, skills_soft: v })} placeholder="leadership, communication..." />
                  </div>
                </div>
              </Card>

              <div className="grid gap-4 lg:grid-cols-2">
                <Card
                  title="Work Experience"
                  icon={<Briefcase className="h-4 w-4" />}
                  action={
                    <AddButton onClick={() => setForm({ ...form, work_experience: [...form.work_experience, { company: "", role: "", duration: "", description: "" }] })} label="Add role" />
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
                        <RemoveRow onClick={() => setForm((f) => ({ ...f, work_experience: f.work_experience.filter((_, j) => j !== i) }))} />
                      </div>
                    ))}
                  </div>
                </Card>

                <Card
                  title="Education"
                  icon={<GraduationCap className="h-4 w-4" />}
                  action={<AddButton onClick={() => setForm({ ...form, education: [...form.education, { institution: "", degree: "", year: "" }] })} label="Add entry" />}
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
                        <RemoveRow onClick={() => setForm((f) => ({ ...f, education: f.education.filter((_, j) => j !== i) }))} />
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <Card
                  title="Certifications"
                  icon={<BadgeCheck className="h-4 w-4" />}
                  action={<AddButton onClick={() => setForm({ ...form, certifications: [...form.certifications, { name: "", issuer: "", year: "" }] })} label="Add" />}
                >
                  {form.certifications.length === 0 && <Empty>No certifications added yet.</Empty>}
                  <div className="space-y-3">
                    {form.certifications.map((c, i) => (
                      <div key={i} className="rounded-xl border border-border bg-background p-3">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <Field label="Certification" className="sm:col-span-2"><Input value={c.name} onChange={(v) => updateArr(setForm, "certifications", i, { ...c, name: v })} /></Field>
                          <Field label="Year"><Input value={c.year} onChange={(v) => updateArr(setForm, "certifications", i, { ...c, year: v })} /></Field>
                          <Field label="Issuer" className="sm:col-span-3"><Input value={c.issuer} onChange={(v) => updateArr(setForm, "certifications", i, { ...c, issuer: v })} /></Field>
                        </div>
                        <RemoveRow onClick={() => setForm((f) => ({ ...f, certifications: f.certifications.filter((_, j) => j !== i) }))} />
                      </div>
                    ))}
                  </div>
                </Card>

                <Card
                  title="Languages"
                  icon={<LanguagesIcon className="h-4 w-4" />}
                  action={<AddButton onClick={() => setForm({ ...form, languages: [...form.languages, { language: "", proficiency: "Conversational" }] })} label="Add" />}
                >
                  {form.languages.length === 0 && <Empty>No languages added yet.</Empty>}
                  <div className="space-y-3">
                    {form.languages.map((l, i) => (
                      <div key={i} className="flex items-center gap-2 rounded-xl border border-border bg-background p-3">
                        <Input value={l.language} onChange={(v) => updateArr(setForm, "languages", i, { ...l, language: v })} placeholder="Burmese" />
                        <select
                          value={l.proficiency}
                          onChange={(e) => updateArr(setForm, "languages", i, { ...l, proficiency: e.target.value })}
                          className="rounded-lg border border-input bg-card px-2 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
                        >
                          {PROFICIENCIES.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                        <button onClick={() => setForm((f) => ({ ...f, languages: f.languages.filter((_, j) => j !== i) }))} className="text-destructive hover:opacity-70">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <Card
                title="Projects (optional)"
                icon={<FolderGit2 className="h-4 w-4" />}
                action={<AddButton onClick={() => setForm({ ...form, projects: [...form.projects, { name: "", description: "", url: "" }] })} label="Add project" />}
              >
                {form.projects.length === 0 && <Empty>No projects added yet.</Empty>}
                <div className="space-y-3">
                  {form.projects.map((p, i) => (
                    <div key={i} className="rounded-xl border border-border bg-background p-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Project name"><Input value={p.name} onChange={(v) => updateArr(setForm, "projects", i, { ...p, name: v })} /></Field>
                        <Field label="Link"><Input value={p.url} onChange={(v) => updateArr(setForm, "projects", i, { ...p, url: v })} placeholder="https://" /></Field>
                      </div>
                      <Field label="Description" className="mt-3">
                        <textarea
                          value={p.description}
                          onChange={(e) => updateArr(setForm, "projects", i, { ...p, description: e.target.value })}
                          rows={2}
                          className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
                        />
                      </Field>
                      <RemoveRow onClick={() => setForm((f) => ({ ...f, projects: f.projects.filter((_, j) => j !== i) }))} />
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="Portfolio & Social Links">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Portfolio / Website URL (optional)"><Input value={form.portfolio_url} onChange={(v) => setForm({ ...form, portfolio_url: v })} placeholder="https://" /></Field>
                  <Field label="LinkedIn URL"><Input value={form.linkedin_url} onChange={(v) => setForm({ ...form, linkedin_url: v })} placeholder="https://linkedin.com/in/..." /></Field>
                </div>
              </Card>

              <Card title="Job Preferences">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Job type">
                    <select value={form.job_type} onChange={(e) => setForm({ ...form, job_type: e.target.value })} className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]">
                      <option value="">Select...</option>
                      {JOB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </Field>
                  <Field label="Work mode">
                    <select value={form.work_mode} onChange={(e) => setForm({ ...form, work_mode: e.target.value })} className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]">
                      <option value="">Select...</option>
                      {WORK_MODES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </Field>
                  <Field label="Salary expectation (optional)"><Input value={form.salary_expectation} onChange={(v) => setForm({ ...form, salary_expectation: v })} placeholder="e.g. $60k-$75k / yr" /></Field>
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
        </>
      )}
    </AppShell>
  );
}

// ── Small shared bits ──────────────────────────────────────────────────
function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary">
      <Plus className="h-3 w-3" /> {label}
    </button>
  );
}
function RemoveRow({ onClick }: { onClick: () => void }) {
  return (
    <div className="mt-2 flex justify-end">
      <button onClick={onClick} className="inline-flex items-center gap-1 text-xs font-medium text-destructive hover:underline">
        <Trash2 className="h-3 w-3" /> Remove
      </button>
    </div>
  );
}

function ProfessionFieldInput({ def, value, onChange }: { def: ProfessionFieldDef; value: string | string[] | undefined; onChange: (v: string | string[]) => void }) {
  if (def.type === "tags") {
    return (
      <Field label={def.label} className="sm:col-span-2">
        <TagInput value={Array.isArray(value) ? value : []} onChange={onChange} placeholder={def.placeholder} />
      </Field>
    );
  }
  if (def.type === "textarea") {
    return (
      <Field label={def.label} className="sm:col-span-2">
        <textarea
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          placeholder={def.placeholder}
          className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
        />
      </Field>
    );
  }
  return (
    <Field label={def.label}>
      <Input value={typeof value === "string" ? value : ""} onChange={onChange} placeholder={def.placeholder} />
    </Field>
  );
}

// Shown only before a profile exists yet — lets someone skip manual entry
// entirely and start from a resume upload + AI extraction.
function ResumeImportBanner({ resumeUrl, analyzing, onUpload, onAnalyze }: { resumeUrl: string; analyzing: boolean; onUpload: (f: File) => void; onAnalyze: () => void }) {
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-[color:var(--accent)]/40 bg-[color:var(--accent)]/5 p-5 text-center">
      <Wand2 className="mx-auto h-5 w-5 text-[color:var(--accent)]" />
      <p className="mt-2 text-sm font-semibold text-foreground">Have a resume already? Skip the typing.</p>
      <p className="mt-1 text-xs text-muted-foreground">Upload a PDF or DOCX and AI will fill in your profile for you to review.</p>
      <div className="mt-3 flex justify-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary">
          <UploadCloud className="h-3.5 w-3.5" /> {resumeUrl ? "Replace resume" : "Upload resume"}
          <input type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
        </label>
        {resumeUrl && (
          <button onClick={onAnalyze} disabled={analyzing} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-3 py-2 text-xs font-semibold text-[color:var(--primary-foreground)] disabled:opacity-50">
            <Wand2 className="h-3.5 w-3.5" /> {analyzing ? "Analyzing…" : "Analyze with AI"}
          </button>
        )}
      </div>
    </div>
  );
}

// Only these keys correspond to real CVForm / cvs columns. Everything else
// the AI returns (detected_language, profile_completeness, suggested_missing_fields,
// recommended_additional_skills, etc.) is commentary about the resume, not
// profile data — it must never be spread into form state or it'll get sent
// to Supabase on save and fail with "column not found".
const APPLICABLE_FIELDS = new Set<keyof CVForm>([
  "full_name", "email", "phone", "location", "headline", "profession",
  "years_experience", "professional_summary", "work_experience", "education",
  "skills_technical", "skills_soft", "certifications", "languages", "projects",
  "portfolio_url", "linkedin_url", "job_type", "work_mode", "salary_expectation",
  "profession_fields",
]);

// Review panel for what the AI extracted from the uploaded resume. Nothing
// here is applied to the saved profile until the person hits "Apply".
function AnalyzedReviewPanel({ data, onApply, onDismiss }: { data: any; onApply: (accepted: Record<string, any>) => void; onDismiss: () => void }) {
  const isNonEmpty = (v: any) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0);
  const allKeys = Object.keys(data ?? {}).filter((k) => isNonEmpty(data[k]));
  const candidateKeys = allKeys.filter((k) => APPLICABLE_FIELDS.has(k as keyof CVForm));
  const insightKeys = allKeys.filter((k) => !APPLICABLE_FIELDS.has(k as keyof CVForm));
  const [checked, setChecked] = useState<Record<string, boolean>>(() => Object.fromEntries(candidateKeys.map((k) => [k, true])));

  const preview = (v: any) => {
    if (Array.isArray(v)) return v.length && typeof v[0] === "object" ? `${v.length} entries` : v.join(", ");
    if (typeof v === "object") return JSON.stringify(v);
    return String(v);
  };

  const apply = () => {
    const accepted: Record<string, any> = {};
    for (const k of candidateKeys) if (checked[k]) accepted[k] = data[k];
    onApply(accepted);
  };

  if (candidateKeys.length === 0) {
    return (
      <div className="mt-5 rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
        The AI couldn't extract anything usable from that resume.
        <button onClick={onDismiss} className="ml-2 text-[color:var(--accent)] hover:underline">Dismiss</button>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-2xl border border-[color:var(--accent)]/40 bg-card p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Wand2 className="h-4 w-4 text-[color:var(--accent)]" /> Review what AI found
        </h2>
        <button onClick={onDismiss} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Uncheck anything you don't want applied to your profile.</p>
      <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1">
        {candidateKeys.map((k) => (
          <label key={k} className="flex items-start gap-2 rounded-lg border border-border bg-background p-2 text-xs">
            <input type="checkbox" checked={!!checked[k]} onChange={(e) => setChecked({ ...checked, [k]: e.target.checked })} className="mt-0.5" />
            <span>
              <span className="font-semibold text-foreground">{k.replace(/_/g, " ")}: </span>
              <span className="text-muted-foreground">{preview(data[k])}</span>
            </span>
          </label>
        ))}
      </div>
      {insightKeys.length > 0 && (
        <div className="mt-3 rounded-lg bg-secondary/50 p-2.5 text-[11px] text-muted-foreground">
          <p className="mb-1 font-semibold uppercase tracking-wide">AI insights (not saved, for your reference)</p>
          {insightKeys.map((k) => (
            <p key={k}><span className="font-medium text-foreground">{k.replace(/_/g, " ")}:</span> {preview(data[k])}</p>
          ))}
        </div>
      )}

      <div className="mt-3 flex justify-end gap-2">
        <button onClick={onDismiss} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-secondary">Discard</button>
        <button onClick={apply} className="rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-4 py-2 text-xs font-semibold text-[color:var(--primary-foreground)]">Apply selected</button>
      </div>
    </div>
  );
}

// Bold typographic hero: giant watermark initial, stat row, availability
// toggle. Generalized for any profession via `headline`.
function Hero({ form, onToggleAvailable, onEdit, showEdit }: { form: CVForm; onToggleAvailable: () => void; onEdit: () => void; showEdit: boolean }) {
  const initial = form.full_name.trim().charAt(0).toUpperCase() || "?";
  const skillCount = form.skills_technical.length + form.skills_soft.length;
  const stats = [
    { icon: <Award className="h-4 w-4" />, value: `${form.years_experience}+`, label: "Years experience" },
    { icon: <Briefcase className="h-4 w-4" />, value: String(form.work_experience.length), label: "Roles held" },
    { icon: <GraduationCap className="h-4 w-4" />, value: String(form.education.length), label: "Qualifications" },
    { icon: <Layers className="h-4 w-4" />, value: String(skillCount), label: "Skills listed" },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-navy-border bg-navy p-5 sm:p-8">
      <div className="pointer-events-none absolute right-0 top-0 h-[280px] w-[280px] rounded-full bg-[color:var(--accent)]/15 blur-[100px]" />
      <span className="pointer-events-none absolute -right-4 -top-10 select-none text-[220px] font-black leading-none text-white/[0.035] sm:text-[280px]">{initial}</span>

      <div className="relative flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-[color:var(--accent)]">{form.headline || "Your Role"}</span>
        <div className="flex flex-shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleAvailable}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${form.available_for_work ? "bg-[color:var(--accent)]/15 text-[color:var(--accent)]" : "bg-white/10 text-navy-muted"}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${form.available_for_work ? "bg-[color:var(--accent)] shadow-[0_0_6px_var(--accent)]" : "bg-navy-muted"}`} />
            {form.available_for_work ? "Available for work" : "Not available"}
          </button>
          {showEdit && (
            <button onClick={onEdit} className="glow-crimson inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5">
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>
      </div>

      <div className="relative mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-navy-muted">Hello, I'm</p>
          <h1 className="mt-1 text-4xl font-black leading-[0.95] tracking-tight text-navy-foreground sm:text-6xl">{form.full_name || "Your Name"}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-navy-muted">
            {form.location && <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[color:var(--accent)]" /> {form.location}</span>}
            {form.email && <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-[color:var(--accent)]" /> {form.email}</span>}
            {form.phone && <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-[color:var(--accent)]" /> {form.phone}</span>}
          </div>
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

      {(form.skills_technical.length > 0 || form.skills_soft.length > 0) && (
        <div className="relative mt-6 flex flex-wrap gap-2">
          {[...form.skills_technical, ...form.skills_soft].slice(0, 12).map((t) => (
            <span key={t} className="rounded-full bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-3.5 py-1.5 text-xs font-bold text-[color:var(--primary-foreground)] shadow-[0_0_16px_rgba(255,43,43,0.35)]">{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}

// Read-only body: works for any profession — dynamic fields render only
// when that profession has data.
function ProfileView({ form }: { form: CVForm }) {
  const isEmpty = !form.full_name && !form.headline && form.skills_technical.length === 0 && form.skills_soft.length === 0;
  const config = PROFESSION_CONFIGS[form.profession];
  const professionValues = config?.fields.filter((f) => {
    const v = form.profession_fields[f.key];
    return Array.isArray(v) ? v.length > 0 : !!v;
  }) ?? [];

  if (isEmpty) {
    return <div className="mt-4 rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center text-sm text-muted-foreground">No profile yet — click "Edit" to fill one in, or upload a resume to auto-fill it.</div>;
  }

  return (
    <div className="mt-5 space-y-4">
      {form.professional_summary && (
        <Card title="Professional Summary">
          <p className="text-sm leading-relaxed text-muted-foreground">{form.professional_summary}</p>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Work Experience" icon={<Briefcase className="h-4 w-4" />}>
          {form.work_experience.length === 0 ? <Empty>No roles added yet.</Empty> : (
            <Timeline items={form.work_experience.map((w) => ({ title: w.role || "—", subtitle: w.company || "—", meta: w.duration, description: w.description }))} />
          )}
        </Card>
        <Card title="Education" icon={<GraduationCap className="h-4 w-4" />}>
          {form.education.length === 0 ? <Empty>No education added yet.</Empty> : (
            <Timeline items={form.education.map((e) => ({ title: e.degree || "—", subtitle: e.institution || "—", meta: e.year }))} />
          )}
        </Card>
      </div>

      {(form.skills_technical.length > 0 || form.skills_soft.length > 0) && (
        <Card title="Skills" icon={<Sparkles className="h-4 w-4" />}>
          {form.skills_technical.length > 0 && (
            <div className="mb-2">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Technical</div>
              <div className="flex flex-wrap gap-1.5">{form.skills_technical.map((s) => <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-foreground">{s}</span>)}</div>
            </div>
          )}
          {form.skills_soft.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Soft skills</div>
              <div className="flex flex-wrap gap-1.5">{form.skills_soft.map((s) => <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-foreground">{s}</span>)}</div>
            </div>
          )}
        </Card>
      )}

      {(form.certifications.length > 0 || form.languages.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {form.certifications.length > 0 && (
            <Card title="Certifications" icon={<BadgeCheck className="h-4 w-4" />}>
              <div className="space-y-2">
                {form.certifications.map((c, i) => (
                  <div key={i} className="text-sm">
                    <span className="font-medium text-foreground">{c.name}</span>
                    {c.issuer && <span className="text-muted-foreground"> — {c.issuer}</span>}
                    {c.year && <span className="text-muted-foreground"> ({c.year})</span>}
                  </div>
                ))}
              </div>
            </Card>
          )}
          {form.languages.length > 0 && (
            <Card title="Languages" icon={<LanguagesIcon className="h-4 w-4" />}>
              <div className="flex flex-wrap gap-1.5">
                {form.languages.map((l, i) => <span key={i} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-foreground">{l.language} · {l.proficiency}</span>)}
              </div>
            </Card>
          )}
        </div>
      )}

      {form.projects.length > 0 && (
        <Card title="Projects" icon={<FolderGit2 className="h-4 w-4" />}>
          <div className="grid gap-3 sm:grid-cols-2">
            {form.projects.map((p, i) => (
              <div key={i} className="rounded-xl border border-border bg-background p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">{p.name}</span>
                  {p.url && <a href={p.url} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline"><Globe className="h-3.5 w-3.5" /></a>}
                </div>
                {p.description && <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>}
              </div>
            ))}
          </div>
        </Card>
      )}

      {professionValues.length > 0 && (
        <Card title={config.label} icon={config.icon}>
          <div className="space-y-2 text-sm">
            {professionValues.map((f) => {
              const v = form.profession_fields[f.key];
              return (
                <div key={f.key}>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{f.label}: </span>
                  {f.type === "url" ? (
                    <a href={String(v)} target="_blank" rel="noreferrer" className="text-[color:var(--link)] hover:underline">{String(v)}</a>
                  ) : Array.isArray(v) ? (
                    <span className="text-foreground">{v.join(", ")}</span>
                  ) : (
                    <span className="text-foreground">{String(v)}</span>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card title="Job Preferences">
        <div className="flex flex-wrap gap-2 text-xs">
          {form.job_type && <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-foreground">{form.job_type}</span>}
          {form.work_mode && <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-foreground">{form.work_mode}</span>}
          {form.salary_expectation && <span className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 font-medium text-foreground"><DollarSign className="h-3 w-3" /> {form.salary_expectation}</span>}
          {!form.job_type && !form.work_mode && !form.salary_expectation && <Empty>No preferences set yet.</Empty>}
        </div>
      </Card>

      <Card title="Links & Resume">
        {!form.portfolio_url && !form.linkedin_url && !form.resume_url ? <Empty>No links added yet.</Empty> : (
          <div className="flex flex-wrap gap-2">
            {form.portfolio_url && <a href={form.portfolio_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary/70"><Globe className="h-3.5 w-3.5 text-[color:var(--accent)]" /> Portfolio</a>}
            {form.linkedin_url && <a href={form.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary/70"><Linkedin className="h-3.5 w-3.5 text-[color:var(--accent)]" /> LinkedIn</a>}
            {form.resume_url && <a href={form.resume_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary/70"><FileText className="h-3.5 w-3.5 text-[color:var(--accent)]" /> Resume</a>}
          </div>
        )}
      </Card>
    </div>
  );
}

function Timeline({ items }: { items: { title: string; subtitle: string; meta?: string; description?: string }[] }) {
  return (
    <div className="relative pl-8">
      <div className="absolute left-[11px] top-1 bottom-1 w-px bg-border" />
      <div className="space-y-5">
        {items.map((item, i) => (
          <div key={i} className="relative">
            <span className="absolute -left-8 top-0 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[color:var(--primary)] text-[10px] font-bold text-[color:var(--primary-foreground)] shadow-[0_0_12px_rgba(255,43,43,0.4)]">{i + 1}</span>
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

function updateArr<K extends "work_experience" | "education" | "certifications" | "languages" | "projects">(
  setForm: React.Dispatch<React.SetStateAction<CVForm>>,
  key: K, i: number, item: CVForm[K][number],
) {
  setForm((f) => ({ ...f, [key]: f[key].map((x, j) => (j === i ? item : x)) }) as CVForm);
}

function Card({ title, icon, children, action }: { title: string; icon?: React.ReactNode; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">{icon && <span className="text-[color:var(--accent)]">{icon}</span>}{title}</h2>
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
  return <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]" />;
}
function Empty({ children }: { children: React.ReactNode }) {
  return <div className="text-xs text-muted-foreground">{children}</div>;
}