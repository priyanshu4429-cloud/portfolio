'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Compass,
  GitBranch,
  Map as MapIcon,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { LimitationsBanner } from '@/components/ui/LimitationsBanner';

const LOOP_STEPS = [
  'Student Claims',
  'Evidence Collection',
  'Skill Verification',
  'Career Matching',
  'Skill Dependencies',
  'Adaptive Roadmap',
  'Practical Proof',
  'Progress Reassessment',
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
    <div className="min-h-screen bg-[#080c14] text-[#e6edf7]">
      <header className="border-b border-slate-800/80 bg-[#0b101b]/90 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-lime-400" />
            <span className="font-mono text-sm font-bold tracking-wider text-white">
              PROOFPATH<span className="text-lime-400">.AI</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/onboarding"
              className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 transition-colors"
            >
              Onboarding
            </Link>
            <button
              type="button"
              onClick={launchDemo}
              disabled={launching}
              className="rounded-lg bg-lime-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-lime-300 transition-colors disabled:opacity-60"
            >
              {launching ? 'Loading Demo...' : 'Launch Demo Persona'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
        {/* Hero */}
        <section className="grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/30 bg-lime-400/10 px-3 py-1 text-xs font-mono text-lime-300">
              <span>Evidence-Based AI Career Development Platform</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
              Know what you can <span className="text-lime-400">prove</span>, not just what you list.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              PROOFPATH AI reconciles self-reported resume claims against non-fork public GitHub
              repositories and rubric-graded diagnostics, maps your verified state onto a curated
              prerequisite DAG, and schedules an hour-constrained roadmap with concrete proof checkpoints.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={launchDemo}
                disabled={launching}
                className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-lime-300 transition-colors disabled:opacity-60"
              >
                <span>{launching ? 'Initializing Demo...' : 'Explore Live Demo (Aarav Mehta)'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0e1523] px-5 py-2.5 text-sm font-medium text-slate-100 hover:border-lime-400/50 transition-colors"
              >
                <Compass className="h-4 w-4 text-sky-400" />
                <span>Create Your Profile</span>
              </Link>
            </div>
          </div>

          {/* Tier Caps Card */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-mono text-xs uppercase tracking-wider text-slate-400">
                Deterministic Confidence Caps
              </h2>
              <span className="font-mono text-[11px] text-lime-400">Engine v2.0.0</span>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#080c14] px-3.5 py-2.5">
                <div>
                  <div className="font-semibold text-slate-300">T0 Missing</div>
                  <div className="text-xs text-slate-500">No resume, diagnostic, or public repo signal</div>
                </div>
                <span className="font-mono text-xs text-slate-400">0%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5">
                <div>
                  <div className="font-semibold text-amber-300">T1 Self-Reported</div>
                  <div className="text-xs text-slate-400">Resume or checklist claim only (flagged unverified)</div>
                </div>
                <span className="font-mono text-xs text-amber-300">Max 25%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-sky-500/30 bg-sky-500/5 px-3.5 py-2.5">
                <div>
                  <div className="font-semibold text-sky-300">T2 Diagnostic-Checked</div>
                  <div className="text-xs text-slate-400">Short scenario rubric passed (never creates T3)</div>
                </div>
                <span className="font-mono text-xs text-sky-300">Max 55%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-lime-400/40 bg-lime-400/5 px-3.5 py-2.5">
                <div>
                  <div className="font-semibold text-lime-300">T3 Artifact-Backed</div>
                  <div className="text-xs text-slate-400">Non-fork public GitHub repo + README/tests/deploy</div>
                </div>
                <span className="font-mono text-xs text-lime-300">Max 80%</span>
              </div>
            </div>
          </div>
        </section>

        {/* Central Product Loop */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
          <h2 className="font-mono text-xs uppercase tracking-wider text-slate-400">
            Connected Evidence Loop
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {LOOP_STEPS.map((step, idx) => (
              <div
                key={step}
                className="rounded-lg border border-slate-800 bg-[#080c14] p-3 flex flex-col justify-between gap-2"
              >
                <span className="font-mono text-[10px] text-lime-400">
                  0{idx + 1}
                </span>
                <span className="text-xs font-medium text-slate-200 leading-snug">
                  {step}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Core Modules */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/passport"
            className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 hover:border-lime-400/40 transition-colors space-y-2"
          >
            <ShieldCheck className="h-5 w-5 text-lime-400" />
            <h3 className="font-semibold text-white">Claim-vs-Evidence Passport</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Forks excluded deterministically. Every skill cites exact GitHub URLs or flags unverified claims without assuming lack of ability.
            </p>
          </Link>
          <Link
            href="/graph"
            className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 hover:border-lime-400/40 transition-colors space-y-2"
          >
            <GitBranch className="h-5 w-5 text-sky-400" />
            <h3 className="font-semibold text-white">Explainable Prerequisite DAG</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Curated acyclic graph separates Satisfied, Ready Next (Outer Fringe), and Blocked skills with an accessible table view.
            </p>
          </Link>
          <Link
            href="/roadmap"
            className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 hover:border-lime-400/40 transition-colors space-y-2"
          >
            <MapIcon className="h-5 w-5 text-lime-400" />
            <h3 className="font-semibold text-white">Hour-Constrained Roadmap</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Schedules prerequisites within 80% effective weekly budget, with min/typical/max effort ranges and concrete proof checkpoints.
            </p>
          </Link>
          <Link
            href="/twin"
            className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 hover:border-lime-400/40 transition-colors space-y-2"
          >
            <SlidersHorizontal className="h-5 w-5 text-amber-400" />
            <h3 className="font-semibold text-white">Career Twin & Proof Lab</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Simulate role switches and weekly hours without mutating evidence, then pass diagnostics or submit repo audits in Proof Lab.
            </p>
          </Link>
        </section>

        {/* Non-negotiable truths */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-2">
            <div className="flex items-center gap-2 text-lime-400 text-xs font-mono uppercase">
              <CheckCircle2 className="h-4 w-4" />
              <span>Deterministic & Auditable</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              All scores, readiness percentages, DAG edges, and weekly hour allocations are computed by pure server-side TypeScript engines. The LLM never invents skill IDs, edges, or scores.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-mono uppercase">
              <ShieldAlert className="h-4 w-4" />
              <span>No Hiring or Salary Promises</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              PROOFPATH AI measures technical evidence alignment and study effort ranges. It never predicts job offers, salaries, interviews, or guaranteed completion dates.
            </p>
          </div>
        </section>

        <LimitationsBanner />
      </main>
    </div>
  );
}
