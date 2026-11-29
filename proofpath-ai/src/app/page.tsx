'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Compass,
  GitBranch,
  GitFork,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { CoverageGauge } from '@/components/ui/CoverageGauge';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { SplitTextReveal } from '@/components/ui/SplitTextReveal';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { TierBadge } from '@/components/ui/TierBadge';

const LOOP_STEPS = [
  { step: '01', title: 'Student Claims', desc: 'Resume & self-reported skills (T1 cap 25%)' },
  { step: '02', title: 'Evidence Collection', desc: 'Non-fork public GitHub repo signals' },
  { step: '03', title: 'Skill Verification', desc: 'Deterministic T0–T3 confidence reconciliation' },
  { step: '04', title: 'Career Matching', desc: 'Weighted coverage & claim inflation gap' },
  { step: '05', title: 'Skill Dependencies', desc: 'Curated acyclic prerequisite DAG' },
  { step: '06', title: 'Adaptive Roadmap', desc: '80% effective weekly budget sprints' },
  { step: '07', title: 'Practical Proof', desc: 'Rubric diagnostics & repo audits' },
  { step: '08', title: 'Reassessment', desc: 'Deterministic state recalculation' },
];

export default function LandingPage() {
  const router = useRouter();
  const [launching, setLaunching] = useState(false);

  async function launchDemo() {
    setLaunching(true);
    try {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'reset_demo' }),
      });
      router.push('/dashboard');
    } finally {
      setLaunching(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#060911] text-[#f1f5f9] relative overflow-x-hidden">
      {/* Subtle 21st.dev radial glow + grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 h-96 w-[46rem] rounded-full bg-lime-400/10 blur-[120px]"
      />

      {/* Floating Glass Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060911]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-lime-400/40 bg-lime-400/10">
              <Activity className="h-4 w-4 text-lime-400" />
            </div>
            <span className="font-mono text-sm font-bold tracking-wider text-white">
              PROOFPATH<span className="text-lime-400">.AI</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400">
            <a href="#bento-preview" className="hover:text-white transition-colors">
              Architecture
            </a>
            <a href="#evidence-loop" className="hover:text-white transition-colors">
              Evidence Loop
            </a>
            <Link href="/onboarding" className="hover:text-white transition-colors">
              Onboarding
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle compact />
            <Link
              href="/onboarding"
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
            >
              Setup Profile
            </Link>
            <button
              type="button"
              onClick={launchDemo}
              disabled={launching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-lime-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-lime-300 transition-colors disabled:opacity-60"
            >
              <span>{launching ? 'Launching...' : 'Launch Demo'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-16 animate-fade-in">
        {/* Centered Editorial Hero */}
        <section className="mx-auto max-w-3xl text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-mono text-slate-300 backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-lime-400" />
            </span>
            <span>Deterministic Career Intelligence · Engine v2.0</span>
          </div>

          <SplitTextReveal
            words={['Build', 'proof,', 'not', 'promises.']}
            highlightIndex={1}
            className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.08]"
          />

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
            See what your evidence supports. PROOFPATH AI reconciles self-reported resume claims
            with non-fork public GitHub artifacts and rubric diagnostics, maps your gaps onto a
            curated prerequisite graph, and schedules realistic weekly sprints.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <MagneticButton
              type="button"
              onClick={launchDemo}
              disabled={launching}
              className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-lime-400/20 hover:bg-lime-300 transition-colors disabled:opacity-60"
            >
              <span>{launching ? 'Initializing Demo...' : 'Launch Demo'}</span>
              <ArrowRight className="h-4 w-4" />
            </MagneticButton>
            <a
              href="#evidence-loop"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-white hover:bg-white/10 transition-colors"
            >
              <span>Explore the Evidence Loop</span>
            </a>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b101b] px-5 py-3 text-sm font-medium text-slate-300 hover:text-white hover:border-slate-600 transition-colors"
            >
              <Compass className="h-4 w-4 text-sky-400" />
              <span>Start Onboarding</span>
            </Link>
          </div>

          {/* Proof Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 text-left">
            {[
              ['48', 'Curated canonical skills'],
              ['3', 'Weighted career paths'],
              ['T0–T3', 'Capped evidence tiers'],
              ['80%', 'Effective weekly budget'],
            ].map(([stat, label]) => (
              <div
                key={label}
                className="bento-card rounded-xl px-4 py-3"
              >
                <div className="font-mono text-lg font-bold text-lime-400">{stat}</div>
                <div className="text-[11px] text-slate-400">{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 21st.dev Bento Grid Showcase */}
        <section id="bento-preview" className="grid gap-4 lg:grid-cols-12 scroll-mt-20">
          {/* Bento 1: Live Reconciliation Terminal */}
          <div className="lg:col-span-7 bento-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                <Terminal className="h-4 w-4 text-lime-400" />
                <span>CLAIM VS EVIDENCE RECONCILIATION</span>
              </div>
              <span className="rounded-full border border-lime-400/30 bg-lime-400/10 px-2.5 py-0.5 font-mono text-[10px] text-lime-300">
                Forks Excluded
              </span>
            </div>

            <div className="space-y-2.5 font-mono text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#060911]/90 p-3.5">
                <div className="space-y-0.5">
                  <div className="font-sans font-semibold text-sm text-white">React</div>
                  <div className="text-[11px] text-lime-400">
                    github.com/aarav-demo/react-analytics-ui · non-fork
                  </div>
                </div>
                <TierBadge tier="T3_ARTIFACT" confidence={80} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5">
                <div className="space-y-0.5">
                  <div className="font-sans font-semibold text-sm text-white">Docker & Containers</div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-300">
                    <GitFork className="h-3 w-3" />
                    <span>docker-microservices-starter excluded (fork=true)</span>
                  </div>
                </div>
                <TierBadge tier="T1_SELF_REPORTED" confidence={20} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/5 p-3.5">
                <div className="space-y-0.5">
                  <div className="font-sans font-semibold text-sm text-white">Docker Diagnostic</div>
                  <div className="text-[11px] text-sky-300">
                    3/3 rubric checks passed · capped at T2 (55%)
                  </div>
                </div>
                <TierBadge tier="T2_DIAGNOSTIC" confidence={55} />
              </div>
            </div>
          </div>

          {/* Bento 2: Coverage Gauge */}
          <div className="lg:col-span-5 bento-card rounded-2xl p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-slate-300">ROLE COVERAGE GAUGE</span>
              <ShieldCheck className="h-4 w-4 text-lime-400" />
            </div>

            <CoverageGauge
              verifiedPct={27}
              claimGapPct={2}
              totalPct={29}
              label="Full-Stack AI Engineer"
            />

            <div className="rounded-xl border border-white/10 bg-[#060911]/80 px-3.5 py-2.5 text-[11px] text-slate-400">
              Separates verified evidence (27%) from self-reported claims (+2%)—zero hiring promises.
            </div>
          </div>

          {/* Bento 3: Outer Fringe Node */}
          <div className="lg:col-span-6 bento-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>OUTER FRINGE · READY NEXT</span>
              </span>
              <span className="rounded border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                DAG VALIDATED
              </span>
            </div>
            <div className="text-lg font-semibold text-white">
              Your next skill should be learnable, not random.
            </div>
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3.5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">TypeScript</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Prerequisite JavaScript satisfied (80%) · Unlocks Next.js & Structured Outputs
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-lime-400 shrink-0" />
            </div>
          </div>

          {/* Bento 4: Adaptive Roadmap */}
          <div className="lg:col-span-6 bento-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-lime-300">
                <Clock className="h-3.5 w-3.5" />
                <span>ADAPTIVE ROADMAP · WEEK 1</span>
              </span>
              <span className="font-mono text-xs text-slate-300">8.0h / 8.0h</span>
            </div>
            <div className="text-lg font-semibold text-white">
              10 stated hours × 0.80 = 8 effective hours/week
            </div>
            <div className="space-y-2">
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-lime-400 w-full rounded-full" />
              </div>
              <div className="text-xs text-slate-400">
                Every sprint week respects your effective time budget and includes a concrete proof checkpoint.
              </div>
            </div>
          </div>
        </section>

        {/* Honest Limitation Note */}
        <section className="bento-card rounded-2xl px-5 py-4 flex items-start gap-3 text-xs sm:text-sm text-slate-300">
          <ShieldAlert className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-white">Honest Evidence Scope:</strong> Public GitHub analysis
            cannot see private, offline, coursework, or NDA work. A missing signal does not mean
            you lack the skill—and readiness measures technical evidence alignment, never guaranteed
            employment or salary.
          </div>
        </section>

        {/* 8-Step Connected Evidence Loop */}
        <section
          id="evidence-loop"
          className="bento-card rounded-2xl p-6 space-y-5 scroll-mt-20"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-lime-400" />
              <h2 className="font-mono text-xs uppercase tracking-wider text-slate-200">
                The Connected Evidence Loop
              </h2>
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              Pure TypeScript Engines
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LOOP_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-white/10 bg-[#060911]/80 p-4 space-y-1.5 hover:border-lime-400/30 transition-colors"
              >
                <div className="font-mono text-[11px] text-lime-400">{item.step}</div>
                <div className="text-sm font-semibold text-white">{item.title}</div>
                <div className="text-xs text-slate-400">{item.desc}</div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
