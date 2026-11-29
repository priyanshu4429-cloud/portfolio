'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  Compass,
  ExternalLink,
  GitBranch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { TierBadge } from '@/components/ui/TierBadge';

const LOOP_STEPS = [
  { step: '01', title: 'Student Claims', desc: 'Self-reported resume & profile input' },
  { step: '02', title: 'Evidence Collection', desc: 'Non-fork public GitHub & rubric checks' },
  { step: '03', title: 'Skill Verification', desc: 'T0–T3 capped confidence reconciliation' },
  { step: '04', title: 'Career Matching', desc: 'Weighted role coverage & inflation gap' },
  { step: '05', title: 'Skill Dependencies', desc: 'Curated acyclic prerequisite DAG' },
  { step: '06', title: 'Adaptive Roadmap', desc: '80% effective budget weekly sprints' },
  { step: '07', title: 'Practical Proof', desc: 'Diagnostics & non-fork repo audits' },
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
    <div className="min-h-screen bg-[#080c14] text-[#f1f5f9]">
      <header className="border-b border-slate-800/80 bg-[#0b101b]/95 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-lime-400" />
            <span className="font-mono text-sm font-bold tracking-wider text-white">
              PROOFPATH<span className="text-lime-400">.AI</span>
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/onboarding"
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
            >
              Onboarding
            </Link>
            <button
              type="button"
              onClick={launchDemo}
              disabled={launching}
              className="rounded-lg bg-lime-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-lime-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-60"
            >
              {launching ? 'Launching...' : 'Launch Demo'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10 animate-fade-in">
        {/* Product Entry Hero */}
        <section className="grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/30 bg-lime-400/10 px-3 py-1 text-xs font-mono text-lime-300">
              <span>Evidence-Based Career Intelligence</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
              Build proof, not promises.
            </h1>
            <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
              See what your evidence supports. PROOFPATH AI reconciles self-reported resume claims
              against non-fork public GitHub repositories and rubric-checked diagnostics, maps gaps
              onto a curated prerequisite graph, and schedules realistic weekly sprints. Your next
              skill should be learnable, not random.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={launchDemo}
                disabled={launching}
                className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-lime-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-60"
              >
                <span>{launching ? 'Initializing Demo...' : 'Launch Demo'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#evidence-loop"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0e1523] px-4 py-2.5 text-sm font-medium text-slate-100 hover:border-sky-400/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
              >
                <span>Explore the Evidence Loop</span>
              </a>
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0b101b] px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white hover:border-slate-600 transition-colors"
              >
                <Compass className="h-4 w-4 text-sky-400" />
                <span>Start Onboarding</span>
              </Link>
            </div>

            {/* Compact Proof Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              {[
                ['48 curated skills', 'Static canonical taxonomy'],
                ['3 career paths', 'Weighted requirements'],
                ['4 evidence states', 'T0–T3 capped tiers'],
                ['Deterministic engine', 'Zero LLM score edits'],
              ].map(([title, sub]) => (
                <div
                  key={title}
                  className="rounded-lg border border-slate-800 bg-[#0e1523] px-3 py-2.5"
                >
                  <div className="text-xs font-semibold text-white">{title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{sub}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Visual Product Previews */}
          <div className="lg:col-span-5 space-y-3">
            {/* Evidence Card Preview */}
            <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>PREVIEW · CLAIM VS EVIDENCE</span>
                <ShieldCheck className="h-4 w-4 text-lime-400" />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2">
                <div>
                  <div className="text-xs font-semibold text-white">React</div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-mono text-lime-400">
                    <span>aarav-demo/react-analytics-ui</span>
                    <ExternalLink className="h-3 w-3" />
                  </div>
                </div>
                <TierBadge tier="T3_ARTIFACT" confidence={80} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2">
                <div>
                  <div className="text-xs font-semibold text-white">Docker & Containers</div>
                  <div className="text-[11px] text-amber-300">
                    Fork excluded · No Dockerfile in original repos
                  </div>
                </div>
                <TierBadge tier="T1_SELF_REPORTED" confidence={20} />
              </div>
            </div>

            {/* Graph Node + Roadmap Week Preview */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-sky-500/40 bg-[#0e1523] p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-sky-300">
                  <span>GRAPH · OUTER FRINGE</span>
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <div className="text-sm font-semibold text-white">TypeScript</div>
                <div className="text-[11px] text-slate-400">
                  Prerequisite JavaScript satisfied (80%). Unlocks Next.js & Structured Outputs.
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-lime-400">
                  <span>ROADMAP · WEEK 1</span>
                  <Clock className="h-3.5 w-3.5" />
                </div>
                <div className="text-sm font-semibold text-white">8.0h / 8.0h Budget</div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-lime-400 w-full" />
                </div>
                <div className="text-[11px] text-slate-400">
                  10 stated hrs × 0.80 practice buffer
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Honest Limitation Note */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-slate-300">
          <ShieldAlert className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-white">Honest Evidence Scope:</strong> Public GitHub analysis
            cannot see private, offline, coursework, or NDA work. A missing signal does not mean
            you lack the skill—and readiness measures technical evidence alignment, never guaranteed
            employment or salary.
          </div>
        </section>

        {/* Evidence Loop */}
        <section
          id="evidence-loop"
          className="rounded-xl border border-slate-800 bg-[#0e1523] p-6 space-y-4 scroll-mt-20"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-lime-400" />
              <h2 className="font-mono text-xs uppercase tracking-wider text-slate-300">
                The Connected Evidence Loop
              </h2>
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              Deterministic Engine v2.0.0
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LOOP_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-lg border border-slate-800 bg-[#080c14] p-3.5 space-y-1 hover:border-slate-700 transition-colors"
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
