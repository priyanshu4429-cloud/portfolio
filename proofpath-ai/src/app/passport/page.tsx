'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { LimitationsBanner } from '@/components/ui/LimitationsBanner';
import { LoadingState } from '@/components/ui/LoadingState';
import { PageHeader } from '@/components/ui/PageHeader';
import { TierBadge } from '@/components/ui/TierBadge';
import { Toast } from '@/components/ui/Toast';
import { ROLE_MAP } from '@/data/roles';
import { SKILL_MAP } from '@/data/skills';
import { usePassport } from '@/lib/hooks/usePassport';
import { EvidenceTier } from '@/lib/types/domain';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  ExternalLink,
  FileText,
  GitFork,
  Loader2,
  Search,
} from 'lucide-react';

const TIER_ORDER: Record<EvidenceTier, number> = {
  T3_ARTIFACT: 3,
  T2_DIAGNOSTIC: 2,
  T1_SELF_REPORTED: 1,
  T0_MISSING: 0,
};

function getWhatItProves(tier: EvidenceTier): { proves: string; doesNotProve: string } {
  if (tier === 'T3_ARTIFACT') {
    return {
      proves: 'Public non-fork implementation with verifiable repository structure and recency signals.',
      doesNotProve: 'Production scale, team collaboration, or private/enterprise system ownership.',
    };
  }
  if (tier === 'T2_DIAGNOSTIC') {
    return {
      proves: 'Conceptual & debugging reasoning verified against explicit rubric criteria.',
      doesNotProve: 'End-to-end shipped software or production deployment experience.',
    };
  }
  if (tier === 'T1_SELF_REPORTED') {
    return {
      proves: 'Self-reported familiarity listed in resume or profile input.',
      doesNotProve: 'Verified implementation or diagnostic proof (private/offline work may be invisible).',
    };
  }
  return {
    proves: 'No public or self-reported signal recorded yet.',
    doesNotProve: 'Does not mean you lack the skill; private, offline, or coursework projects are invisible.',
  };
}

export default function PassportPage() {
  const { data, persistenceMode, loading, error, refresh } = usePassport();
  const [resumeDraft, setResumeDraft] = useState<string | null>(null);
  const [ghDraft, setGhDraft] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'artifact' | 'diagnostic' | 'claimed' | 'missing'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'confidence' | 'tier' | 'importance'>('confidence');
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [busyResume, setBusyResume] = useState(false);
  const [busyGh, setBusyGh] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastTone, setToastTone] = useState<'success' | 'info' | 'error'>('success');

  if (loading || !data) {
    return (
      <AppShell>
        {error ? (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-200">
            {error}
          </div>
        ) : (
          <LoadingState label="Loading Skill Passport..." />
        )}
      </AppShell>
    );
  }

  const resumeValue = resumeDraft ?? data.resumeText;
  const ghValue = ghDraft ?? data.profile.githubUsername ?? '';
  const roleReqs = new Map(
    (ROLE_MAP.get(data.profile.targetRoleId)?.requirements ?? []).map((r) => [r.skillId, r.weight])
  );

  async function handleResumeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusyResume(true);
    try {
      const res = await fetch('/api/resume', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `resume-${crypto.randomUUID()}`,
        },
        body: JSON.stringify({ resumeText: resumeValue }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Resume extraction failed');
      setToastTone('success');
      setToastMsg(`Extracted ${json.data.extractedCount} T1 skill claim(s) from resume.`);
      await refresh();
    } catch (err) {
      setToastTone('error');
      setToastMsg(err instanceof Error ? err.message : 'Resume extraction error');
    } finally {
      setBusyResume(false);
    }
  }

  async function handleGithubScan(e: React.FormEvent) {
    e.preventDefault();
    if (!ghValue.trim()) return;
    setBusyGh(true);
    try {
      const res = await fetch('/api/github/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `gh-${ghValue}-${crypto.randomUUID()}`,
        },
        body: JSON.stringify({ username: ghValue.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'GitHub scan failed');
      setToastTone('success');
      setToastMsg(`Scanned public GitHub for "${ghValue.trim()}" (${json.data.source}).`);
      await refresh();
    } catch (err) {
      setToastTone('error');
      setToastMsg(err instanceof Error ? err.message : 'GitHub error');
    } finally {
      setBusyGh(false);
    }
  }

  async function handleExport() {
    const res = await fetch('/api/export');
    const json = await res.json();
    if (!res.ok) return;
    const blob = new Blob([JSON.stringify(json.data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proofpath-passport-${data?.profile.displayName.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToastTone('info');
    setToastMsg('Exported portable JSON Skill Passport.');
  }

  const filteredStates = data.skillStates
    .filter((s) => {
      if (filter === 'artifact') return s.highestTier === 'T3_ARTIFACT';
      if (filter === 'diagnostic') return s.highestTier === 'T2_DIAGNOSTIC';
      if (filter === 'claimed') return s.isClaimedUnverified;
      if (filter === 'missing') return s.highestTier === 'T0_MISSING';
      return s.highestTier !== 'T0_MISSING';
    })
    .filter((s) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const label = SKILL_MAP.get(s.skillId)?.label.toLowerCase() ?? '';
      return label.includes(q) || s.skillId.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'tier') return TIER_ORDER[b.highestTier] - TIER_ORDER[a.highestTier];
      if (sortBy === 'importance') {
        return (roleReqs.get(b.skillId) ?? 0) - (roleReqs.get(a.skillId) ?? 0);
      }
      return b.confidence - a.confidence;
    });

  return (
    <AppShell
      profileName={data.profile.displayName}
      targetRoleTitle={data.selectedRoleMatch.title}
      weeklyHours={data.profile.weeklyHours}
      persistenceMode={persistenceMode}
    >
      <div className="space-y-6">
        <PageHeader
          title="Claim-vs-Evidence Skill Passport"
          description={`Profile: ${data.profile.displayName} · Coverage: ${data.selectedRoleMatch.currentReadiness}% (${data.selectedRoleMatch.verifiedOnlyReadiness}% verified-only) · Last synced: ${data.githubConnection?.lastSyncedAt ? new Date(data.githubConnection.lastSyncedAt).toLocaleDateString() : 'Local session'}`}
          targetRoleTitle={data.selectedRoleMatch.title}
          weeklyHours={data.profile.weeklyHours}
          actions={
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0e1523] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-lime-400/50"
            >
              <Download className="h-4 w-4 text-lime-400" />
              <span>Export JSON</span>
            </button>
          }
        />

        <LimitationsBanner />

        {/* Ingestion Forms */}
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleResumeSubmit}
            className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <FileText className="h-4 w-4 text-amber-400" />
              <span>Resume / Self-Reported Claims (T1 · capped at 25%)</span>
            </div>
            <textarea
              rows={4}
              value={resumeValue}
              onChange={(e) => setResumeDraft(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#080c14] p-3 text-xs font-mono text-slate-200 focus:border-lime-400 focus:outline-none"
              placeholder="Paste resume text..."
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                Normalized via canonical allow-list. Never upgrades past T1.
              </span>
              <button
                type="submit"
                disabled={busyResume}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
              >
                {busyResume && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Extract Claims</span>
              </button>
            </div>
          </form>

          <form
            onSubmit={handleGithubScan}
            className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Code2 className="h-4 w-4 text-lime-400" />
              <span>Public GitHub Analyzer (T3 · Forks Excluded)</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ghValue}
                onChange={(e) => setGhDraft(e.target.value)}
                placeholder="GitHub username (e.g. aarav-demo)"
                className="flex-1 min-w-0 rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busyGh}
                className="inline-flex items-center gap-1.5 rounded-lg bg-lime-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300 disabled:opacity-50 shrink-0"
              >
                {busyGh && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Analyze</span>
              </button>
            </div>

            {data.githubConnection && (
              <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                  <span>
                    Scanned <strong className="text-white">{data.githubConnection.snapshots.length}</strong>{' '}
                    original non-fork repo(s)
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-300 font-mono">
                    <GitFork className="h-3.5 w-3.5" />
                    {data.githubConnection.excludedForksCount} fork(s) excluded
                  </span>
                </div>
                {data.githubConnection.excludedForks.length > 0 && (
                  <div className="text-[11px] text-slate-500 break-all">
                    Excluded: {data.githubConnection.excludedForks.map((f) => f.fullName).join(', ')}
                  </div>
                )}
              </div>
            )}
          </form>
        </div>

        {/* Filters, Search & Sort */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5 text-xs" role="tablist" aria-label="Evidence tier filter">
              {(
                [
                  ['all', 'All Observed'],
                  ['artifact', 'Artifact-Backed'],
                  ['diagnostic', 'Diagnostic'],
                  ['claimed', 'Claimed-Only'],
                  ['missing', 'Missing'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  onClick={() => setFilter(key)}
                  className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                    filter === key
                      ? 'bg-lime-400 text-slate-950'
                      : 'bg-[#080c14] text-slate-300 border border-slate-800 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search skill..."
                  aria-label="Search skill"
                  className="w-full rounded-lg border border-slate-700 bg-[#080c14] pl-8 pr-3 py-1.5 text-xs text-white focus:border-lime-400 focus:outline-none"
                />
              </div>
              <select
                aria-label="Sort skills"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'confidence' | 'tier' | 'importance')}
                className="rounded-lg border border-slate-700 bg-[#080c14] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="confidence">Sort: Confidence</option>
                <option value="tier">Sort: Evidence Tier</option>
                <option value="importance">Sort: Role Importance</option>
              </select>
            </div>
          </div>

          {/* Skill Cards */}
          <div className="grid gap-3 md:grid-cols-2">
            {filteredStates.length === 0 ? (
              <div className="col-span-2 text-xs text-slate-400 py-6 text-center">
                No skills match your current filter/search.
              </div>
            ) : (
              filteredStates.map((s) => {
                const skill = SKILL_MAP.get(s.skillId);
                const scope = getWhatItProves(s.highestTier);
                return (
                  <div
                    key={s.skillId}
                    className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-white">
                              {skill?.label ?? s.skillId}
                            </span>
                            {s.isClaimedUnverified && (
                              <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-mono text-amber-300">
                                <AlertCircle className="h-3 w-3" />
                                UNVERIFIED CLAIM
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">{s.skillId}</div>
                        </div>
                        <TierBadge tier={s.highestTier} confidence={s.confidence} showCap />
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            s.highestTier === 'T3_ARTIFACT'
                              ? 'bg-lime-400'
                              : s.highestTier === 'T2_DIAGNOSTIC'
                              ? 'bg-sky-400'
                              : s.highestTier === 'T1_SELF_REPORTED'
                              ? 'bg-amber-400'
                              : 'bg-slate-600'
                          }`}
                          style={{ width: `${s.confidence}%` }}
                        />
                      </div>

                      <div className="grid gap-1.5 text-[11px] rounded border border-slate-800/80 bg-[#0e1523] p-2.5">
                        <div className="text-slate-300">
                          <strong className="text-lime-300">Proves:</strong> {scope.proves}
                        </div>
                        <div className="text-slate-400">
                          <strong className="text-slate-200">Does not prove:</strong> {scope.doesNotProve}
                        </div>
                      </div>

                      {s.evidence.some((e) => e.referenceUrl) && (
                        <div className="flex flex-wrap gap-1.5">
                          {s.evidence
                            .filter((e) => e.referenceUrl)
                            .map((e) => (
                              <a
                                key={e.id}
                                href={e.referenceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-mono text-lime-400 hover:border-lime-400 break-all"
                              >
                                <span>{e.referenceUrl?.replace('https://github.com/', '')}</span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                            ))}
                        </div>
                      )}
                    </div>

                    {(s.isClaimedUnverified || s.highestTier === 'T0_MISSING') && (
                      <div className="pt-1 border-t border-slate-800/70 flex justify-end">
                        <Link
                          href="/proof-lab"
                          className="text-xs font-mono text-sky-400 hover:underline"
                        >
                          Prove this skill →
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Expandable Evidence Ledger */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
          <button
            type="button"
            onClick={() => setLedgerOpen(!ledgerOpen)}
            aria-expanded={ledgerOpen}
            className="w-full flex items-center justify-between text-left"
          >
            <div>
              <h2 className="text-sm font-semibold text-white">
                Immutable Evidence Ledger ({data.evidenceRecords.length} records)
              </h2>
              <p className="text-xs text-slate-400">
                Inspect source, timestamp, signals, and score contribution for every observation.
              </p>
            </div>
            {ledgerOpen ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {ledgerOpen && (
            <div className="overflow-x-auto pt-2 border-t border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[11px]">
                  <tr>
                    <th className="py-2 pr-4">Skill</th>
                    <th className="py-2 pr-4">Tier / Score</th>
                    <th className="py-2 pr-4">Source</th>
                    <th className="py-2 pr-4">Observed</th>
                    <th className="py-2">Explanation & Signals</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.evidenceRecords.map((ev) => (
                    <tr key={ev.id} className="align-top">
                      <td className="py-2.5 pr-4 font-medium text-white whitespace-nowrap">
                        {SKILL_MAP.get(ev.skillId)?.label ?? ev.skillId}
                      </td>
                      <td className="py-2.5 pr-4 whitespace-nowrap">
                        <TierBadge tier={ev.tier} confidence={ev.scoreContribution} />
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-slate-300 whitespace-nowrap">
                        {ev.source}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-slate-400 whitespace-nowrap">
                        {new Date(ev.observedAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 text-slate-300 space-y-1">
                        <div>{ev.summary}</div>
                        {ev.referenceUrl && (
                          <a
                            href={ev.referenceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-lime-400 hover:underline"
                          >
                            {ev.referenceUrl}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
      <Toast message={toastMsg} tone={toastTone} onClose={() => setToastMsg(null)} />
    </AppShell>
  );
}
