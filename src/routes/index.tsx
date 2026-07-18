import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Zap,
  ShieldCheck,
  Target,
  GitBranch,
  RefreshCw,
  Send,
  Building2,
  Menu,
  X,
  Laptop,
  BadgeCheck,
  Sparkles,
  Quote,
  Play,
  Star,
  Mail,
  Clock,
  Globe,
  Headphones,
  Cpu,
  Radar,
  Wifi,
  Filter,
  Layers,
  Github,
  Linkedin,
  Twitter,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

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
      className={`transition-all duration-700 ease-out ${inView ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"} ${className}`}
    >
      {children}
    </div>
  );
}

function Logo({ className = "h-4 w-4" }: { className?: string }) {
  const tentacles = [
    { x: 6.5, d: "M6.5 13 C 5 16, 4 17, 5 21", delay: "0s" },
    { x: 9, d: "M9 14.5 C 8 18, 7.5 19, 8.5 22.5", delay: "0.15s" },
    { x: 12, d: "M12 15 C 12 19, 12 20, 12 23", delay: "0.3s" },
    { x: 15, d: "M15 14.5 C 16 18, 16.5 19, 15.5 22.5", delay: "0.15s" },
    { x: 17.5, d: "M17.5 13 C 19 16, 20 17, 19 21", delay: "0s" },
  ];

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      {/* head */}
      <ellipse cx="12" cy="10" rx="6.2" ry="5.4" fill="currentColor" />
      {/* eyes */}
      <circle cx="9.6" cy="9" r="1" fill="var(--background)" />
      <circle cx="14.4" cy="9" r="1" fill="var(--background)" />

      {/* tentacles */}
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

// ── Data ──

const NAV = [
  { href: "#platform", label: "Platform" },
  { href: "#agents", label: "Agents" },
  { href: "#pricing", label: "Pricing" },
  { href: "#work", label: "Work" },
];

const STAT_BAND = [
  { value: "3M+", label: "Skill Signals Indexed" },
  { value: "95%", label: "Match Accuracy" },
  { value: "88%", label: "Response Rate" },
];

const PARTNERS = ["Nimbus Systems", "Kestrel Labs", "Orbital Data", "Pale Fire Co.", "Vantablack"];

const ICON_STRIP = [
  { icon: <Target className="h-6 w-6" />, title: "Real-Time Matching", desc: "Unbeatable signal" },
  { icon: <RefreshCw className="h-6 w-6" />, title: "Re-Ranking Engine", desc: "Learns every day" },
  { icon: <ShieldCheck className="h-6 w-6" />, title: "Verified-Skill Core", desc: "No fake claims" },
  { icon: <Zap className="h-6 w-6" />, title: "Next-Gen Outreach", desc: "Zero wait limits" },
];

const NUMBERED_FEATURES = [
  { n: "1", icon: <GitBranch className="h-5 w-5" />, title: "Skill Diffs", desc: "Match scores render as +react −jquery, mapping candidates to roles directly." },
  { n: "2", icon: <Radar className="h-5 w-5" />, title: "Real-Time Ranking", desc: "Optimize sourcing decisions with live-updating candidate scores." },
  { n: "3", icon: <Layers className="h-5 w-5" />, title: "Structured Pipeline", desc: "One schema across every profile. No PDFs, no parsing, no guessing." },
];

const PILLARS = [
  { tag: "MATCH-CORE", title: "VERIFIED-CORE MATCHING ENGINE", specs: ["24 Signals / 12 Traits Compared", "Up to 1.8x Match Precision"] },
  { tag: "AGENT-MESH", title: "FOLLOW-THROUGH AGENT MESH", specs: ["Dual Outreach + Re-Rank Loop", "Zero Manual Chasing"] },
  { tag: "SCHEMA", title: "STRUCTURED CV SCHEMA", specs: ["Single Canonical Template", "99.5% Parse-Free Accuracy"] },
];

const DASHBOARD_BENEFITS = [
  { title: "Faster Time-to-Hire", desc: "Cut screening cycles down from weeks to days." },
  { title: "Transparent Match Scores", desc: "Every ranking shows exactly why it landed there." },
  { title: "Scales With Your Pipeline", desc: "From one open role to fifty, same signal quality." },
  { title: "Dedicated Agent Support", desc: "Five background agents keep applications moving." },
];

const QUICK_FACTS = [
  { icon: <Clock className="h-4 w-4" />, label: "Response Time", value: "< 2hrs" },
  { icon: <Target className="h-4 w-4" />, label: "Accuracy", value: "94%" },
  { icon: <Globe className="h-4 w-4" />, label: "Regions", value: "40+" },
  { icon: <Wifi className="h-4 w-4" />, label: "Integrations", value: "18" },
  { icon: <ShieldCheck className="h-4 w-4" />, label: "Uptime", value: "99.9%" },
  { icon: <Headphones className="h-4 w-4" />, label: "Support", value: "24/7" },
  { icon: <Cpu className="h-4 w-4" />, label: "Active Roles", value: "1.2K" },
];

const DIFFERENTIATORS = [
  { icon: <Filter className="h-6 w-6" />, title: "Cross-Platform Sourcing", desc: "Pull candidates and roles from every channel into one ranked view." },
  { icon: <Sparkles className="h-6 w-6" />, title: "AI-Powered Ranking", desc: "Scoring that reasons about skill overlap, not keyword frequency." },
  { icon: <BadgeCheck className="h-6 w-6" />, title: "Train With Your Criteria", desc: "Teach the ranking model what 'a fit' means for your team specifically." },
];

const DEV_FEATURES = ["Skill Diffs", "Availability Toggle", "Structured CV", "Agent Follow-up", "Verified Badge", "Direct Outreach"];
const COMPANY_FEATURES = ["Candidate Ranking", "Live Talent Pool", "Re-ranking Agent", "Scheduling Agent", "Directory Listing", "Bulk Outreach"];

const TESTIMONIALS = [
  { quote: "The skill-diff view is the first hiring tool that showed me exactly what I was missing before I applied, not after I got rejected.", name: "Alex Rivera", role: "Senior Frontend Engineer" },
  { quote: "We cut our first-response time in half. The follow-up agent alone paid for the seat.", name: "Priya Nandan", role: "Head of Talent, Kestrel Labs" },
  { quote: "One structured CV, every company sees the same thing. No more reformatting for every ATS.", name: "Jordan Ellis", role: "Backend Developer" },
];

const FOOTER_COLS = [
  { title: "Company", links: ["About", "Careers", "Blog", "Contact"] },
  { title: "Product", links: ["Skill Diffs", "Agents", "Directory", "Pricing"] },
  { title: "Resources", links: ["Docs", "API", "Status", "Guides"] },
];

// ── Header ──

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navIcons = [
    { href: "#platform", label: "Platform", icon: <Layers className="h-4 w-4" /> },
    { href: "#agents", label: "Agents", icon: <Cpu className="h-4 w-4" /> },
    { href: "#pricing", label: "Pricing", icon: <Target className="h-4 w-4" /> },
    { href: "#work", label: "Work", icon: <Building2 className="h-4 w-4" /> },
  ];

  return (
    <>
      {/* Horizontal nav — visible at the top of the page */}
      <header
        className={`sticky top-4 z-30 px-4 transition-all duration-500 ease-out sm:px-6 ${
          scrolled ? "pointer-events-none -translate-y-6 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-2 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150 sm:px-3">
            <Link to="/" className="group flex flex-shrink-0 items-center justify-center rounded-full bg-white/10 p-2 transition-transform duration-300 group-hover:rotate-6">
              <Logo className="h-5 w-5 text-[color:var(--accent)]" />
            </Link>

            <nav className="hidden flex-1 items-center justify-center gap-6 text-sm font-medium text-white/70 sm:flex">
              {NAV.map((n) => (
                <a key={n.label} href={n.href} className="transition-colors hover:text-white">
                  {n.label}
                </a>
              ))}
            </nav>

            <div className="ml-auto hidden items-center gap-2 sm:flex">
              <Link to="/auth" search={{ mode: "signin", role: "company" as const }} className="rounded-full px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:text-white">
                Login
              </Link>
              <Link
                to="/auth"
                search={{ mode: "signup", role: "company" as const }}
                className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black transition-all hover:-translate-y-0.5 hover:bg-white/90"
              >
                Request Demo
              </Link>
            </div>

            <button onClick={() => setMenuOpen((v) => !v)} className="ml-auto rounded-full p-2 text-white sm:hidden" aria-label="Toggle menu">
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {menuOpen && (
            <div className="mt-2 flex flex-col gap-1 rounded-3xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150 sm:hidden">
              {NAV.map((n) => (
                <a key={n.label} href={n.href} className="rounded-lg px-3 py-2 hover:bg-white/[0.08] hover:text-white">
                  {n.label}
                </a>
              ))}
              <Link to="/auth" search={{ mode: "signin", role: "company" as const }} className="rounded-lg px-3 py-2 hover:bg-white/[0.08] hover:text-white">Login</Link>
              <Link to="/auth" search={{ mode: "signup", role: "company" as const }} className="mt-1 rounded-full bg-white px-3 py-2 text-center font-semibold text-black">
                Request Demo
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Vertical dock — appears on the left edge once you scroll, stays visible the whole time */}
      <nav
        className={`fixed left-4 top-1/2 z-30 -translate-y-1/2 transition-all duration-500 ease-out ${
          scrolled ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-16 opacity-0"
        }`}
      >
        <div className="flex flex-col items-center gap-1 rounded-full border border-white/15 bg-white/10 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150">
          <Link to="/" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
            <Logo className="h-4 w-4 text-[color:var(--accent)]" />
          </Link>
          <div className="my-1 h-px w-6 bg-white/10" />
          {navIcons.map((n) => (
            <a
              key={n.label}
              href={n.href}
              title={n.label}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-[color:var(--accent)]"
            >
              {n.icon}
            </a>
          ))}
          <div className="my-1 h-px w-6 bg-white/10" />
          <Link
            to="/auth"
            search={{ mode: "signup", role: "company" as const }}
            title="Request Demo"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--accent)] text-white transition-transform hover:scale-105"
          >
            <Send className="h-4 w-4" />
          </Link>
        </div>
      </nav>
    </>
  );
}

// ── Hero (AgentAI style: huge headline, inline colored keywords, floating stat badges, glowing creature art) ──

function GlowCreature() {
  return (
    <svg viewBox="0 0 320 320" className="h-full w-full overflow-visible">
      <defs>
        <radialGradient id="creatureGlow" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FF4A4A" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#FF2B2B" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#5C0A0A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy="110" rx="90" ry="70" fill="url(#creatureGlow)" className="animate-glow-pulse" />
      <ellipse cx="160" cy="105" rx="62" ry="46" fill="#FF2B2B" opacity="0.85" />
      <ellipse cx="160" cy="105" rx="62" ry="46" fill="none" stroke="#FF4A4A" strokeWidth="1.5" opacity="0.6" />
      {Array.from({ length: 9 }).map((_, i) => {
        const x = 90 + i * 18;
        const sway = i % 2 === 0 ? 12 : -10;
        return (
          <path
            key={i}
            d={`M${x} 145 C ${x + sway} 200, ${x - sway} 240, ${x} 300`}
            stroke="#FF2B2B"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
            opacity="0.55"
            className="animate-float-slow"
            style={{ animationDelay: `${i * 0.3}s` }}
          />
        );
      })}
    </svg>
  );
}

function Hero() {
  return (
    <section id="home" className="relative overflow-hidden bg-navy px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
      <div className="pointer-events-none absolute right-0 top-0 h-[500px] w-[500px] rounded-full bg-[color:var(--accent)]/10 blur-[120px]" />
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <Reveal>
            <span className="glass-panel inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-[color:var(--accent)]">
              <Sparkles className="h-3 w-3" /> AI Hiring Agency
            </span>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="mt-5 text-5xl font-bold leading-[1.02] tracking-tight text-navy-foreground sm:text-6xl">
              Your Next Dev
              <br />
              Hire, <span className="text-[color:var(--accent)] [text-shadow:0_0_30px_rgba(255,74,74,0.5)]">On Demand</span>
            </h1>
          </Reveal>
          <Reveal delay={140}>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/auth" search={{ mode: "signup", role: "job_seeker" as const }} className="glow-crimson inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-5 py-3 text-sm font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5">
                View Roles
              </Link>
              <Link to="/auth" search={{ mode: "signup", role: "company" as const }} className="glass-panel inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold text-navy-foreground transition-all hover:-translate-y-0.5 hover:bg-white/[0.06]">
                View Pricing Plans
              </Link>
            </div>
          </Reveal>

          <Reveal delay={220}>
            <p className="mt-10 max-w-lg text-navy-muted">
              We <span className="font-semibold text-[color:var(--accent)]">match</span> and{" "}
              <span className="font-semibold text-[color:var(--accent)]">deploy</span> developers with
              people at the core, ensuring every hire <span className="font-semibold text-[color:var(--accent)]">enhances</span> a
              real team, not just a headcount.
            </p>
          </Reveal>

          <Reveal delay={280}>
            <div className="mt-6 flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-sm text-navy-muted">
                <Star className="h-4 w-4 fill-[color:var(--accent)] text-[color:var(--accent)]" />
                4.9 average rating
              </span>
              <span className="text-sm text-navy-muted">Remote-first · matching worldwide</span>
            </div>
          </Reveal>
        </div>

        <div className="relative h-[320px] sm:h-[380px]">
          <GlowCreature />
          <div className="glass-panel absolute -left-2 top-4 rounded-xl px-4 py-2.5 shadow-[0_0_30px_rgba(255,43,43,0.2)] sm:left-2">
            <div className="text-lg font-bold text-navy-foreground">230+</div>
            <div className="text-[11px] text-navy-muted">Companies hiring</div>
          </div>
          <div className="glass-panel absolute -right-2 top-1/2 rounded-xl px-4 py-2.5 shadow-[0_0_30px_rgba(255,43,43,0.2)] sm:right-2">
            <div className="text-lg font-bold text-navy-foreground">400+</div>
            <div className="text-[11px] text-navy-muted">Placements made</div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatBand() {
  return (
    <div className="border-y border-navy-border bg-navy">
      <div className="mx-auto grid max-w-6xl grid-cols-3 gap-4 px-4 py-8 text-center sm:px-6">
        {STAT_BAND.map((s, i) => (
          <Reveal key={s.label} delay={i * 60}>
            <div className="text-3xl font-bold text-[color:var(--accent)] sm:text-4xl">{s.value}</div>
            <div className="mt-1 text-xs text-navy-muted sm:text-sm">{s.label}</div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

function TrustBar() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 text-center sm:px-6">
      <Reveal>
        <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Trusted by innovative leaders</div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 opacity-70">
          {PARTNERS.map((p) => (
            <span key={p} className="text-sm font-semibold text-foreground">{p}</span>
          ))}
        </div>
      </Reveal>
    </div>
  );
}

function IconStrip() {
  return (
    <div className="border-y border-navy-border bg-navy">
      <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-navy-border sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {ICON_STRIP.map((f, i) => (
          <Reveal key={f.title} delay={i * 60} className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <span className="text-[color:var(--accent)]">{f.icon}</span>
            <div className="text-xs font-bold uppercase tracking-wide text-navy-foreground">{f.title}</div>
            <div className="text-[11px] text-navy-muted">{f.desc}</div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

function NumberedFeatures() {
  return (
    <section id="platform" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
      <Reveal className="text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Key Platform Features</h2>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">Three steps between a stalled search and a signed offer.</p>
      </Reveal>

      <div className="relative mt-14 pl-10 sm:pl-14">
        <div className="absolute left-[15px] top-2 bottom-2 w-px bg-gradient-to-b from-[color:var(--accent)]/60 via-navy-border to-transparent sm:left-[19px]" />
        <div className="space-y-12">
          {NUMBERED_FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 100} className="relative">
              <span className="absolute -left-10 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-[color:var(--primary)] text-xs font-bold text-[color:var(--primary-foreground)] shadow-[0_0_20px_rgba(255,43,43,0.4)] sm:-left-14 sm:h-10 sm:w-10">
                {f.n}
              </span>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
                  <span className="text-[color:var(--accent)]">{f.icon}</span>
                  {f.title}
                </h3>
                <button className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-[color:var(--link)]">
                  Learn More <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">{f.desc}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function PillarCards() {
  return (
    <section className="border-t border-border bg-card/40 py-16 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <Reveal className="text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Hardware-Grade Matching Core</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">Three subsystems, laid out spec-sheet style.</p>
        </Reveal>

        <div className="mt-10 overflow-hidden rounded-2xl border border-navy-border">
          {PILLARS.map((p, i) => (
            <Reveal key={p.title} delay={i * 70}>
              <div className={`group flex flex-col gap-4 px-5 py-6 transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center sm:gap-8 sm:px-8 ${i !== 0 ? "border-t border-navy-border" : ""}`}>
                <div className="flex items-center gap-4 sm:w-72 sm:flex-shrink-0">
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-[color:var(--primary)]/15 text-[color:var(--accent)] shadow-[0_0_0_rgba(255,43,43,0)] transition-shadow group-hover:shadow-[0_0_25px_rgba(255,43,43,0.35)]">
                    <Cpu className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{p.tag}</div>
                    <div className="text-sm font-bold uppercase tracking-wide text-[color:var(--accent)]">{p.title}</div>
                  </div>
                </div>
                <div className="grid flex-1 grid-cols-1 gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
                  {p.specs.map((s) => (
                    <div key={s} className="flex items-center gap-2">
                      <span className="h-1 w-1 flex-shrink-0 rounded-full bg-[color:var(--accent)]" /> {s}
                    </div>
                  ))}
                </div>
                <button className="inline-flex flex-shrink-0 items-center gap-1 text-xs font-semibold uppercase tracking-wide text-[color:var(--link)] sm:ml-auto">
                  Details <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function DashboardBenefits() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <Reveal>
          <div className="glass-panel rounded-2xl p-5 shadow-[0_0_60px_rgba(255,43,43,0.15)] sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="text-sm font-semibold text-foreground">Senior Frontend Role — Live Ranking</div>
              <span className="flex h-2 w-2 rounded-full bg-[color:var(--accent)] shadow-[0_0_8px_var(--accent)]" />
            </div>
            <div className="space-y-3">
              {[
                { name: "S. Okafor", role: "Senior Frontend", match: 96, add: ["react", "typescript"], remove: ["jquery"] },
                { name: "L. Petrova", role: "Backend / Go", match: 91, add: ["postgres", "grpc"], remove: [] },
                { name: "M. Haddad", role: "Full-Stack", match: 87, add: ["next.js", "prisma"], remove: ["php"] },
              ].map((c) => (
                <div key={c.name} className="rounded-xl border border-navy-border bg-black/30 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-foreground">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.role}</div>
                    </div>
                    <div className="text-lg font-bold text-[color:var(--accent)]">{c.match}%</div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px]">
                    {c.add.map((s) => <span key={s} className="skill-add">+{s}</span>)}
                    {c.remove.map((s) => <span key={s} className="skill-remove">-{s}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <span className="glass-panel inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide text-[color:var(--accent)]">
            drive results
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Optimize Every Hire</h2>
          <div className="mt-6 space-y-4">
            {DASHBOARD_BENEFITS.map((b, i) => (
              <div key={b.title} className="flex items-start gap-3">
                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[color:var(--primary)]/15 text-xs font-bold text-[color:var(--accent)]">
                  {i + 1}
                </span>
                <div>
                  <div className="text-sm font-semibold text-foreground">{b.title}</div>
                  <div className="text-xs text-muted-foreground">{b.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function QuickFactsBar() {
  return (
    <div className="border-y border-navy-border bg-navy">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-8 gap-y-4 px-4 py-6 sm:px-6">
        {QUICK_FACTS.map((q) => (
          <div key={q.label} className="flex items-center gap-2">
            <span className="text-[color:var(--accent)]">{q.icon}</span>
            <div className="text-left">
              <div className="text-xs font-bold text-navy-foreground">{q.value}</div>
              <div className="text-[10px] text-navy-muted">{q.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PainPoint() {
  return (
    <section className="bg-navy">
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <Reveal>
          <h2 className="text-3xl font-bold tracking-tight text-navy-foreground sm:text-4xl">
            Still Screening Resumes By Hand?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-navy-muted">
            Your team is overwhelmed, great candidates are lost after hours, and applicants want
            instant signal. Manual screening isn't scalable — it's time for structured matching.
          </p>
        </Reveal>
        <Reveal delay={100}>
          <div className="mt-10 flex flex-wrap justify-center gap-10">
            <div>
              <div className="text-3xl font-bold text-[color:var(--accent)]">12,400+</div>
              <div className="text-xs text-navy-muted">Developers ready now</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-[color:var(--accent)]">48h</div>
              <div className="text-xs text-navy-muted">Avg. time to first match</div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function DifferentiatorCards() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
      <Reveal className="text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">What Makes DevMatch Different?</h2>
      </Reveal>

      <div className="mt-14 space-y-14">
        {DIFFERENTIATORS.map((d, i) => {
          const flipped = i % 2 === 1;
          return (
            <Reveal key={d.title} delay={i * 80}>
              <div className={`flex flex-col items-center gap-6 sm:flex-row sm:gap-10 ${flipped ? "sm:flex-row-reverse" : ""}`}>
                <div className="relative flex h-28 w-28 flex-shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-[#FF2B2B]/15 to-transparent">
                  <span className="pointer-events-none absolute select-none text-6xl font-black text-white/[0.04]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-[color:var(--primary)]/20 text-[color:var(--accent)] shadow-[0_0_30px_rgba(255,43,43,0.3)]">
                    {d.icon}
                  </span>
                </div>
                <div className={`flex-1 ${flipped ? "sm:text-right" : ""}`}>
                  <h3 className="text-xl font-bold text-foreground">{d.title}</h3>
                  <p className="mt-2 max-w-md text-sm text-muted-foreground sm:max-w-none">{d.desc}</p>
                </div>
              </div>
              {i !== DIFFERENTIATORS.length - 1 && <div className="mx-auto mt-14 h-px w-full max-w-md bg-navy-border" />}
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

function ProductCards() {
  const [side, setSide] = useState<"developer" | "company">("developer");
  const features = side === "developer" ? DEV_FEATURES : COMPANY_FEATURES;

  return (
    <section className="border-t border-border bg-card/40 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <Reveal>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Built for Both Sides</h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">Same platform, one switch away from a very different toolkit.</p>
        </Reveal>

        <Reveal delay={80}>
          <div className="glass-panel mx-auto mt-8 inline-flex items-center rounded-full p-1">
            <button
              onClick={() => setSide("developer")}
              className={`flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold transition-colors ${side === "developer" ? "glow-crimson bg-[color:var(--primary)] text-[color:var(--primary-foreground)]" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Laptop className="h-4 w-4" /> Developers
            </button>
            <button
              onClick={() => setSide("company")}
              className={`flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold transition-colors ${side === "company" ? "glow-crimson bg-[color:var(--primary)] text-[color:var(--primary-foreground)]" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Building2 className="h-4 w-4" /> Companies
            </button>
          </div>
        </Reveal>

        <Reveal delay={140}>
          <p className="mx-auto mt-8 max-w-sm text-sm text-muted-foreground">
            {side === "developer" ? "Free forever. Get matched on skill, not keywords." : "Ranked candidates, live pipelines, agents that follow through."}
          </p>
          <div className="mx-auto mt-6 flex max-w-lg flex-wrap justify-center gap-2.5">
            {features.map((f) => (
              <span key={f} className="glass-panel rounded-full px-4 py-2 text-xs font-medium text-foreground transition-shadow hover:shadow-[0_0_20px_rgba(255,43,43,0.25)]">
                {f}
              </span>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function VideoDemo() {
  return (
    <section id="work" className="mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 sm:py-20">
      <Reveal>
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">See DevMatch In Action</h2>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">A 90-second walkthrough of skill-diffs, live ranking, and the agent mesh.</p>
      </Reveal>
      <Reveal delay={100}>
        <div className="glass-panel relative mt-8 aspect-video overflow-hidden rounded-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-[#5C0A0A]/40 to-black/60" />
          <button className="glow-crimson absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[color:var(--primary)] text-[color:var(--primary-foreground)]">
            <Play className="h-6 w-6 fill-current" />
          </button>
        </div>
      </Reveal>
    </section>
  );
}

function TestimonialsSection() {
  const [active, setActive] = useState(0);
  const t = TESTIMONIALS[active];
  const go = (dir: 1 | -1) => setActive((v) => (v + dir + TESTIMONIALS.length) % TESTIMONIALS.length);

  return (
    <section className="bg-navy">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <Reveal>
          <h2 className="text-3xl font-bold tracking-tight text-navy-foreground sm:text-4xl">What Clients Are Saying</h2>
        </Reveal>

        <Reveal delay={80} className="relative mt-12">
          <Quote className="mx-auto h-10 w-10 text-[color:var(--accent)] opacity-70" />
          <p key={active} className="animate-pop-in mx-auto mt-6 max-w-xl text-xl font-medium leading-relaxed text-navy-foreground sm:text-2xl">
            "{t.quote}"
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--accent)]/15 text-sm font-bold text-[color:var(--accent)]">
              {t.name.split(" ").map((p) => p[0]).join("")}
            </span>
            <div className="text-left">
              <div className="text-sm font-semibold text-navy-foreground">{t.name}</div>
              <div className="text-xs text-navy-muted">{t.role}</div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-center gap-4">
            <button onClick={() => go(-1)} aria-label="Previous testimonial" className="glass-panel flex h-9 w-9 items-center justify-center rounded-full text-navy-foreground transition-shadow hover:shadow-[0_0_20px_rgba(255,43,43,0.3)]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex gap-2">
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  aria-label={`Show testimonial ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${active === i ? "w-6 bg-[color:var(--accent)]" : "w-1.5 bg-navy-border"}`}
                />
              ))}
            </div>
            <button onClick={() => go(1)} aria-label="Next testimonial" className="glass-panel flex h-9 w-9 items-center justify-center rounded-full text-navy-foreground transition-shadow hover:shadow-[0_0_20px_rgba(255,43,43,0.3)]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function GetInTouch() {
  return (
    <section className="bg-navy">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <Reveal>
          <h2 className="text-4xl font-black uppercase tracking-tight sm:text-5xl">
            <span className="bg-gradient-to-r from-[#FF3B3B] to-[color:var(--accent)] bg-clip-text text-transparent">
              Get In Touch
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-md text-navy-muted">Have a question about pricing, roles, or the agent mesh? Send it over.</p>
        </Reveal>
        <Reveal delay={100}>
          <div className="glass-panel mt-8 grid gap-3 rounded-2xl p-6 text-left sm:grid-cols-2">
            <input placeholder="Your name" className="rounded-lg border border-navy-border bg-black/30 px-4 py-3 text-sm text-navy-foreground placeholder:text-navy-muted focus:outline-none" />
            <input placeholder="Email address" className="rounded-lg border border-navy-border bg-black/30 px-4 py-3 text-sm text-navy-foreground placeholder:text-navy-muted focus:outline-none" />
            <textarea placeholder="Message" rows={3} className="rounded-lg border border-navy-border bg-black/30 px-4 py-3 text-sm text-navy-foreground placeholder:text-navy-muted focus:outline-none sm:col-span-2" />
            <button className="glow-crimson inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-5 py-3 text-sm font-semibold text-[color:var(--primary-foreground)] sm:col-span-2">
              <Mail className="h-4 w-4" /> Send Message
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ClosingCTA() {
  return (
    <section id="pricing" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <Reveal>
        <div className="glass-panel relative overflow-hidden rounded-2xl px-6 py-14 text-center">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[color:var(--accent)]/10 blur-[90px] animate-glow-pulse" />
          <h2 className="relative text-2xl font-bold text-foreground sm:text-3xl">Ready to Transform Your Hiring?</h2>
          <p className="relative mx-auto mt-3 max-w-md text-muted-foreground">
            Join hundreds of companies matching with developers who actually fit. Start free.
          </p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/auth" search={{ mode: "signup", role: "company" as const }} className="glow-crimson inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#FF3B3B] to-[color:var(--primary)] px-6 py-3 text-sm font-semibold text-[color:var(--primary-foreground)] transition-all hover:-translate-y-0.5">
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/auth" search={{ mode: "signin", role: "company" as const }} className="inline-flex items-center gap-2 rounded-lg border border-navy-border px-6 py-3 text-sm font-semibold text-foreground transition-all hover:bg-white/[0.06]">
              Contact Sales
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer id="agents" className="border-t border-navy-border bg-navy">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold text-navy-foreground">
              <span className="flex h-8 w-8 items-center justify-center text-[color:var(--primary)]">
                <Logo className="h-8 w-8" />
              </span>
              DevMatch
            </div>
            <p className="mt-3 max-w-xs text-sm text-navy-muted">The purpose of DevMatch is to provide structured, explainable hiring information.</p>
            <div className="mt-4 flex gap-3 text-navy-muted">
              <Github className="h-4 w-4" />
              <Linkedin className="h-4 w-4" />
              <Twitter className="h-4 w-4" />
            </div>
          </div>
          {FOOTER_COLS.map((col) => (
            <div key={col.title}>
              <div className="text-sm font-semibold text-navy-foreground">{col.title}</div>
              <ul className="mt-3 space-y-2 text-sm text-navy-muted">
                {col.links.map((l) => (
                  <li key={l}><a href="#" className="hover:text-navy-foreground">{l}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-navy-border pt-6 text-xs text-navy-muted sm:flex-row">
          <span>© {new Date().getFullYear()} DevMatch</span>
          <span>build 0.1.0-alpha</span>
        </div>
      </div>
    </footer>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <Hero />
      <StatBand />
      <TrustBar />
      <IconStrip />
      <NumberedFeatures />
      <PillarCards />
      <DashboardBenefits />
      <QuickFactsBar />
      <PainPoint />
      <DifferentiatorCards />
      <ProductCards />
      <VideoDemo />
      <TestimonialsSection />
      <GetInTouch />
      <ClosingCTA />
      <Footer />
    </div>
  );
}
