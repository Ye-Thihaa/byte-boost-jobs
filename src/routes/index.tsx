import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  Target,
  GitBranch,
  Bell,
  RefreshCw,
  Send,
  Users,
  Building2,
  FileText,
  Menu,
  X,
  ChevronDown,
  Laptop,
  CalendarCheck,
  BadgeCheck,
  Sparkles,
  Plus,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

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

function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function Logo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M2 12h3.5l1.8-6 3.4 12 2.2-9 1.6 3h3.5l1.6-2.5 2.4 2.5H22"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Polar coordinate helper for radial layouts
function polarStyle(angleDeg: number, radius: number): React.CSSProperties {
  const rad = (angleDeg * Math.PI) / 180;
  const x = Math.cos(rad) * radius;
  const y = Math.sin(rad) * radius;
  return {
    position: "absolute",
    left: `calc(50% + ${x}px)`,
    top: `calc(50% + ${y}px)`,
    transform: "translate(-50%, -50%)",
  };
}

const SKILL_SIGNALS = [
  { label: "React", value: "12,402", pos: "left-4 top-10 sm:left-10" },
  { label: "TypeScript", value: "9,110", pos: "right-4 top-24 sm:right-14" },
  { label: "Python", value: "7,884", pos: "left-8 bottom-32 sm:left-16" },
  { label: "Rust", value: "2,210", pos: "right-6 bottom-16 sm:right-20" },
];

const PARTNERS = ["Nimbus Systems", "Kestrel Labs", "Orbital Data", "Pale Fire Co.", "Vantablack"];

const AGENTS = [
  { icon: <Bell className="h-5 w-5" />, title: "Follow-up", desc: "Nudges stalled applications automatically.", angle: -90 },
  { icon: <RefreshCw className="h-5 w-5" />, title: "Re-ranking", desc: "Learns from every 'not a fit' decision.", angle: -18 },
  { icon: <Send className="h-5 w-5" />, title: "Outreach", desc: "Drafts messages to top-ranked candidates.", angle: 54 },
  { icon: <BadgeCheck className="h-5 w-5" />, title: "Verification", desc: "Cross-checks skill claims against real work.", angle: 126 },
  { icon: <CalendarCheck className="h-5 w-5" />, title: "Scheduling", desc: "Coordinates interview times across time zones.", angle: 198 },
];

const DEV_FEATURES = [
  { icon: <GitBranch className="h-4 w-4" />, label: "Skill Diffs" },
  { icon: <Zap className="h-4 w-4" />, label: "Availability Toggle" },
  { icon: <FileText className="h-4 w-4" />, label: "Structured CV" },
  { icon: <Bell className="h-4 w-4" />, label: "Agent Follow-up" },
  { icon: <BadgeCheck className="h-4 w-4" />, label: "Verified Badge" },
  { icon: <Send className="h-4 w-4" />, label: "Direct Outreach" },
];

const COMPANY_FEATURES = [
  { icon: <Users className="h-4 w-4" />, label: "Candidate Ranking" },
  { icon: <Building2 className="h-4 w-4" />, label: "Live Talent Pool" },
  { icon: <RefreshCw className="h-4 w-4" />, label: "Re-ranking Agent" },
  { icon: <CalendarCheck className="h-4 w-4" />, label: "Scheduling Agent" },
  { icon: <Target className="h-4 w-4" />, label: "Directory Listing" },
  { icon: <Send className="h-4 w-4" />, label: "Bulk Outreach" },
];

const OFFERS = [
  { icon: <GitBranch className="h-5 w-5" />, title: "Skill Diffs", desc: "Match scores render as +react -jquery. See exactly what's missing before you apply." },
  { icon: <Zap className="h-5 w-5" />, title: "Availability Signal", desc: "Toggle a single boolean. Companies searching for available devs see you in real time." },
  { icon: <FileText className="h-5 w-5" />, title: "Structured CVs", desc: "One canonical template. Every profile fills the same schema. No PDFs, no parsing hell." },
  { icon: <Bell className="h-5 w-5" />, title: "Follow-up Agent", desc: "Stalled applications get nudged automatically — no manual chasing required." },
  { icon: <Building2 className="h-5 w-5" />, title: "Company Directory", desc: "Browse verified companies actively hiring, with live role counts and response times." },
  { icon: <RefreshCw className="h-5 w-5" />, title: "Re-ranking Agent", desc: "Rankings improve from real feedback — every 'not a fit' teaches the system something." },
];

const FAQS = [
  { q: "How does skill matching actually work?", a: "Your structured CV gets turned into a semantic fingerprint. Roles get the same treatment. Matching compares the two directly instead of scanning for keywords." },
  { q: "Is my profile visible to every company?", a: "No — only when your availability signal is on. Flip it off and you're invisible to new searches, but existing conversations stay open." },
  { q: "What do the agents actually do?", a: "Five background agents handle follow-ups, re-ranking, outreach, skill verification, and interview scheduling — so nothing you apply to goes stale." },
  { q: "Is DevMatch free for developers?", a: "Yes. Developers always join free. Companies pay for listings and outreach tools." },
];

function CoverSection() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const scrollToLanding = () => {
    document.getElementById("landing-start")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative flex min-h-screen flex-col overflow-hidden bg-navy px-4 text-center">
      {/* ambient glow blobs */}
      <div className="pointer-events-none absolute -left-20 top-1/4 h-72 w-72 rounded-full bg-[color:var(--accent)]/20 blur-[100px] animate-glow-pulse" />
      <div className="pointer-events-none absolute -right-20 bottom-1/4 h-72 w-72 rounded-full bg-[color:var(--accent)]/10 blur-[110px] animate-glow-pulse" style={{ animationDelay: "1.5s" }} />

      {/* top utility pill */}
      <div className={`mx-auto mt-8 transition-all duration-700 ${mounted ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0"}`}>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-navy-border bg-navy-card px-3 py-1.5 text-xs font-medium text-[color:var(--accent)]">
          <Sparkles className="h-3 w-3" />
          Unlock your skill score
          <ArrowRight className="h-3 w-3" />
        </span>
      </div>

      {/* floating skill-signal stat pills */}
      {SKILL_SIGNALS.map((s, i) => (
        <div
          key={s.label}
          className={`absolute ${s.pos} hidden animate-float-slow items-center gap-2 rounded-full border border-navy-border bg-navy-card/80 px-3 py-1.5 text-left backdrop-blur transition-all duration-700 sm:flex`}
          style={{ animationDelay: `-${i * 1.3}s`, transitionDelay: `${400 + i * 100}ms`, opacity: mounted ? 1 : 0 }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--accent)]" />
          <span className="text-xs font-medium text-navy-foreground">{s.label}</span>
          <span className="text-[10px] text-navy-muted">{s.value}</span>
        </div>
      ))}

      {/* center: rotating CSS-3D orb + headline */}
      <div className="relative m-auto flex max-w-2xl flex-col items-center pt-10">
        <div
          className={`relative mb-6 h-24 w-24 transition-all duration-700 ${mounted ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
          style={{ perspective: "600px" }}
        >
          <div
            className="absolute inset-0 rounded-2xl border-2 border-[color:var(--accent)]/60 bg-[color:var(--accent)]/10 animate-spin-3d"
            style={{ transformStyle: "preserve-3d" }}
          />
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-[color:var(--accent)] text-[color:var(--accent-foreground)]">
            <Logo className="h-8 w-8" />
          </div>
        </div>

        <h1
          className={`text-4xl font-bold leading-[1.05] tracking-tight text-navy-foreground transition-all duration-700 sm:text-6xl ${
            mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
          style={{ transitionDelay: "150ms" }}
        >
          One Signal for
          <br />
          <span className="text-[color:var(--accent)]">Real Hiring</span>
        </h1>
        <p
          className={`mx-auto mt-5 max-w-md text-navy-muted transition-all duration-700 sm:text-lg ${
            mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
          style={{ transitionDelay: "300ms" }}
        >
          Dive into a hiring platform where skill-diffs replace keyword theater — built by devs who were sick of both sides of the process.
        </p>

        <div
          className={`mt-8 flex flex-wrap justify-center gap-3 transition-all duration-700 ${mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          style={{ transitionDelay: "450ms" }}
        >
          <Link
            to="/auth"
            search={{ mode: "signup", role: "job_seeker" as const }}
            className="inline-flex items-center gap-2 rounded-lg bg-[color:var(--accent)] px-5 py-3 text-sm font-semibold text-[color:var(--accent-foreground)] transition-transform hover:-translate-y-0.5"
          >
            Open App <ArrowRight className="h-4 w-4" />
          </Link>
          <button onClick={scrollToLanding} className="inline-flex items-center gap-2 rounded-lg border border-navy-border px-5 py-3 text-sm font-semibold text-navy-foreground transition-colors hover:bg-navy-card">
            Discover More
          </button>
        </div>
      </div>

      {/* bottom: scroll counter + partner strip */}
      <div className="relative z-10 mb-8">
        <button
          onClick={scrollToLanding}
          className={`mx-auto mb-8 flex items-center gap-2 text-navy-muted transition-all duration-700 hover:text-navy-foreground ${mounted ? "opacity-100" : "opacity-0"}`}
          style={{ transitionDelay: "600ms" }}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-navy-border">
            <ChevronDown className="h-3.5 w-3.5 animate-bounce" />
          </span>
          <span className="text-xs font-medium">01/02 · Scroll down</span>
        </button>

        <div className="border-t border-navy-border pt-6">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 opacity-60">
            {PARTNERS.map((p) => (
              <span key={p} className="text-xs font-semibold uppercase tracking-wide text-navy-muted">
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function OrbitToggleSection() {
  const [view, setView] = useState<"developer" | "company">("developer");
  const features = view === "developer" ? DEV_FEATURES : COMPANY_FEATURES;

  return (
    <section className="border-t border-border bg-card/40 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <Reveal>
          <span className="inline-block -rotate-1 rounded-full border-2 border-[color:var(--accent)] bg-[color:var(--accent)]/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[color:var(--accent)]">
            pick your side
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Built for Both Sides</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
            Same platform, two very different toolkits. Flip the switch and watch it change.
          </p>
        </Reveal>

        <Reveal delay={100}>
          <div className="mx-auto mt-8 inline-flex items-center rounded-full border border-border bg-background p-1">
            <button
              onClick={() => setView("developer")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                view === "developer" ? "bg-[color:var(--primary)] text-[color:var(--primary-foreground)]" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Laptop className="h-4 w-4" /> Developer
            </button>
            <button
              onClick={() => setView("company")}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                view === "company" ? "bg-[color:var(--primary)] text-[color:var(--primary-foreground)]" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Building2 className="h-4 w-4" /> Company
            </button>
          </div>
        </Reveal>

        <Reveal delay={150}>
          <div className="relative mx-auto mt-14 h-[340px] w-full max-w-[380px] sm:h-[420px] sm:max-w-[420px]">
            {/* orbit ring */}
            <div className="absolute inset-8 rounded-full border border-dashed border-border sm:inset-12" />

            {/* center rotating 3D icon */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ perspective: "700px" }}>
              <div
                key={view}
                className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-[color:var(--primary)] text-[color:var(--primary-foreground)] shadow-xl animate-pop-in sm:h-28 sm:w-28"
                style={{ transformStyle: "preserve-3d" }}
              >
                <div className="animate-spin-3d">
                  {view === "developer" ? <Laptop className="h-10 w-10 sm:h-12 sm:w-12" /> : <Building2 className="h-10 w-10 sm:h-12 sm:w-12" />}
                </div>
              </div>
            </div>

            {/* orbiting feature pills */}
            {features.map((f, i) => {
              const angle = -90 + i * 60;
              const radius = 160;
              return (
                <div key={`${view}-${f.label}`} style={{ ...polarStyle(angle, radius), animationDelay: `${i * 60}ms` }} className="animate-pop-in">
                  <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-medium shadow-sm sm:text-xs">
                    <span className="text-[color:var(--accent)]">{f.icon}</span>
                    {f.label}
                  </span>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ConnectedAgents() {
  return (
    <section id="agents" className="border-t border-border bg-navy">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal>
          <div className="mb-12 text-center">
            <span className="inline-block rotate-1 rounded-full border-2 border-[color:var(--accent)] bg-[color:var(--accent)]/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[color:var(--accent)]">
              running 24/7
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-navy-foreground sm:text-3xl">5 Agents. All Connected.</h2>
            <p className="mx-auto mt-2 max-w-md text-navy-muted">Not five separate tools — one loop that keeps every application moving.</p>
          </div>
        </Reveal>

        {/* radial diagram — desktop */}
        <Reveal delay={100} className="relative mx-auto hidden h-[440px] w-full max-w-[440px] lg:block">
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 440 440">
            {AGENTS.map((a) => {
              const rad = (a.angle * Math.PI) / 180;
              const x2 = 220 + Math.cos(rad) * 170;
              const y2 = 220 + Math.sin(rad) * 170;
              return (
                <line
                  key={a.title}
                  x1={220}
                  y1={220}
                  x2={x2}
                  y2={y2}
                  stroke="var(--accent)"
                  strokeWidth="1.5"
                  opacity="0.5"
                  className="animate-arc-flow"
                />
              );
            })}
          </svg>

          <div className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-navy-border bg-navy-card animate-glow-pulse">
            <Logo className="h-6 w-6 text-[color:var(--accent)]" />
            <span className="mt-1 text-[10px] font-semibold text-navy-foreground">AI Core</span>
          </div>

          {AGENTS.map((a) => (
            <div key={a.title} style={polarStyle(a.angle, 170)} className="group w-40 -translate-x-1/2 -translate-y-1/2">
              <div className="rounded-xl border border-navy-border bg-navy-card p-3 text-left transition-all hover:-translate-y-1 hover:border-[color:var(--accent)]/50">
                <span className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[color:var(--accent)]/15 text-[color:var(--accent)]">
                  {a.icon}
                </span>
                <div className="text-xs font-semibold text-navy-foreground">{a.title} Agent</div>
                <div className="mt-0.5 text-[11px] text-navy-muted">{a.desc}</div>
              </div>
            </div>
          ))}
        </Reveal>

        {/* stacked cards — mobile/tablet fallback */}
        <div className="grid gap-4 sm:grid-cols-2 lg:hidden">
          {AGENTS.map((a, i) => (
            <Reveal key={a.title} delay={i * 60}>
              <div className="rounded-xl border border-navy-border bg-navy-card p-4 text-left">
                <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[color:var(--accent)]/15 text-[color:var(--accent)]">
                  {a.icon}
                </span>
                <div className="text-sm font-semibold text-navy-foreground">{a.title} Agent</div>
                <div className="mt-1 text-xs text-navy-muted">{a.desc}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQSection() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
      <Reveal>
        <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Questions? Answers.</h2>
      </Reveal>
      <div className="mt-10 space-y-3">
        {FAQS.map((f, i) => (
          <Reveal key={f.q} delay={i * 60}>
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold"
              >
                {f.q}
                <Plus className={`h-4 w-4 flex-shrink-0 transition-transform ${open === i ? "rotate-45" : ""}`} />
              </button>
              <div className={`grid transition-all duration-300 ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <p className="px-5 pb-4 text-sm text-muted-foreground">{f.a}</p>
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <CoverSection />

      {/* Header */}
      <div id="landing-start" />
      <header className="border-b border-border">
        <div className="mx-auto flex h-20 max-w-6xl items-center px-4 sm:px-6">
          <Link to="/" className="group flex items-center gap-2 text-lg font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[color:var(--primary)] text-[color:var(--primary-foreground)] transition-transform duration-300 group-hover:rotate-6">
              <Logo className="h-4 w-4" />
            </span>
            DevMatch
            <span className="hidden -rotate-2 rounded-full border border-[color:var(--accent)] bg-[color:var(--accent)]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[color:var(--accent)] sm:inline-block">
              beta
            </span>
          </Link>

          <nav className="ml-10 hidden items-center gap-8 text-sm font-medium text-muted-foreground sm:flex">
            <a href="#home" className="relative text-foreground after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-full after:bg-[color:var(--accent)]">Home</a>
            <a href="#about" className="relative transition-colors hover:text-foreground after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-0 after:bg-[color:var(--accent)] after:transition-all hover:after:w-full">About</a>
            <a href="#offer" className="relative transition-colors hover:text-foreground after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-0 after:bg-[color:var(--accent)] after:transition-all hover:after:w-full">What You Get</a>
            <a href="#agents" className="relative transition-colors hover:text-foreground after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-0 after:bg-[color:var(--accent)] after:transition-all hover:after:w-full">Agents</a>
          </nav>

          <div className="ml-auto hidden items-center gap-3 sm:flex">
            <Link to="/auth" search={{ mode: "login" }} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              Log in
            </Link>
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="rounded-lg bg-[color:var(--primary)] px-5 py-2.5 text-sm font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0"
            >
              Get Started
            </Link>
          </div>

          <button onClick={() => setMenuOpen((v) => !v)} className="ml-auto p-2 text-foreground sm:hidden" aria-label="Toggle menu">
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="animate-[fade-in-down_0.25s_ease-out] flex flex-col gap-1 border-t border-border px-4 py-3 text-sm sm:hidden">
            <a href="#home" className="rounded-lg px-3 py-2 hover:bg-secondary">Home</a>
            <a href="#about" className="rounded-lg px-3 py-2 hover:bg-secondary">About</a>
            <a href="#offer" className="rounded-lg px-3 py-2 hover:bg-secondary">What You Get</a>
            <a href="#agents" className="rounded-lg px-3 py-2 hover:bg-secondary">Agents</a>
            <Link to="/auth" search={{ mode: "login" }} className="rounded-lg px-3 py-2 hover:bg-secondary">Log in</Link>
            <Link to="/auth" search={{ mode: "signup" }} className="mt-1 rounded-lg bg-[color:var(--primary)] px-3 py-2 text-center font-semibold text-[color:var(--primary-foreground)]">
              Get Started
            </Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <section id="home" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <Reveal>
              <div className="mb-5 inline-flex -rotate-1 items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-[color:var(--link)]">
                <Zap className="h-3 w-3" />
                built by devs sick of ATS hell
              </div>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Find Your Next Role
                <br />
                with{" "}
                <span className="relative inline-block text-[color:var(--accent)]">
                  Skill Signals
                  <span className="absolute -bottom-1 left-0 h-1 w-full origin-left scale-x-0 animate-[scale-in_0.8s_ease-out_0.6s_forwards] rounded-full bg-[color:var(--accent)]/40" />
                </span>
              </h1>
            </Reveal>

            <Reveal delay={160}>
              <p className="mt-6 max-w-lg text-lg text-muted-foreground">
                DevMatch is a hiring platform for developers who are tired of keyword-stuffed
                CVs and companies who need signal, not noise. Structured CVs, skill-diffs,
                and agents that follow through.
              </p>
            </Reveal>

            <Reveal delay={240}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/auth"
                  search={{ mode: "signup", role: "job_seeker" as const }}
                  className="group inline-flex items-center gap-2 rounded-lg bg-[color:var(--primary)] px-5 py-3 text-sm font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[color:var(--primary)]/20 active:translate-y-0"
                >
                  Get Started Today
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/auth"
                  search={{ mode: "signup", role: "company" as const }}
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:bg-secondary active:translate-y-0"
                >
                  Hire on DevMatch
                </Link>
              </div>
            </Reveal>
          </div>

          {/* Decorative network diagram */}
          <Reveal delay={200} className="relative hidden h-[340px] lg:block">
            <svg viewBox="0 0 400 340" className="absolute inset-0 h-full w-full" fill="none">
              <circle cx="150" cy="130" r="26" stroke="var(--border)" strokeWidth="1.5" className="animate-glow-pulse" />
              <circle cx="150" cy="130" r="6" fill="var(--muted-foreground)" opacity="0.4" />
              <circle cx="175" cy="215" r="6" fill="var(--muted-foreground)" opacity="0.4" />
              <line x1="60" y1="60" x2="150" y2="130" stroke="var(--accent)" strokeWidth="1.5" opacity="0.5" className="animate-draw-line" />
              <line x1="150" y1="130" x2="300" y2="70" stroke="var(--accent)" strokeWidth="1.5" opacity="0.5" className="animate-draw-line" style={{ animationDelay: "-5s" }} />
              <line x1="150" y1="130" x2="175" y2="215" stroke="var(--accent)" strokeWidth="1.5" opacity="0.5" className="animate-draw-line" style={{ animationDelay: "-10s" }} />
              <line x1="175" y1="215" x2="340" y2="245" stroke="var(--accent)" strokeWidth="1.5" opacity="0.5" className="animate-draw-line" style={{ animationDelay: "-15s" }} />
              <circle cx="60" cy="60" r="4" fill="var(--accent)" className="animate-float" />
              <circle cx="300" cy="70" r="4" fill="var(--accent)" className="animate-float-slow" style={{ animationDelay: "-2s" }} />
              <circle cx="340" cy="245" r="4" fill="var(--accent)" className="animate-float" style={{ animationDelay: "-3s" }} />
            </svg>

            <Pill className="left-2 top-8 animate-float" icon={<Target className="h-3.5 w-3.5" />} label="Skill Match" />
            <Pill className="right-4 top-2 animate-float-slow" icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Verified CV" style={{ animationDelay: "-1.5s" }} />
            <Pill className="right-0 top-[210px] animate-float" icon={<Bell className="h-3.5 w-3.5" />} label="Agent Follow-up" style={{ animationDelay: "-2.5s" }} />
          </Reveal>
        </div>
      </section>

      {/* Category pill bar — dark, auto-scrolling marquee */}
      <div className="group overflow-hidden border-y border-navy-border bg-navy py-4">
        <div className="flex w-max animate-marquee gap-3 px-4 group-hover:[animation-play-state:paused]">
          {[...Array(2)].flatMap((_, r) =>
            ["Engineering", "Design", "Product", "Data & ML", "Marketing", "Sales", "Operations", "Support"].map((c, i) => (
              <span
                key={`${c}-${r}-${i}`}
                className="flex-shrink-0 rounded-full border border-navy-border bg-navy-card px-4 py-2 text-xs font-medium text-navy-foreground/90 transition-colors hover:border-[color:var(--accent)]/50 hover:text-[color:var(--accent)]"
              >
                {c}
              </span>
            ))
          )}
        </div>
      </div>

      {/* About — dark split section */}
      <section id="about" className="bg-navy">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <Reveal>
            <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
              <div>
                <div className="mb-3 text-sm font-semibold text-[color:var(--accent)]">About DevMatch</div>
                <p className="max-w-md text-navy-muted">
                  DevMatch is a trusted matching layer between developers and the companies
                  hiring them. We replace keyword-matching theater with structured skill
                  signals and agents that keep the process moving.
                </p>

                <div className="mt-6 text-sm font-semibold text-navy-foreground">Our Core Values</div>
                <div className="mt-3 space-y-3">
                  <Reveal><ValueRow icon={<ShieldCheck className="h-4 w-4" />} title="Transparency" desc="Every match shows exactly why it happened — no black-box scoring." /></Reveal>
                  <Reveal delay={80}><ValueRow icon={<Zap className="h-4 w-4" />} title="Signal Quality" desc="Structured data beats parsed PDFs. One schema, every profile." /></Reveal>
                  <Reveal delay={160}><ValueRow icon={<Target className="h-4 w-4" />} title="Follow-through" desc="Agents keep applications moving so nothing goes stale." /></Reveal>
                </div>
              </div>

              <div className="rounded-2xl border border-navy-border bg-navy-card p-6 transition-all hover:border-[color:var(--accent)]/40">
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--accent)]/15 text-[color:var(--accent)] animate-glow-pulse">
                    <Users className="h-5 w-5" />
                  </span>
                  <Zap className="h-4 w-4 text-navy-muted" />
                </div>
                <div className="mb-2 text-center text-sm font-semibold text-navy-foreground">Why Choose DevMatch?</div>
                <p className="text-center text-sm text-navy-muted">
                  We combine skill-level matching with autonomous follow-up to deliver
                  hires that actually stick. Purpose-built for developers and the teams
                  hiring them.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-navy-muted">
                  {[
                    "Structured, comparable skill-diffs",
                    "Agents that follow through automatically",
                    "Real-time availability, not stale resumes",
                    "Transparent, explainable match scores",
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[color:var(--accent)]" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* What You Get — light grid */}
      <section id="offer" className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <Reveal>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">What You Get</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Everything you need to hire — or get hired — without the keyword-matching theater.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 text-left sm:grid-cols-2 lg:grid-cols-3">
          {OFFERS.map((o, i) => (
            <Reveal key={o.title} delay={i * 60}>
              <div className="group h-full rounded-2xl bg-card p-6 transition-all duration-300 hover:-translate-y-1.5 hover:rotate-1 hover:shadow-xl hover:shadow-black/5">
                <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[color:var(--accent)]/15 text-[color:var(--accent)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                  {o.icon}
                </span>
                <div className="mb-1.5 font-semibold">{o.title}</div>
                <p className="text-sm text-muted-foreground">{o.desc}</p>
                <button className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[color:var(--link)]">
                  Discover More <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <OrbitToggleSection />

      <ConnectedAgents />

      <FAQSection />

      {/* Closing CTA — dark navy banner */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Reveal>
          <div className="group relative overflow-hidden rounded-2xl bg-navy px-6 py-14 text-center">
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[color:var(--accent)]/10 blur-[90px] animate-glow-pulse" />
            <span className="absolute left-6 top-6 h-2 w-2 rounded-full bg-navy-muted" />
            <h2 className="relative text-2xl font-bold text-navy-foreground sm:text-3xl">Need Your Next Hire?</h2>
            <p className="relative mx-auto mt-3 max-w-md text-navy-muted">
              Every role is different. Let's match it to developers with the exact skills it needs.
            </p>
            <Link
              to="/auth"
              search={{ mode: "signup", role: "company" as const }}
              className="relative mt-7 inline-flex items-center gap-2 rounded-lg bg-[color:var(--accent)] px-6 py-3 text-sm font-semibold text-[color:var(--accent-foreground)] transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[color:var(--accent)]/30"
            >
              Book a Walkthrough <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 text-xs text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} DevMatch</span>
          <span>build 0.1.0-alpha</span>
        </div>
      </footer>
    </div>
  );
}

function Pill({ icon, label, className = "", style }: { icon: React.ReactNode; label: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      style={style}
      className={`absolute flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium shadow-sm transition-shadow hover:shadow-md ${className}`}
    >
      <span className="text-[color:var(--accent)]">{icon}</span>
      {label}
    </div>
  );
}

function ValueRow({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-navy-border bg-navy-card p-3.5 transition-all hover:-translate-y-0.5 hover:border-[color:var(--accent)]/40">
      <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[color:var(--accent)]/15 text-[color:var(--accent)]">
        {icon}
      </span>
      <div>
        <div className="text-sm font-semibold text-navy-foreground">{title}</div>
        <div className="text-xs text-navy-muted">{desc}</div>
      </div>
    </div>
  );
}