import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { toast } from "sonner";
import {
  Pencil,
  Globe,
  Image as ImageIcon,
  Building2,
  Sparkles,
  Briefcase,
} from "lucide-react";

export const Route = createFileRoute("/company/profile")({ component: Page });

type CompanyForm = { name: string; website: string; description: string; logo_url: string };
const empty: CompanyForm = { name: "", website: "", description: "", logo_url: "" };

function Page() {
  const { ready } = useRequireRole("company");
  const qc = useQueryClient();
  const [mode, setMode] = useState<"view" | "edit">("edit");

  const { data: company, isLoading } = useQuery({
    queryKey: ["my-company"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("companies").select("*").eq("owner_id", u.user!.id).maybeSingle();
      return data;
    },
  });

  const [form, setForm] = useState<CompanyForm>(empty);
  useEffect(() => {
    if (company) {
      setForm({
        name: company.name ?? "", website: company.website ?? "",
        description: company.description ?? "", logo_url: company.logo_url ?? "",
      });
      // A profile already exists — land on the read-only view instead of
      // dropping the person straight back into every field.
      setMode("view");
    } else {
      // Nothing saved yet: nothing to view, so go straight to editing.
      setMode("edit");
    }
  }, [company]);

  const save = async () => {
    const { data: u } = await supabase.auth.getUser();
    const payload = { ...form, owner_id: u.user!.id };
    const { error } = await supabase.from("companies").upsert(payload, { onConflict: "owner_id" });
    if (error) return toast.error(error.message);
    toast.success("Company profile saved");
    qc.invalidateQueries({ queryKey: ["my-company"] });
    setMode("view");
  };

  const cancelEdit = () => {
    if (company) {
      setForm({
        name: company.name ?? "", website: company.website ?? "",
        description: company.description ?? "", logo_url: company.logo_url ?? "",
      });
    }
    setMode("view");
  };

  if (!ready) return null;

  return (
    <AppShell role="company">
      <Hero form={form} onEdit={() => setMode("edit")} showEdit={mode === "view"} />

      {isLoading ? (
        <div className="py-10 text-center text-sm text-muted-foreground">Loading profile…</div>
      ) : mode === "view" ? (
        <ProfileView form={form} />
      ) : (
        <div className="mt-5 space-y-4">
          <Card title="Company Details" icon={<Building2 className="h-4 w-4" />}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Company name" className="sm:col-span-2">
                <Input value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Acme Inc." />
              </Field>
              <Field label="Website">
                <Input value={form.website} onChange={(v) => setForm({ ...form, website: v })} placeholder="https://acme.com" />
              </Field>
              <Field label="Logo URL">
                <Input value={form.logo_url} onChange={(v) => setForm({ ...form, logo_url: v })} placeholder="https://acme.com/logo.png" />
              </Field>
            </div>
          </Card>

          <Card title="About" icon={<Sparkles className="h-4 w-4" />}>
            <p className="mb-2 text-xs text-muted-foreground">This shows up wherever your open roles appear to candidates — make it count.</p>
            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={5}
                placeholder="Tell developers what your team builds and what makes it a good place to work."
                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
              />
            </Field>
          </Card>

          {form.logo_url && (
            <Card title="Logo Preview" icon={<ImageIcon className="h-4 w-4" />}>
              <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
                <img
                  src={form.logo_url}
                  alt=""
                  className="h-12 w-12 rounded-lg object-cover"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <span className="text-xs text-muted-foreground">This is how your logo will appear</span>
              </div>
            </Card>
          )}

          <div className="sticky bottom-4 z-10 flex justify-end gap-2 pt-2">
            {company && (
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

// Same hero language as the seeker profile: giant watermark initial behind
// the company name, glass-panel stat row, edit button top-right.
function Hero({ form, onEdit, showEdit }: { form: CompanyForm; onEdit: () => void; showEdit: boolean }) {
  const initial = form.name.trim().charAt(0).toUpperCase() || "?";
  const stats = [
    { icon: <Globe className="h-4 w-4" />, value: form.website ? "Linked" : "—", label: "Website" },
    { icon: <ImageIcon className="h-4 w-4" />, value: form.logo_url ? "Set" : "—", label: "Logo" },
    { icon: <Sparkles className="h-4 w-4" />, value: form.description ? `${form.description.split(/\s+/).filter(Boolean).length}` : "0", label: "Words in bio" },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-navy-border bg-navy p-5 sm:p-8">
      <div className="pointer-events-none absolute right-0 top-0 h-[280px] w-[280px] rounded-full bg-[color:var(--accent)]/15 blur-[100px]" />

      <span className="pointer-events-none absolute -right-4 -top-10 select-none text-[220px] font-black leading-none text-white/[0.035] sm:text-[280px]">
        {initial}
      </span>

      <div className="relative flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-[color:var(--accent)]">
          <Briefcase className="mr-1.5 inline h-3 w-3" /> Hiring on DevMatch
        </span>
        {showEdit && (
          <button
            onClick={onEdit}
            className="glow-crimson inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
        )}
      </div>

      <div className="relative mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-4">
          {form.logo_url ? (
            <img
              src={form.logo_url}
              alt=""
              className="h-16 w-16 flex-shrink-0 rounded-2xl object-cover shadow-[0_0_20px_rgba(255,43,43,0.2)]"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          ) : null}
          <div>
            <p className="text-sm font-medium text-navy-muted">Company</p>
            <h1 className="mt-1 text-4xl font-black leading-[0.95] tracking-tight text-navy-foreground sm:text-6xl">
              {form.name || "Your Company"}
            </h1>
            {form.website && (
              <a
                href={form.website}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex items-center gap-1.5 text-sm text-navy-muted hover:text-navy-foreground"
              >
                <Globe className="h-3.5 w-3.5 text-[color:var(--accent)]" /> {form.website.replace(/^https?:\/\//, "")}
              </a>
            )}
          </div>
        </div>

        <div className="grid flex-shrink-0 grid-cols-3 gap-2.5 lg:w-auto lg:min-w-[280px]">
          {stats.map((s) => (
            <div key={s.label} className="glass-panel rounded-xl px-3 py-3 text-left">
              <span className="text-[color:var(--accent)]">{s.icon}</span>
              <div className="mt-1.5 text-xl font-bold text-navy-foreground">{s.value}</div>
              <div className="text-[10px] leading-tight text-navy-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Read-only body: about section + quick links.
function ProfileView({ form }: { form: CompanyForm }) {
  const isEmpty = !form.name && !form.description;

  if (isEmpty) {
    return (
      <div className="mt-4 rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center text-sm text-muted-foreground">
        No profile yet — click "Edit" to fill one in.
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-4">
      <Card title="About" icon={<Sparkles className="h-4 w-4" />}>
        {form.description ? (
          <p className="text-sm leading-relaxed text-muted-foreground">{form.description}</p>
        ) : (
          <Empty>No description added yet.</Empty>
        )}
      </Card>

      <Card title="Links" icon={<Globe className="h-4 w-4" />}>
        {!form.website ? (
          <Empty>No links added yet.</Empty>
        ) : (
          <div className="flex flex-wrap gap-2">
            <a
              href={form.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary/70"
            >
              <Globe className="h-3.5 w-3.5 text-[color:var(--accent)]" /> Website
            </a>
          </div>
        )}
      </Card>
    </div>
  );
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
function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
      className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus:border-[color:var(--accent)]"
    />
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <div className="text-xs text-muted-foreground">{children}</div>;
}