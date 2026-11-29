'use client';

import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { LimitationsBanner } from '@/components/ui/LimitationsBanner';
import { TierBadge } from '@/components/ui/TierBadge';
import { SKILL_MAP } from '@/data/skills';
import { usePassport } from '@/lib/hooks/usePassport';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  GitFork,
  Code2,
  Loader2,
} from 'lucide-react';

export default function PassportPage() {
  const { data, persistenceMode, loading, error, refresh } = usePassport();
  const [resumeDraft, setResumeDraft] = useState<string | null>(null);
  const [ghDraft, setGhDraft] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'verified' | 'claimed' | 'missing'>('all');
  const [busyResume, setBusyResume] = useState(false);
  const [busyGh, setBusyGh] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  if (loading || !data) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm font-mono text-slate-400">
          {error || 'Loading Skill Passport...'}
        </div>
      </AppShell>
    );
  }

  const resumeValue = resumeDraft ?? data.resumeText;
  const ghValue = ghDraft ?? data.profile.githubUsername ?? '';

  async function handleResumeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusyResume(true);
    setActionMsg(null);
    try {
      const res = await fetch('/api/resume', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `resume-${Date.now()}`,
        },
        body: JSON.stringify({ resumeText: resumeValue }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Resume extraction failed');
      setActionMsg(`Extracted ${json.data.extractedCount} T1 skill claim(s) from resume.`);
      await refresh();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Resume error');
    } finally {
      setBusyResume(false);
    }
  }

  async function handleGithubScan(e: React.FormEvent) {
    e.preventDefault();
    if (!ghValue.trim()) return;
    setBusyGh(true);
    setActionMsg(null);
    try {
      const res = await fetch('/api/github/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `gh-${ghValue}-${Date.now()}`,
        },
        body: JSON.stringify({ username: ghValue.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'GitHub scan failed');
      setActionMsg(
        `Scanned public GitHub for "${ghValue.trim()}" (${json.data.source}).`
      );
      await refresh();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'GitHub error');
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
  }

  const filteredStates = data.skillStates.filter((s) => {
    if (filter === 'verified') {
      return s.highestTier === 'T2_DIAGNOSTIC' || s.highestTier === 'T3_ARTIFACT';
    }
    if (filter === 'claimed') return s.isClaimedUnverified;
    if (filter === 'missing') return s.highestTier === 'T0_MISSING';
    return s.highestTier !== 'T0_MISSING';
  });

  return (
    <AppShell
      profileName={data.profile.displayName}
      targetRoleTitle={data.selectedRoleMatch.title}
      persistenceMode={persistenceMode}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">Claim-vs-Evidence Skill Passport</h1>
            <p className="text-sm text-slate-400">
              Separates self-reported claims (T1, cap 25%) from diagnostic checks (T2, cap 55%) and non-fork public artifacts (T3, cap 80%).
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0e1523] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-lime-400/50"
          >
            <Download className="h-4 w-4 text-lime-400" />
            <span>Export JSON Passport</span>
          </button>
        </div>

        <LimitationsBanner />

        {actionMsg && (
          <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
            {actionMsg}
          </div>
        )}

        {/* Ingestion Forms */}
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleResumeSubmit}
            className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <FileText className="h-4 w-4 text-amber-400" />
              <span>Resume / Self-Reported Claims (T1)</span>
            </div>
            <textarea
              rows={5}
              value={resumeValue}
              onChange={(e) => setResumeDraft(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#080c14] p-3 text-xs font-mono text-slate-200 focus:border-lime-400 focus:outline-none"
              placeholder="Paste resume text..."
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Creates T1 records (20% score, max 25%).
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
              <span>Public GitHub Analyzer (T3, Forks Excluded)</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ghValue}
                onChange={(e) => setGhDraft(e.target.value)}
                placeholder="GitHub username (e.g. aarav-demo)"
                className="flex-1 rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={busyGh}
                className="inline-flex items-center gap-1.5 rounded-lg bg-lime-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300 disabled:opacity-50"
              >
                {busyGh && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Analyze</span>
              </button>
            </div>

            {data.githubConnection && (
              <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3 text-xs space-y-2">
                <div className="flex items-center justify-between text-slate-300">
                  <span>
                    Scanned <strong className="text-white">{data.githubConnection.snapshots.length}</strong>{' '}
                    non-fork repo(s)
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-300 font-mono">
                    <GitFork className="h-3.5 w-3.5" />
                    {data.githubConnection.excludedForksCount} fork(s) excluded
                  </span>
                </div>
                {data.githubConnection.excludedForks.length > 0 && (
                  <div className="text-[11px] text-slate-500">
                    Excluded forks:{' '}
                    {data.githubConnection.excludedForks.map((f) => f.fullName).join(', ')}
                  </div>
                )}
              </div>
            )}
          </form>
        </div>

        {/* Skill States Table */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-white">
              Reconciled Skill States
            </h2>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  ['all', 'Observed'],
                  ['verified', 'Verified (T2/T3)'],
                  ['claimed', 'Claimed-Only (T1)'],
                  ['missing', 'Missing (T0)'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    filter === key
                      ? 'bg-lime-400 text-slate-950'
                      : 'bg-[#080c14] text-slate-400 border border-slate-800 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredStates.length === 0 ? (
              <div className="text-xs text-slate-400 py-4">
                No skills match this filter.
              </div>
            ) : (
              filteredStates.map((s) => {
                const skill = SKILL_MAP.get(s.skillId);
                return (
                  <div
                    key={s.skillId}
                    className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-sm text-white">
                          {skill?.label ?? s.skillId}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {s.skillId}
                        </span>
                        {s.isClaimedUnverified && (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-300">
                            <AlertCircle className="h-3 w-3" />
                            UNVERIFIED CLAIM
                          </span>
                        )}
                      </div>
                      <TierBadge tier={s.highestTier} confidence={s.confidence} />
                    </div>
                    <p className="text-xs text-slate-400">{s.explanation}</p>
                    {s.evidence.some((e) => e.referenceUrl) && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {s.evidence
                          .filter((e) => e.referenceUrl)
                          .map((e) => (
                            <a
                              key={e.id}
                              href={e.referenceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-mono text-lime-400 hover:border-lime-400"
                            >
                              <span>{e.referenceUrl}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Full Evidence Ledger */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white">
            Immutable Evidence Ledger ({data.evidenceRecords.length} records)
          </h2>
          <div className="overflow-x-auto">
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
        </section>
      </div>
    </AppShell>
  );
}
