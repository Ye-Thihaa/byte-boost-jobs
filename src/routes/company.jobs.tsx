import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { toast } from "sonner";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/company/jobs")({ component: Page });

function Page() {
  const { ready } = useRequireRole("company");
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["my-jobs"], enabled: ready,
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("jobs")
        .select("*, applications(count)")
        .eq("posted_by", u.user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const toggle = async (id: string, status: "open" | "closed") => {
    const next = status === "open" ? "closed" : "open";
    const { error } = await supabase.from("jobs").update({ status: next }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`job ${next}`);
    qc.invalidateQueries({ queryKey: ["my-jobs"] });
  };
  const remove = async (id: string) => {
    if (!confirm("delete this job posting?")) return;
    const { error } = await supabase.from("jobs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("deleted");
    qc.invalidateQueries({ queryKey: ["my-jobs"] });
  };
  if (!ready) return null;
  return (
    <AppShell role="company">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-mono text-lg font-semibold">~/jobs</h1>
        <Link to="/company/post-job"
          className="rounded-sm border border-[color:var(--link)] px-3 py-1 font-mono text-xs text-[color:var(--link)] hover:bg-[color:var(--link)]/10">
          $ new
        </Link>
      </div>
      <div className="grid gap-3">
        {(data ?? []).length === 0 && <div className="rounded-md border border-border bg-card p-6 font-mono text-sm text-muted-foreground">// no postings yet</div>}
        {(data ?? []).map((j) => {
          const count = ((j.applications as Array<{ count: number }> | null) ?? [])[0]?.count ?? 0;
          return (
            <div key={j.id} className="rounded-md border border-border bg-card p-4">
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-semibold">{j.title}</span>
                    <span className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                      j.status === "open" ? "bg-[color:var(--success)]/20 text-[color:var(--success)]" : "bg-muted text-muted-foreground"
                    }`}>{j.status}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 font-mono text-xs text-muted-foreground">
                    <span>{j.location ?? "—"} · {j.work_mode}</span>
                    <span>· {j.seniority}</span>
                    <span>· {(j.tech_stack ?? []).length} skills</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Link to="/company/jobs/$id/applicants" params={{ id: j.id }}
                    className="rounded-sm border border-border px-2 py-1 font-mono text-xs hover:bg-secondary">
                    applicants ({count})
                  </Link>
                  <div className="flex gap-1">
                    <button onClick={() => toggle(j.id, j.status)}
                      className="rounded-sm border border-border px-2 py-1 font-mono text-xs hover:bg-secondary">
                      {j.status === "open" ? "close" : "reopen"}
                    </button>
                    <button onClick={() => remove(j.id)}
                      className="rounded-sm border border-destructive/50 px-2 py-1 font-mono text-xs text-destructive hover:bg-destructive/10">
                      rm
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
            <Outlet />
    </AppShell>
  );
}
