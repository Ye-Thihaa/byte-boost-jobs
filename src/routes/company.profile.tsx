import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { toast } from "sonner";
import { Building2, Sparkles } from "lucide-react";

export const Route = createFileRoute("/company/profile")({ component: Page });

const FIELDS = [
  { key: "name", label: "Company name", placeholder: "Acme Inc.", span: true },
  { key: "website", label: "Website", placeholder: "https://acme.com", span: false },
  { key: "logo_url", label: "Logo URL", placeholder: "https://acme.com/logo.png", span: false },
] as const;

function Page() {
  const { ready } = useRequireRole("company");
  const qc = useQueryClient();
  const { data: company, isLoading } = useQuery({
    queryKey: ["my-company"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("companies").select("*").eq("owner_id", u.user!.id).maybeSingle();
      return data;
    },
  });
  const [form, setForm] = useState({ name: "", website: "", description: "", logo_url: "" });
  useEffect(() => {
    if (company) setForm({
      name: company.name ?? "", website: company.website ?? "",
      description: company.description ?? "", logo_url: company.logo_url ?? "",
    });
  }, [company]);
  const save = async () => {
    const { data: u } = await supabase.auth.getUser();
    const payload = { ...form, owner_id: u.user!.id };
    const { error } = await supabase.from("companies").upsert(payload, { onConflict: "owner_id" });
    if (error) return toast.error(error.message);
    toast.success("Company profile saved");
    qc.invalidateQueries({ queryKey: ["my-company"] });
  };
  if (!ready) return null;

  return (
    <AppShell role="company">
      <div className="mb-8">
        <span className="glass-panel inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent)]">
          <Building2 className="h-3 w-3" /> Company Profile
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-navy-foreground sm:text-4xl">Your Profile</h1>
        <p className="mt-2 max-w-lg text-navy-muted">This is what developers see when your open roles show up in their matches.</p>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-navy-muted">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[color:var(--accent)]/30 border-t-[color:var(--accent)]" />
          Loading…
        </div>
      ) : (
        <div className="glass-panel max-w-2xl space-y-5 rounded-2xl p-6 shadow-[0_0_60px_rgba(255,43,43,0.08)] sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <label key={f.key} className={f.span ? "block sm:col-span-2" : "block"}>
                <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-navy-muted">{f.label}</div>
                <input
                  value={form[f.key as "name" | "website" | "logo_url"]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  className="w-full rounded-lg border border-navy-border bg-black/30 px-4 py-2.5 text-sm text-navy-foreground placeholder:text-navy-muted/60 outline-none transition-colors focus:border-[color:var(--accent)]/60"
                />
              </label>
            ))}
          </div>

          <label className="block">
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-navy-muted">Description</div>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={5}
              placeholder="Tell developers what your team builds and what makes it a good place to work."
              className="w-full rounded-lg border border-navy-border bg-black/30 px-4 py-2.5 text-sm text-navy-foreground placeholder:text-navy-muted/60 outline-none transition-colors focus:border-[color:var(--accent)]/60"
            />
          </label>

          {form.logo_url && (
            <div className="flex items-center gap-3 rounded-lg border border-navy-border bg-black/20 p-3">
              <img
                src={form.logo_url}
                alt=""
                className="h-10 w-10 rounded-md object-cover"
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
              <span className="text-xs text-navy-muted">Logo preview</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              onClick={save}
              className="glow-crimson inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-5 py-2.5 text-sm font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5"
            >
              <Sparkles className="h-4 w-4" /> Save Changes
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}