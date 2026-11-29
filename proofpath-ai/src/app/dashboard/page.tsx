'use client';

import Link from 'next/link';
import { AppShell } from '@/components/ui/AppShell';
import { LimitationsBanner } from '@/components/ui/LimitationsBanner';
import { TierBadge } from '@/components/ui/TierBadge';
import { SKILL_MAP } from '@/data/skills';
import { usePassport } from '@/lib/hooks/usePassport';
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  GitBranch,
  Map as MapIcon,
  ShieldCheck,
} from 'lucide-react';

export default function DashboardPage() {
  const { data, persistenceMode, loading, error } = usePassport();

  if (loading || !data) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm font-mono text-slate-400">
          {error ? error : 'Loading authoritative skill state...'}
        </div>
      </AppShell>
    );
  }

  const { profile, selectedRoleMatch, careerMatches, graph, roadmap, evidenceRecords } = data;
  const unverifiedSkills = data.skillStates.filter((s) => s.isClaimedUnverified);

  return (
    <AppShell
      profileName={profile.displayName}
      targetRoleTitle={selectedRoleMatch.title}
      persistenceMode={persistenceMode}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Career Evidence Dashboard</h1>
            <p className="text-sm text-slate-400">
              Target Role: <span className="text-lime-400 font-medium">{selectedRoleMatch.title}</span> ·{' '}
              <span className="font-mono">{profile.weeklyHours} hrs/wk</span> (
              <span className="font-mono">{(profile.weeklyHours * 0.8).toFixed(1)}h</span> effective)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/passport"
              className="rounded-lg border border-slate-700 bg-[#0e1523] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-lime-400/50"
            >
              Inspect Passport
            </Link>
            <Link
              href="/proof-lab"
              className="rounded-lg bg-lime-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-lime-300"
            >
              Verify a Gap in Proof Lab
            </Link>
          </div>
        </div>

        <LimitationsBanner compact />

        {/* Top KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4 space-y-1">
            <div className="text-xs font-mono uppercase text-slate-400">
              Current Role Coverage
            </div>
            <div className="text-3xl font-bold font-mono tabular-nums text-lime-400">
              {selectedRoleMatch.currentReadiness}%
            </div>
            <div className="text-xs text-slate-400">
              Technical evidence alignment ({selectedRoleMatch.satisfiedCount}/
              {selectedRoleMatch.totalRequirements} skills met)
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4 space-y-1">
            <div className="text-xs font-mono uppercase text-slate-400">
              Verified-Only Coverage
            </div>
            <div className="text-3xl font-bold font-mono tabular-nums text-sky-400">
              {selectedRoleMatch.verifiedOnlyReadiness}%
            </div>
            <div className="text-xs text-slate-400">
              T2 Diagnostic & T3 Artifact signals only (T1 = 0%)
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-[#0e1523] p-4 space-y-1">
            <div className="text-xs font-mono uppercase text-amber-300">
              Claim Inflation Gap
            </div>
            <div className="text-3xl font-bold font-mono tabular-nums text-amber-400">
              +{selectedRoleMatch.claimInflationGap}%
            </div>
            <div className="text-xs text-slate-400">
              {unverifiedSkills.length} unverified self-reported skill(s)
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4 space-y-1">
            <div className="text-xs font-mono uppercase text-slate-400">
              Typical Gap Effort
            </div>
            <div className="text-3xl font-bold font-mono tabular-nums text-white">
              {selectedRoleMatch.effortRange.min}–{selectedRoleMatch.effortRange.max}h
            </div>
            <div className="text-xs text-slate-400">
              Typical: {selectedRoleMatch.effortRange.typical}h ·{' '}
              {roadmap ? `${roadmap.totalWeeks} scheduled wks` : 'No roadmap'}
            </div>
          </div>
        </div>

        {/* Unverified Claims Callout */}
        {unverifiedSkills.length > 0 && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-200">
                <span className="font-semibold text-amber-300">
                  Unverified Claims Flagged:{' '}
                </span>
                {unverifiedSkills
                  .map((s) => SKILL_MAP.get(s.skillId)?.label ?? s.skillId)
                  .join(', ')}{' '}
                — capped at 25% until diagnostic or non-fork repo proof. (A missing public signal does not mean you lack the skill.)
              </div>
            </div>
            <Link
              href="/proof-lab"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-400/20"
            >
              <span>Run Diagnostic</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Two-column: Outer Fringe + Role Comparison */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Outer Fringe */}
          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-lime-400" />
                <h2 className="font-semibold text-white text-sm">
                  Ready Next (Outer Fringe)
                </h2>
              </div>
              <Link
                href="/graph"
                className="text-xs text-lime-400 hover:underline font-mono"
              >
                Open DAG →
              </Link>
            </div>
            <div className="space-y-2.5">
              {graph.outerFringeTop.map((node) => (
                <div
                  key={node.skillId}
                  className="rounded-lg border border-slate-800 bg-[#080c14] p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-white">
                        {node.label}
                      </span>
                      <TierBadge tier={node.highestTier} confidence={node.confidence} />
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      Target: {node.targetConfidence}% · Unlocks {node.downstreamUnlockCount}{' '}
                      downstream skill(s) · {node.effortHours.typical}h typical
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Role Matches */}
          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-sky-400" />
                <h2 className="font-semibold text-white text-sm">
                  Role Coverage Comparison
                </h2>
              </div>
              <Link
                href="/twin"
                className="text-xs text-sky-400 hover:underline font-mono"
              >
                Simulate in Twin →
              </Link>
            </div>
            <div className="space-y-3">
              {careerMatches.map((m) => (
                <div
                  key={m.roleId}
                  className="rounded-lg border border-slate-800 bg-[#080c14] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">
                      {m.title}
                    </span>
                    <span className="font-mono text-xs text-lime-400">
                      {m.currentReadiness}% coverage ({m.verifiedOnlyReadiness}% verified)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden flex">
                    <div
                      className="bg-lime-400 h-full"
                      style={{ width: `${m.verifiedOnlyReadiness}%` }}
                    />
                    <div
                      className="bg-amber-400/80 h-full"
                      style={{ width: `${m.claimInflationGap}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 flex justify-between">
                    <span>{m.criticalGaps.length} critical gap(s)</span>
                    <span>
                      Effort: {m.effortRange.min}–{m.effortRange.max}h
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Evidence Ledger + Roadmap Preview */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-white text-sm">
                Recent Evidence Ledger
              </h2>
              <Link href="/passport" className="text-xs text-lime-400 hover:underline font-mono">
                View All ({evidenceRecords.length}) →
              </Link>
            </div>
            <div className="space-y-2">
              {evidenceRecords.slice(0, 5).map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-lg border border-slate-800 bg-[#080c14] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">
                      {SKILL_MAP.get(ev.skillId)?.label ?? ev.skillId}
                    </span>
                    <TierBadge tier={ev.tier} confidence={ev.scoreContribution} />
                  </div>
                  <p className="text-slate-400">{ev.summary}</p>
                  {ev.referenceUrl && (
                    <a
                      href={ev.referenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-lime-400 hover:underline font-mono"
                    >
                      <span>{ev.referenceUrl}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapIcon className="h-4 w-4 text-lime-400" />
                <h2 className="font-semibold text-white text-sm">
                  Week 1 Roadmap Preview
                </h2>
              </div>
              <Link href="/roadmap" className="text-xs text-lime-400 hover:underline font-mono">
                Full Schedule →
              </Link>
            </div>
            {roadmap && roadmap.weeks[0] ? (
              <div className="space-y-2">
                <div className="text-xs font-mono text-slate-400">
                  Allocated {roadmap.weeks[0].allocatedHours}h /{' '}
                  {roadmap.weeks[0].availableBudgetHours}h effective budget
                </div>
                {roadmap.weeks[0].tasks.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-lg border border-slate-800 bg-[#080c14] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white">{t.title}</span>
                      <span className="font-mono text-lime-400">{t.estimatedHours}h</span>
                    </div>
                    <div className="text-slate-400">{t.proofCheckpoint}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400">No roadmap generated yet.</div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
