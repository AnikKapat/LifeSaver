import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, X, Mic, Calendar as CalIcon, Brain, Repeat, Zap } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LifeSaver — You miss deadlines. Not anymore." },
      { name: "description", content: "Brutalist productivity OS for chronically late students, builders, and professionals. AI plans, prioritizes, nags. You ship." },
      { property: "og:title", content: "LifeSaver — You miss deadlines. Not anymore." },
      { property: "og:description", content: "The AI that pushes you to execute. Voice capture, autonomous breakdown, smart scheduling." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />
      <Hero />
      <Stats />
      <Features />
      <ProblemSolution />
      <CTA />
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <header className="brutal-border border-x-0 border-t-0 bg-background">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Logo />
        <nav className="flex items-center gap-6">
          <Link to="/auth" className="mono hidden text-xs font-bold uppercase tracking-widest sm:inline">
            Sign in
          </Link>
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="brutal-border brutal-shadow-sm inline-flex items-center gap-2 bg-lime px-4 py-2 mono text-xs font-bold uppercase tracking-widest text-lime-foreground transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:brutal-shadow"
          >
            Start now <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-7xl gap-12 px-6 py-16 lg:grid-cols-[1.5fr_1fr] lg:py-24">
      <div>
        <div className="brutal-border inline-flex items-center gap-2 bg-lime px-3 py-1.5 mono text-[10px] font-bold uppercase tracking-widest">
          <span className="h-2 w-2 bg-ink" /> Deadline protocol — Active
        </div>
        <h1 className="mt-6 text-5xl font-extrabold leading-[0.95] sm:text-6xl md:text-7xl lg:text-[88px]">
          You miss deadlines.
          <br />
          <span className="bg-ink px-3 pb-2 text-lime">Not anymore.</span>
        </h1>
        <p className="mt-8 max-w-xl text-lg text-muted-foreground">
          LifeSaver is the brutalist productivity OS for chronically late students, builders,
          and professionals. It plans. It prioritizes. It nags. You ship.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="brutal-border brutal-shadow inline-flex items-center gap-2 bg-lime px-6 py-3 mono text-xs font-bold uppercase tracking-widest transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
          >
            Get me on track <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/auth"
            search={{ mode: "signin", demo: "true" }}
            className="brutal-border bg-card px-6 py-3 mono text-xs font-bold uppercase tracking-widest hover:bg-secondary"
          >
            Demo account
          </Link>
        </div>
      </div>
      <HeroOpsBrief />
    </section>
  );
}

function HeroOpsBrief() {
  return (
    <div className="brutal-card brutal-shadow self-start">
      <div className="border-b-2 border-ink p-4">
        <p className="mono text-[10px] uppercase tracking-widest text-muted-foreground">
          // Today · Ops brief
        </p>
      </div>
      <ul className="divide-y-2 divide-ink">
        <BriefRow title="Submit proposal" tag="URGENT" tone="urgent" />
        <BriefRow title="Pay electricity" tag="TODAY" tone="lime" />
        <BriefRow title="Interview prep" tag="48H" tone="muted" />
      </ul>
      <div className="border-t-2 border-ink bg-ink p-4 mono text-xs text-lime">
        AI: Start with the proposal. 47 min block. Now.
      </div>
    </div>
  );
}

function BriefRow({ title, tag, tone }: { title: string; tag: string; tone: "urgent" | "lime" | "muted" }) {
  const styles =
    tone === "urgent" ? "bg-urgent text-white" : tone === "lime" ? "bg-lime text-ink" : "bg-card text-ink";
  return (
    <li className="flex items-center justify-between p-4">
      <span className="font-semibold">{title}</span>
      <span className={`brutal-border px-2 py-0.5 mono text-[10px] font-bold uppercase tracking-widest ${styles}`}>
        {tag}
      </span>
    </li>
  );
}

function Stats() {
  const items = [
    { v: "94%", l: "Fewer missed" },
    { v: "3.2x", l: "More shipped" },
    { v: "0", l: "Guilt trips" },
  ];
  return (
    <section className="mx-auto max-w-7xl px-6 pb-16">
      <div className="grid grid-cols-1 sm:grid-cols-3">
        {items.map((s, i) => (
          <div key={s.l} className={`brutal-border bg-card p-6 ${i > 0 ? "sm:-ml-0.5" : ""}`}>
            <p className="text-4xl font-extrabold">{s.v}</p>
            <p className="mono mt-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              {s.l}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const feats = [
    { icon: Brain, title: "AI prioritization", body: "Re-ranks every hour. You see the ONE thing to do next. Not a 47-item graveyard." },
    { icon: Zap, title: "Autonomous breakdown", body: "8-hour deliverables become 25-min focus blocks. Automatically." },
    { icon: Mic, title: "Voice capture", body: "Tap, speak, ship. Tasks captured in 3 seconds — fully parsed." },
    { icon: CalIcon, title: "Smart scheduling", body: "AI packs your day. In-app calendar or sync with Google Calendar." },
    { icon: Repeat, title: "Habit & streak ops", body: "Daily ops drills. Streak math doesn't lie." },
    { icon: Check, title: "Context-aware nag", body: "Notifications that nudge action, not anxiety." },
  ];
  return (
    <section className="border-t-2 border-ink bg-card">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <p className="slash-label-lime">// modules</p>
        <h2 className="mt-2 text-4xl font-extrabold sm:text-5xl">Seven systems. One operator. You.</h2>
        <div className="mt-10 grid gap-0 sm:grid-cols-2 lg:grid-cols-3">
          {feats.map((f, i) => (
            <div key={f.title} className={`brutal-border bg-background p-6 ${i > 0 ? "lg:-ml-0.5" : ""} -mt-0.5 first:mt-0`}>
              <f.icon className="h-6 w-6" />
              <h3 className="mt-4 text-xl font-extrabold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProblemSolution() {
  return (
    <section className="border-t-2 border-ink">
      <div className="mx-auto grid max-w-7xl gap-0 px-6 py-16 lg:grid-cols-2">
        <div className="brutal-card brutal-shadow p-8">
          <p className="slash-label">// problem</p>
          <h3 className="mt-2 text-3xl font-extrabold">Reminders don't make you act.</h3>
          <ul className="mt-6 space-y-3">
            {["You snooze the alarm. Again.", "Your task list is a graveyard.", "You write 14 items and finish 2.", "Deadlines whoosh by like trains."].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <X className="mt-0.5 h-4 w-4 text-urgent" /> <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="brutal-shadow ml-0 bg-ink p-8 text-paper lg:ml-6">
          <p className="slash-label-lime">// solution</p>
          <h3 className="mt-2 text-3xl font-extrabold">
            An AI that pushes you to <span className="text-lime">execute.</span>
          </h3>
          <ul className="mt-6 space-y-3 mono text-sm">
            {["Tells you the ONE thing to do next.", "Breaks 8-hour tasks into 25-min blocks.", "Re-ranks priorities every hour.", "Captures tasks by voice in 3 seconds."].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <span className="text-lime">→</span> <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="border-t-2 border-ink bg-lime">
      <div className="mx-auto max-w-7xl px-6 py-16 text-center">
        <p className="slash-label">// deploy</p>
        <h2 className="mx-auto mt-2 max-w-3xl text-4xl font-extrabold sm:text-6xl">
          Stop missing. Start shipping.
        </h2>
        <Link
          to="/auth"
          search={{ mode: "signup" }}
          className="brutal-border brutal-shadow mt-8 inline-flex items-center gap-2 bg-ink px-8 py-4 mono text-sm font-bold uppercase tracking-widest text-lime"
        >
          Start now <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t-2 border-ink bg-background">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-6 mono text-[10px] uppercase tracking-widest text-muted-foreground">
        <span>© {new Date().getFullYear()} LIFESAVER · LAST-MINUTE OPS</span>
        <span>Built brutalist. Powered by AI.</span>
      </div>
    </footer>
  );
}
