import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Terminal, GitBranch, Zap, Shield, Bell, RefreshCw, Send, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

// ── Typewriter effect ──
function useTypewriter(text: string, speed = 40, startDelay = 200) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let i = 0;
    let interval: ReturnType<typeof setInterval>;
    const timeout = setTimeout(() => {
      interval = setInterval(() => {
        i++;
        setDisplayed(text.slice(0, i));
        if (i >= text.length) {
          clearInterval(interval);
          setDone(true);
        }
      }, speed);
    }, startDelay);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [text, speed, startDelay]);

  return { displayed, done };
}

// ── Scroll-triggered fade-in ──
function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, inView };
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {children}
    </div>
  );
}

function Landing() {
  const { displayed, done } = useTypewriter("hire.match(skills) // not buzzwords", 35);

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

          <h1 className="min-h-[1.2em] font-mono text-4xl font-bold tracking-tight sm:text-6xl">
            <span className="text-muted-foreground">$</span>{" "}
            <TypewriterHeading text={displayed} />
            <span className={`ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-[2px] bg-[color:var(--link)] ${done ? "animate-pulse" : ""}`} />
          </h1>

          <div className={`transition-opacity duration-700 ${done ? "opacity-100" : "opacity-0"}`}>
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
        </div>
      </section>

      <section className="border-t border-border bg-card/40">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-3">
          <Reveal>
            <Feature icon={<GitBranch className="h-4 w-4" />} title="skill-diffs">
              Match scores render like <code className="text-[color:var(--success)]">+react</code>{" "}
              <code className="skill-remove">- rust</code>. See exactly what's missing before you apply.
            </Feature>
          </Reveal>
          <Reveal delay={100}>
            <Feature icon={<Zap className="h-4 w-4" />} title="availability signal">
              Toggle a single boolean. Companies searching for available devs see you in real time.
            </Feature>
          </Reveal>
          <Reveal delay={200}>
            <Feature icon={<Shield className="h-4 w-4" />} title="structured CVs">
              One canonical template. Every profile fills the same schema. No PDFs. No parsing hell.
            </Feature>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <div className="mb-10 font-mono text-xs text-muted-foreground">// how it works</div>
        </Reveal>
        <div className="grid gap-8 sm:grid-cols-3">
          <Reveal>
            <Step number="01" title="fill your CV once">
              One structured template — skills, experience, availability. No formatting, no PDF exports, no re-typing the same profile for every application.
            </Step>
          </Reveal>
          <Reveal delay={100}>
            <Step number="02" title="AI reads and embeds it">
              Your profile is normalized and turned into a semantic fingerprint, so matching goes beyond exact keyword overlap into actual role and skill fit.
            </Step>
          </Reveal>
          <Reveal delay={200}>
            <Step number="03" title="agents work in the background">
              While you wait, autonomous agents nudge stalled applications, refine rankings from real feedback, and reach out to strong candidates — no manual triggering required.
            </Step>
          </Reveal>
        </div>
      </section>

      {/* AI Agents */}
      <section className="border-t border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <Reveal>
            <div className="mb-2 font-mono text-xs text-muted-foreground">// running autonomously, 24/7</div>
            <h2 className="mb-10 font-mono text-2xl font-bold">
              it's not just search. <span className="text-[color:var(--link)]">it's agents.</span>
            </h2>
          </Reveal>
          <div className="grid gap-6 sm:grid-cols-3">
            <Reveal>
              <AgentCard icon={<Bell className="h-4 w-4" />} title="follow-up agent" status="active">
                Checks stalled applications on a schedule, reasons about whether the company or the candidate needs a nudge, and drafts the message — without anyone clicking a button.
              </AgentCard>
            </Reveal>
            <Reveal delay={100}>
              <AgentCard icon={<RefreshCw className="h-4 w-4" />} title="re-ranking agent" status="active">
                When a company marks a match "not a fit," this agent figures out why — seniority mismatch, missing core skill — and adjusts how that job gets ranked going forward.
              </AgentCard>
            </Reveal>
            <Reveal delay={200}>
              <AgentCard icon={<Send className="h-4 w-4" />} title="outreach agent" status="active">
                Drafts a personalized message to top-ranked candidates, referencing their specific matched skills — turning a ranked list into an actual conversation starter.
              </AgentCard>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <Reveal>
        <section className="mx-auto max-w-6xl px-4 py-20 text-center">
          <h2 className="font-mono text-2xl font-bold sm:text-3xl">
            <span className="text-muted-foreground">$</span> ready to skip the keyword-matching theater?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Fill one CV, get matched by AI, and let agents handle the follow-through.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/auth"
              search={{ mode: "signup", role: "job_seeker" as const }}
              className="inline-flex items-center gap-2 rounded-sm border border-[color:var(--success)] bg-[color:var(--success)]/10 px-4 py-2 font-mono text-sm text-[color:var(--success)] hover:bg-[color:var(--success)]/20"
            >
              get started <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </Reveal>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 font-mono text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} devmatch</span>
          <span>build 0.1.0-alpha</span>
        </div>
      </footer>
    </div>
  );
}

// Renders the typed heading with the same colored spans as before, sliced to match progress
function TypewriterHeading({ text }: { text: string }) {
  const full = "hire.match(skills) // not buzzwords";
  const parts = [
    { str: "hire.match(", cls: "" },
    { str: "skills", cls: "text-[color:var(--link)]" },
    { str: ") ", cls: "" },
    { str: "// ", cls: "text-muted-foreground" },
    { str: "not buzzwords", cls: "text-[color:var(--success)]" },
  ];
  let remaining = text.length;
  return (
    <>
      {parts.map((p, i) => {
        const show = p.str.slice(0, Math.max(0, remaining));
        remaining -= p.str.length;
        return show ? <span key={i} className={p.cls}>{show}</span> : null;
      })}
    </>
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

function Step({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-3 font-mono text-2xl font-bold text-muted-foreground/40">{number}</div>
      <div className="mb-2 font-mono text-sm font-semibold">{title}</div>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

function AgentCard({ icon, title, status, children }: { icon: React.ReactNode; title: string; status: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-card p-5">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 font-mono text-xs text-[color:var(--link)]">
          {icon}
          <span className="font-semibold">{title}</span>
        </div>
        <span className="flex items-center gap-1 rounded-sm bg-[color:var(--success)]/15 px-1.5 py-0.5 font-mono text-[9px] uppercase text-[color:var(--success)]">
          <span className="h-1 w-1 rounded-full bg-[color:var(--success)]" />
          {status}
        </span>
      </div>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}