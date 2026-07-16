import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { toast } from "sonner";

export const Route = createFileRoute("/company/profile")({ component: Page });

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
    toast.success("company saved");
    qc.invalidateQueries({ queryKey: ["my-company"] });
  };
  if (!ready) return null;
  return (
    <AppShell role="company">
      <h1 className="mb-1 font-mono text-lg font-semibold">~/profile</h1>
      <p className="mb-6 text-sm text-muted-foreground">company profile shown to developers.</p>
      {isLoading ? (
        <div className="font-mono text-sm text-muted-foreground">loading...</div>
      ) : (
        <div className="max-w-2xl space-y-4 rounded-md border border-border bg-card p-5">
          {(["name", "website", "logo_url"] as const).map((k) => (
            <label key={k} className="block">
              <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{k}</div>
              <input
                value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                className="w-full rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-sm outline-none focus:border-[color:var(--link)]"
              />
            </label>
          ))}
          <label className="block">
            <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">description</div>
            <textarea
              value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={5}
              className="w-full rounded-sm border border-input bg-background px-2 py-1.5 font-mono text-sm outline-none focus:border-[color:var(--link)]"
            />
          </label>
          <div className="flex justify-end">
            <button onClick={save}
              className="rounded-sm border border-[color:var(--success)] bg-[color:var(--success)]/10 px-4 py-2 font-mono text-sm text-[color:var(--success)] hover:bg-[color:var(--success)]/20">
              $ save
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
