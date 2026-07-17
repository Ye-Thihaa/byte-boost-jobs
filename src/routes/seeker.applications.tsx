import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";

export const Route = createFileRoute("/seeker/applications")({ component: Page });

const statusColor: Record<string, string> = {
  applied: "text-muted-foreground",
  viewed: "text-[color:var(--link)]",
  shortlisted: "text-[color:var(--success)]",
  rejected: "text-destructive",
};

function Page() {
  const { ready } = useRequireRole("job_seeker");
  const queryClient = useQueryClient();

  const { data: applications } = useQuery({
    queryKey: ["applications-mine"], enabled: ready,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select("*, jobs(title, location, work_mode, companies(name))")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: nudges } = useQuery({
    queryKey: ["nudges", applications?.map((a) => a.id)],
    enabled: ready && !!applications?.length,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agent_nudges")
        .select("*")
        .in("application_id", applications!.map((a) => a.id))
        .in("target", ["seeker", "both"])
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!nudges?.length) return;
    const unseenIds = nudges.filter((n) => !n.seen).map((n) => n.id);
    if (unseenIds.length) {
      supabase.from("agent_nudges").update({ seen: true }).in("id", unseenIds).then(() => {
        queryClient.invalidateQueries({ queryKey: ["unseen-nudges", "job_seeker"] });
      });
    }
  }, [nudges]);

  if (!ready) return null;

  return (
    <AppShell role="job_seeker">
      <h1 className="mb-4 font-mono text-lg font-semibold">~/applications</h1>
      <div className="overflow-hidden rounded-md border border-border bg-card">
        <table className="w-full font-mono text-xs">
          <thead className="border-b border-border bg-background/50 text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2">job</th><th className="px-3 py-2">company</th>
              <th className="px-3 py-2">location</th><th className="px-3 py-2">applied</th>
              <th className="px-3 py-2">status</th>
            </tr>
          </thead>
          <tbody>
            {(applications ?? []).length === 0 && (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">// no applications yet</td></tr>
            )}
            {(applications ?? []).map((a) => {
              const j = a.jobs as { title: string; location: string | null; work_mode: string; companies: { name: string } | null } | null;
              const nudge = nudges?.find((n) => n.application_id === a.id);
              return (
                <tr key={a.id} className="border-b border-border/60 last:border-0">
                  <td className="px-3 py-2 align-top text-foreground">
                    {j?.title ?? "—"}
                    {nudge && (
                      <div className="mt-2 rounded-sm border border-[color:var(--link)]/30 bg-[color:var(--link)]/10 p-2 font-mono text-[10px] normal-case text-foreground">
                        <span className="text-[color:var(--link)]">{j?.companies?.name ?? "update"}:</span> {nudge.seeker_message}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 align-top text-muted-foreground">{j?.companies?.name ?? "—"}</td>
                  <td className="px-3 py-2 align-top text-muted-foreground">{j?.location ?? "—"} · {j?.work_mode}</td>
                  <td className="px-3 py-2 align-top text-muted-foreground">{new Date(a.created_at).toISOString().slice(0, 10)}</td>
                  <td className={`px-3 py-2 align-top uppercase ${statusColor[a.status] ?? ""}`}>{a.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}