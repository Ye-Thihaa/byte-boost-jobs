import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useRequireRole } from "@/components/app-shell";
import { Building2, MapPin, Calendar, MessageSquare, Video, Trash2 } from "lucide-react";

export const Route = createFileRoute("/seeker/applications")({ component: Page });

const statusStyles: Record<string, string> = {
  applied: "bg-secondary text-muted-foreground",
  viewed: "bg-[color:var(--link)]/15 text-[color:var(--link)]",
  shortlisted: "bg-[color:var(--success)]/15 text-[color:var(--success)]",
  interview_scheduled: "bg-[color:var(--link)]/15 text-[color:var(--link)]",
  rejected: "bg-destructive/15 text-destructive",
};

function Page() {
  const { ready } = useRequireRole("job_seeker");
  const queryClient = useQueryClient();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);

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

  // Confirmed interview details (date/time + meet link), same pattern as
  // the nudge query above — matched to each application by application_id.
  const { data: interviewProposals, error: proposalsError } = useQuery({
    queryKey: ["my-interview-proposals", applications?.map((a) => a.id)],
    enabled: ready && !!applications?.length,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("interview_proposals" as any)
        .select("*")
        .in("application_id", applications!.map((a) => a.id));
      if (error) throw error;
      return (data as any[]) ?? [];
    },
  });

  useEffect(() => {
    if (proposalsError) console.error("interview proposals error:", proposalsError);
  }, [proposalsError]);

  useEffect(() => {
    if (!nudges?.length) return;
    const unseenIds = nudges.filter((n) => !n.seen).map((n) => n.id);
    if (unseenIds.length) {
      supabase.from("agent_nudges").update({ seen: true }).in("id", unseenIds).then(() => {
        queryClient.invalidateQueries({ queryKey: ["unseen-nudges", "job_seeker"] });
      });
    }
  }, [nudges]);

  const handleDeleteClick = (applicationId: string) => {
    setErrorId(null);
    setConfirmingId(applicationId);
  };

  const handleCancelDelete = () => {
    setConfirmingId(null);
  };

  const handleConfirmDelete = async (applicationId: string) => {
    setDeletingId(applicationId);
    setErrorId(null);
    const { error } = await supabase.from("applications").delete().eq("id", applicationId);
    setDeletingId(null);
    setConfirmingId(null);

    if (error) {
      console.error("failed to delete application:", error);
      setErrorId(applicationId);
      return;
    }

    queryClient.invalidateQueries({ queryKey: ["applications-mine"] });
  };

  if (!ready) return null;

  const list = applications ?? [];

  return (
    <AppShell role="job_seeker">
      <div className="mb-6">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-[color:var(--accent)]">Applications</span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">My Applications</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every role you've applied to, with the latest status and updates.</p>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center text-sm text-muted-foreground">
          No applications yet — head to Matches to find your first role.
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((a) => {
            const j = a.jobs as { title: string; location: string | null; work_mode: string; companies: { name: string } | null } | null;
            const nudge = nudges?.find((n) => n.application_id === a.id);
            const proposal = interviewProposals?.find((p: any) => p.application_id === a.id);
            const hasScheduledInterview = a.status === "interview_scheduled" || !!proposal;

            return (
              <div key={a.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-foreground">{j?.title ?? "—"}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-[color:var(--accent)]" /> {j?.companies?.name ?? "—"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[color:var(--accent)]" /> {j?.location ?? "—"} · {j?.work_mode ?? "—"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[color:var(--accent)]" /> {new Date(a.created_at).toISOString().slice(0, 10)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-shrink-0 items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${statusStyles[a.status] ?? "bg-secondary text-muted-foreground"}`}>
                      {a.status.replace("_", " ")}
                    </span>
                    {!hasScheduledInterview && (
                      <button
                        type="button"
                        onClick={() => handleDeleteClick(a.id)}
                        disabled={deletingId === a.id}
                        title="Withdraw application"
                        className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {confirmingId === a.id && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
                    <p className="text-xs font-medium text-foreground">
                      Withdraw this application? This can't be undone.
                    </p>
                    <div className="flex flex-shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={handleCancelDelete}
                        className="rounded-lg border border-border px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-secondary"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(a.id)}
                        disabled={deletingId === a.id}
                        className="rounded-lg bg-destructive px-3 py-1 text-xs font-semibold text-destructive-foreground transition-colors hover:opacity-90 disabled:opacity-50"
                      >
                        {deletingId === a.id ? "Withdrawing…" : "Withdraw"}
                      </button>
                    </div>
                  </div>
                )}

                {errorId === a.id && (
                  <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                    Something went wrong withdrawing this application. Please try again.
                  </div>
                )}

                {proposal && (
                  <div className="mt-3 rounded-lg border border-[color:var(--link)]/30 bg-[color:var(--link)]/10 p-3">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                      {proposal.confirmed_time && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5 flex-shrink-0 text-[color:var(--link)]" />
                          {new Date(proposal.confirmed_time).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                      )}
                      {proposal.meet_link && (
                        <a
                          href={proposal.meet_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[color:var(--link)] underline underline-offset-2"
                        >
                          <Video className="h-3.5 w-3.5 flex-shrink-0" />
                          join meeting
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {nudge && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-[color:var(--link)]/30 bg-[color:var(--link)]/10 p-3">
                    <MessageSquare className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[color:var(--link)]" />
                    <p className="text-xs leading-relaxed text-foreground">
                      <span className="font-semibold text-[color:var(--link)]">{j?.companies?.name ?? "Update"}:</span> {nudge.seeker_message}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}