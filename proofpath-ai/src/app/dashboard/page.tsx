'use client';

import Link from 'next/link';
import { AppShell } from '@/components/ui/AppShell';
import { LimitationsBanner } from '@/components/ui/LimitationsBanner';
import { PageHeader } from '@/components/ui/PageHeader';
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
  SlidersHorizontal,
} from 'lucide-react';

export default function DashboardPage() {
  const { data, persistenceMode, loading, error, refresh } = usePassport();

  if (loading || !data) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm font-mono text-slate-400">
          {error ? error : 'Loading authoritative skill state...'}
        </div>
      </AppShell>
    );
  }

  const { profile, selectedRoleMatch, careerMatches, graph, roadmap, evidenceRecords, skillStates } = data;
  const unverifiedSkills = skillStates.filter((s) => s.isClaimedUnverified);

  const artifactCount = skillStates.filter((s) => s.highestTier === 'T3_ARTIFACT').length;
  const diagnosticCount = skillStates.filter((s) => s.highestTier === 'T2_DIAGNOSTIC').length;
  const claimedCount = skillStates.filter((s) => s.highestTier === 'T1_SELF_REPORTED').length;
  const missingCount = skillStates.filter((s) => s.highestTier === 'T0_MISSING').length;

  const altRole = careerMatches.find((m) => m.roleId !== selectedRoleMatch.roleId) ?? careerMatches[0];
  const allTasks = roadmap?.weeks.flatMap((w) => w.tasks) ?? [];
  const completedTasksCount = allTasks.filter((t) => t.status === 'completed').length;

  return (
    <AppShell
      profileName={profile.displayName}
      targetRoleTitle={selectedRoleMatch.title}
      weeklyHours={profile.weeklyHours}
      persistenceMode={persistenceMode}
    >
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${profile.displayName}`}
          description="See what your evidence supports, what remains unverified, and your next learnable moves."
          targetRoleTitle={selectedRoleMatch.title}
          weeklyHours={profile.weeklyHours}
          onRefresh={refresh}
          refreshLabel="Refresh"
          actions={
            <Link
              href="/proof-lab"
              className="rounded-lg bg-lime-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-lime-300"
            >
              Verify a Gap in Proof Lab
            </Link>
          }
        />

        {/* Role Coverage + Evidence Summary */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Technical Evidence Alignment · {selectedRoleMatch.title}
              </span>
              <span className="font-mono text-xs text-slate-400">
                {selectedRoleMatch.satisfiedCount}/{selectedRoleMatch.totalRequirements} requirements met
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3.5">
                <div className="text-[11px] font-mono text-slate-400">CURRENT COVERAGE</div>
                <div className="text-3xl font-bold font-mono tabular-nums text-lime-400 mt-1">
                  {selectedRoleMatch.currentReadiness}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3.5">
                <div className="text-[11px] font-mono text-slate-400">VERIFIED-ONLY</div>
                <div className="text-3xl font-bold font-mono tabular-nums text-sky-400 mt-1">
                  {selectedRoleMatch.verifiedOnlyReadiness}%
                </div>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5">
                <div className="text-[11px] font-mono text-amber-300">UNVERIFIED CLAIM GAP</div>
                <div className="text-3xl font-bold font-mono tabular-nums text-amber-400 mt-1">
                  +{selectedRoleMatch.claimInflationGap}%
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Self-reported delta</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
                <div
                  className="bg-lime-400 h-full transition-all duration-300"
                  style={{ width: `${selectedRoleMatch.verifiedOnlyReadiness}%` }}
                />
                <div
                  className="bg-amber-400 h-full transition-all duration-300"
                  style={{ width: `${selectedRoleMatch.claimInflationGap}%` }}
                />
              </div>
              <div className="flex flex-wrap justify-between text-[11px] text-slate-400">
                <span>Green: verified (T2/T3) · Amber: claimed-only (T1)</span>
                <span>Effort range: {selectedRoleMatch.effortRange.min}–{selectedRoleMatch.effortRange.max}h</span>
              </div>
            </div>
          </div>

          {/* Evidence Tier Breakdown */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Passport Evidence Breakdown
              </span>
              <Link href="/passport" className="text-xs font-mono text-lime-400 hover:underline">
                Open Passport →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-lime-400/30 bg-lime-400/5 p-3">
                <div className="text-[11px] font-mono text-lime-300">T3 Artifact-Backed</div>
                <div className="text-2xl font-bold font-mono text-white mt-0.5">{artifactCount}</div>
              </div>
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3">
                <div className="text-[11px] font-mono text-sky-300">T2 Diagnostic</div>
                <div className="text-2xl font-bold font-mono text-white mt-0.5">{diagnosticCount}</div>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                <div className="text-[11px] font-mono text-amber-300">T1 Claimed-Only</div>
                <div className="text-2xl font-bold font-mono text-white mt-0.5">{claimedCount}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
                <div className="text-[11px] font-mono text-slate-400">T0 Missing Signal</div>
                <div className="text-2xl font-bold font-mono text-slate-300 mt-0.5">{missingCount}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Unverified Claims Notice */}
        {unverifiedSkills.length > 0 && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-200">
                <span className="font-semibold text-amber-300">Claimed-Only Signals: </span>
                {unverifiedSkills.map((s) => SKILL_MAP.get(s.skillId)?.label ?? s.skillId).join(', ')}{' '}
                — capped at 25% until diagnostic or non-fork repo proof. A missing signal does not mean you lack the skill.
              </div>
            </div>
            <Link
              href="/proof-lab"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-400/20"
            >
              <span>Prove in Lab</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Your Next 3 Moves + Roadmap Progress + Career Twin Preview */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-lime-400" />
                <h2 className="font-semibold text-white text-sm">
                  Your Next 3 Moves (Outer Fringe)
                </h2>
              </div>
              <Link href="/graph" className="text-xs text-lime-400 hover:underline font-mono">
                Skill Graph →
              </Link>
            </div>
            <div className="space-y-2.5">
              {graph.outerFringeTop.slice(0, 3).map((node, idx) => (
                <div
                  key={node.skillId}
                  className="rounded-lg border border-slate-800 bg-[#080c14] p-3.5 space-y-2 hover:border-lime-400/40 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-sky-500/15 border border-sky-400/30 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                        0{idx + 1}
                      </span>
                      <span className="font-semibold text-sm text-white">{node.label}</span>
                    </div>
                    <TierBadge tier={node.highestTier} confidence={node.confidence} />
                  </div>
                  <p className="text-xs text-slate-400">
                    Prerequisites met · Target {node.targetConfidence}% · Unlocks{' '}
                    {node.downstreamUnlockCount} downstream skill(s) ({node.effortHours.typical}h typical).
                  </p>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <Link
                      href="/proof-lab"
                      className="rounded bg-lime-400/15 border border-lime-400/40 px-2.5 py-1 text-[11px] font-mono text-lime-300 hover:bg-lime-400/25"
                    >
                      Prove Skill
                    </Link>
                    <Link
                      href="/graph"
                      className="rounded border border-slate-700 px-2.5 py-1 text-[11px] font-mono text-sky-400 hover:border-sky-400"
                    >
                      Inspect Graph
                    </Link>
                    <Link
                      href="/roadmap"
                      className="rounded border border-slate-800 px-2.5 py-1 text-[11px] font-mono text-slate-300 hover:text-white"
                    >
                      Roadmap
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            {/* Roadmap Progress */}
            <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapIcon className="h-4 w-4 text-lime-400" />
                  <h2 className="font-semibold text-white text-sm">Roadmap Progress</h2>
                </div>
                <Link href="/roadmap" className="text-xs text-lime-400 hover:underline font-mono">
                  Full Roadmap →
                </Link>
              </div>
              {roadmap && roadmap.weeks[0] ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-[#080c14] p-2.5">
                      <div className="text-slate-400">Week 1 Budget</div>
                      <div className="font-mono font-bold text-lime-400 mt-0.5">
                        {roadmap.weeks[0].allocatedHours}h / {roadmap.weeks[0].availableBudgetHours}h
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#080c14] p-2.5">
                      <div className="text-slate-400">Sprint Span</div>
                      <div className="font-mono font-bold text-white mt-0.5">
                        {roadmap.totalWeeks} weeks
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#080c14] p-2.5">
                      <div className="text-slate-400">Completed Tasks</div>
                      <div className="font-mono font-bold text-sky-400 mt-0.5">
                        {completedTasksCount} / {allTasks.length}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3 text-xs">
                    <div className="font-medium text-white">
                      Next Task: {roadmap.weeks[0].tasks[0]?.title}
                    </div>
                    <div className="text-slate-400 mt-1">
                      {roadmap.weeks[0].tasks[0]?.proofCheckpoint}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400">No active roadmap yet.</div>
              )}
            </div>

            {/* Career Twin Preview */}
            <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-sky-400" />
                  <h2 className="font-semibold text-white text-sm">Career Twin Preview</h2>
                </div>
                <Link href="/twin" className="text-xs text-sky-400 hover:underline font-mono">
                  Open Simulator →
                </Link>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                <div className="rounded-lg border border-lime-400/30 bg-lime-400/5 p-3">
                  <div className="text-slate-400">Current Target</div>
                  <div className="font-semibold text-white mt-0.5">{selectedRoleMatch.title}</div>
                  <div className="font-mono text-lime-400 mt-1">
                    {selectedRoleMatch.currentReadiness}% · {selectedRoleMatch.effortRange.min}–
                    {selectedRoleMatch.effortRange.max}h
                  </div>
                </div>
                {altRole && (
                  <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
                    <div className="text-slate-400">Alternative Role</div>
                    <div className="font-semibold text-white mt-0.5">{altRole.title}</div>
                    <div className="font-mono text-sky-400 mt-1">
                      {altRole.currentReadiness}% · {altRole.effortRange.min}–
                      {altRole.effortRange.max}h
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <LimitationsBanner compact />

        {/* Recent Evidence Activity */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-lime-400" />
              <h2 className="font-semibold text-white text-sm">Recent Evidence Activity</h2>
            </div>
            <Link href="/passport" className="text-xs text-lime-400 hover:underline font-mono">
              View All ({evidenceRecords.length}) →
            </Link>
          </div>
          <div className="grid gap-2.5 md:grid-cols-2">
            {evidenceRecords.slice(0, 4).map((ev) => (
              <div
                key={ev.id}
                className="rounded-lg border border-slate-800 bg-[#080c14] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">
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
        </section>
      </div>
    </AppShell>
  );
}
