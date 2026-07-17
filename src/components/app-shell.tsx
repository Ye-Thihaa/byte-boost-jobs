import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession, useUserRole, type AppRole } from "@/lib/auth";
import { Terminal, LogOut } from "lucide-react";
import { useEffect } from "react";

function NavLink({ to, children }: { to: string; children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname === to;
  return (
    <Link
      to={to}
      className={`rounded-sm px-2.5 py-1 font-mono text-xs transition-colors ${
        active
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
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
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-7xl items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-mono text-sm font-semibold">
            <Terminal className="h-4 w-4 text-[color:var(--link)]" />
            devmatch<span className="text-muted-foreground">::{role === "company" ? "hire" : "seek"}</span>
          </Link>
          <nav className="flex items-center gap-0.5">
            {role === "job_seeker" && (
              <>
                <NavLink to="/seeker/profile">~/profile</NavLink>
                <NavLink to="/seeker/match">~/match</NavLink>
                <NavLink to="/seeker/applications">~/applications</NavLink>
              </>
            )}
            {role === "company" && (
              <>
                <NavLink to="/company/profile">~/profile</NavLink>
                <NavLink to="/company/jobs">~/jobs</NavLink>
                <NavLink to="/company/post-job">~/post</NavLink>
                <NavLink to="/company/find">~/find</NavLink>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <span className="hidden sm:inline">{user?.email}</span>
            <button
              onClick={signOut}
              className="inline-flex items-center gap-1 rounded-sm border border-border px-2 py-1 hover:bg-secondary"
            >
              <LogOut className="h-3 w-3" /> exit
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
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
