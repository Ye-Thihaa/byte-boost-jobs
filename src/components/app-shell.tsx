import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession, useUserRole, type AppRole } from "@/lib/auth";
import { LogOut } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

function Logo({ className = "h-5 w-5" }: { className?: string }) {
  const tentacles = [
    { x: 6.5, d: "M6.5 13 C 5 16, 4 17, 5 21", delay: "0s" },
    { x: 9, d: "M9 14.5 C 8 18, 7.5 19, 8.5 22.5", delay: "0.15s" },
    { x: 12, d: "M12 15 C 12 19, 12 20, 12 23", delay: "0.3s" },
    { x: 15, d: "M15 14.5 C 16 18, 16.5 19, 15.5 22.5", delay: "0.15s" },
    { x: 17.5, d: "M17.5 13 C 19 16, 20 17, 19 21", delay: "0s" },
  ];
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <ellipse cx="12" cy="10" rx="6.2" ry="5.4" fill="currentColor" />
      <circle cx="9.6" cy="9" r="1" fill="var(--background)" />
      <circle cx="14.4" cy="9" r="1" fill="var(--background)" />
      {tentacles.map((t, i) => (
        <path key={i} d={t.d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
          <animateTransform
            attributeName="transform"
            type="rotate"
            values={`-8 ${t.x} 13; 8 ${t.x} 13; -8 ${t.x} 13`}
            dur="1.8s"
            begin={t.delay}
            repeatCount="indefinite"
          />
        </path>
      ))}
    </svg>
  );
}

function NavLink({ to, children }: { to: string; children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname === to;
  return (
    <Link
      to={to}
      className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
        active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/10 hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}

export function AppShell({ children, role }: { children: ReactNode; role: AppRole }) {
  const router = useRouter();
  const { user } = useSession();
  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/auth", replace: true, search: { mode: "signin", role: "job_seeker" } });
  };

  const { data: unreviewedCount } = useQuery({
    queryKey: ["unreviewed-count", role],
    enabled: role === "company",
    queryFn: async () => {
      const { count, error } = await supabase
        .from("applications")
        .select("*, jobs!inner(posted_by)", { count: "exact", head: true })
        .eq("status", "applied")
        .eq("jobs.posted_by", user!.id);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: unseenNudgeCount } = useQuery({
    queryKey: ["unseen-nudges", role],
    enabled: role === "job_seeker",
    queryFn: async () => {
      const { data: apps } = await supabase.from("applications").select("id").eq("seeker_id", user!.id);
      if (!apps?.length) return 0;
      const { count, error } = await supabase
        .from("agent_nudges")
        .select("*", { count: "exact", head: true })
        .in("application_id", apps.map((a) => a.id))
        .eq("seen", false);
      if (error) throw error;
      return count ?? 0;
    },
  });

  return (
    <div className="relative min-h-screen bg-navy text-navy-foreground">
      <div className="pointer-events-none fixed right-0 top-0 h-[500px] w-[500px] rounded-full bg-[color:var(--accent)]/10 blur-[120px]" />

      <header className="sticky top-4 z-40 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150 sm:px-3">
            <Link to="/" className="flex flex-shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-semibold text-white">
              <Logo className="h-4 w-4 text-[color:var(--accent)]" />
              <span className="hidden sm:inline">
                devmatch<span className="text-white/40">::{role === "company" ? "hire" : "seek"}</span>
              </span>
            </Link>

            <nav className="flex items-center gap-0.5 overflow-x-auto">
              {role === "company" && (
                <>
                  <NavLink to="/company/profile">Profile</NavLink>
                  <NavLink to="/company/jobs">
                    Jobs
                    {unreviewedCount ? (
                      <span className="ml-1.5 rounded-full bg-[color:var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {unreviewedCount}
                      </span>
                    ) : null}
                  </NavLink>
                  <NavLink to="/company/post-job">Post</NavLink>
                  <NavLink to="/company/find">Find</NavLink>
                </>
              )}
              {role === "job_seeker" && (
  <>
    <NavLink to="/seeker/profile">Profile</NavLink>
    <NavLink to="/seeker/match">Match</NavLink>
     <NavLink to="/seeker/feed">Feed</NavLink>
    <NavLink to="/seeker/applications">
      Applications
      {unseenNudgeCount ? (
        <span className="ml-1.5 rounded-full bg-[color:var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-white">
          {unseenNudgeCount}
        </span>
      ) : null}
    </NavLink>
  </>
)}
            </nav>

            <div className="ml-auto flex flex-shrink-0 items-center gap-2 pr-0.5">
              <span className="hidden text-xs text-white/50 sm:inline">{user?.email}</span>
              <button
                onClick={signOut}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-xs font-medium text-white/70 transition-colors hover:bg-white/15 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

export function useRequireRole(expected: AppRole) {
  const router = useRouter();
  const { user, loading } = useSession();
  const { data: role, isLoading: rl } = useUserRole(user);

  const ready = !loading && !rl && !!user && (!role || role === expected);

  useEffect(() => {
    if (loading || rl) return;
    if (!user) {
      router.navigate({ to: "/auth", search: { mode: "signin", role: "job_seeker" } });
      return;
    }
    if (role && role !== expected) {
      router.navigate({ to: role === "company" ? "/company/profile" : "/seeker/profile" });
    }
  }, [loading, rl, user, role, expected, router]);

  return { ready, role: role ?? null };
}