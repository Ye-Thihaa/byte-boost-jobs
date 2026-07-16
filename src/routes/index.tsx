import { Link, createFileRoute } from "@tanstack/react-router";
import { Terminal, GitBranch, Zap, Shield } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-12 max-w-6xl items-center px-4 font-mono text-sm">
          <div className="flex items-center gap-2 font-semibold">
            <Terminal className="h-4 w-4 text-[color:var(--link)]" />
            devmatch
          </div>
          <div className="ml-auto flex items-center gap-3 text-xs">
            <Link to="/auth" className="text-muted-foreground hover:text-foreground">$ login</Link>
            <Link to="/auth" className="rounded-sm border border-[color:var(--link)] px-3 py-1 text-[color:var(--link)] hover:bg-[color:var(--link)]/10">
              $ signup
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 pt-20 pb-16">
        <div className="max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-sm border border-border bg-card px-2.5 py-1 font-mono text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--success)]" />
            v0.1.0 — early access
          </div>
          <h1 className="font-mono text-4xl font-bold tracking-tight sm:text-6xl">
            <span className="text-muted-foreground">$</span> hire.match(
            <span className="text-[color:var(--link)]">skills</span>){" "}
            <span className="text-muted-foreground">//</span>{" "}
            <span className="text-[color:var(--success)]">not buzzwords</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            DevMatch is a hiring platform for developers who are tired of keyword-stuffed CVs
            and recruiters who don't know a compiler from a container. Structured CVs. Skill
            diffs, not fluff. Availability, not availability-anxiety.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/auth"
              search={{ mode: "signup", role: "job_seeker" as const }}
              className="inline-flex items-center gap-2 rounded-sm border border-[color:var(--success)] bg-[color:var(--success)]/10 px-4 py-2 font-mono text-sm text-[color:var(--success)] hover:bg-[color:var(--success)]/20"
            >
              + sudo devmatch --as=developer
            </Link>
            <Link
              to="/auth"
              search={{ mode: "signup", role: "company" as const }}
              className="inline-flex items-center gap-2 rounded-sm border border-[color:var(--link)] bg-[color:var(--link)]/10 px-4 py-2 font-mono text-sm text-[color:var(--link)] hover:bg-[color:var(--link)]/20"
            >
              + sudo devmatch --as=company
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-card/40">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-3">
          <Feature icon={<GitBranch className="h-4 w-4" />} title="skill-diffs">
            Match scores render like <code className="text-[color:var(--success)]">+react</code>{" "}
            <code className="skill-remove">- rust</code>. See exactly what's missing before you apply.
          </Feature>
          <Feature icon={<Zap className="h-4 w-4" />} title="availability signal">
            Toggle a single boolean. Companies searching for available devs see you in real time.
          </Feature>
          <Feature icon={<Shield className="h-4 w-4" />} title="structured CVs">
            One canonical template. Every profile fills the same schema. No PDFs. No parsing hell.
          </Feature>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 font-mono text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} devmatch</span>
          <span>build 0.1.0-alpha</span>
        </div>
      </footer>
    </div>
  );
}

function Feature({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-card p-5">
      <div className="mb-2 flex items-center gap-2 font-mono text-xs text-[color:var(--link)]">
        {icon}
        <span className="font-semibold">{title}</span>
      </div>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
