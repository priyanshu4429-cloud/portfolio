'use client';

import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { TierBadge } from '@/components/ui/TierBadge';
import { DIAGNOSTIC_CATALOG } from '@/data/diagnostics';
import { SKILL_MAP } from '@/data/skills';
import { usePassport } from '@/lib/hooks/usePassport';
import { DiagnosticSubmissionResult, ProjectBlueprint } from '@/lib/types/domain';
import {
  CheckCircle2,
  Code2,
  FlaskConical,
  Hammer,
  Loader2,
  ShieldAlert,
} from 'lucide-react';

export default function ProofLabPage() {
  const { data, persistenceMode, loading, refresh } = usePassport();
  const [selectedDiagId, setSelectedDiagId] = useState(DIAGNOSTIC_CATALOG[0].id);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [diagResult, setDiagResult] = useState<DiagnosticSubmissionResult | null>(null);
  const [diagBusy, setDiagBusy] = useState(false);

  const [blueprint, setBlueprint] = useState<ProjectBlueprint | null>(null);
  const [bpBusy, setBpBusy] = useState(false);

  const [auditUrl, setAuditUrl] = useState('https://github.com/aarav-demo/docker-api-proof');
  const [auditMsg, setAuditMsg] = useState<string | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditBusy, setAuditBusy] = useState(false);

  if (loading || !data) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm font-mono text-slate-400">
          Loading Proof Lab...
        </div>
      </AppShell>
    );
  }

  const activeDiag =
    DIAGNOSTIC_CATALOG.find((d) => d.id === selectedDiagId) ?? DIAGNOSTIC_CATALOG[0];

  async function handleDiagnosticSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDiagBusy(true);
    setDiagResult(null);
    try {
      const payload = {
        answers: activeDiag.questions.map((q) => ({
          criterionId: q.criterionId,
          response: answers[q.criterionId] ?? '',
        })),
      };
      const res = await fetch(`/api/diagnostics/${activeDiag.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `diag-${activeDiag.id}-${crypto.randomUUID()}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setDiagResult(json.data.submission);
        await refresh();
      }
    } finally {
      setDiagBusy(false);
    }
  }

  async function handleGenerateBlueprint() {
    setBpBusy(true);
    try {
      const res = await fetch('/api/projects/blueprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleId: data?.profile.targetRoleId }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setBlueprint(json.data);
      }
    } finally {
      setBpBusy(false);
    }
  }

  async function handleRepoAudit(e: React.FormEvent) {
    e.preventDefault();
    setAuditBusy(true);
    setAuditMsg(null);
    setAuditError(null);
    try {
      const res = await fetch('/api/projects/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': `audit-${auditUrl}-${crypto.randomUUID()}`,
        },
        body: JSON.stringify({ repositoryUrl: auditUrl }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Audit failed');
      }
      setAuditMsg(
        `Verified ${json.data.auditedRepoUrl}: added ${json.data.recordsAdded} T3 artifact evidence record(s).`
      );
      await refresh();
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Repository audit failed');
    } finally {
      setAuditBusy(false);
    }
  }

  return (
    <AppShell
      profileName={data.profile.displayName}
      targetRoleTitle={data.selectedRoleMatch.title}
      weeklyHours={data.profile.weeklyHours}
      persistenceMode={persistenceMode}
    >
      <div className="space-y-6">
        <PageHeader
          title="Proof Lab"
          description="Verify claimed-only or missing skills via rubric-checked diagnostics (T2 · capped at 55%) or non-fork GitHub audits (T3 · capped at 80%). Submitted code is never executed."
          targetRoleTitle={data.selectedRoleMatch.title}
          weeklyHours={data.profile.weeklyHours}
        />

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Diagnostic Runner */}
          <section className="lg:col-span-7 min-w-0 rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <FlaskConical className="h-4 w-4 shrink-0 text-sky-400" />
                <span>Scenario & Debugging Diagnostic (T2 · capped at 55%)</span>
              </div>
              <select
                aria-label="Select skill diagnostic"
                value={selectedDiagId}
                onChange={(e) => {
                  setSelectedDiagId(e.target.value);
                  setDiagResult(null);
                }}
                className="w-full max-w-full sm:w-auto rounded-lg border border-slate-700 bg-[#080c14] px-3 py-1.5 text-xs text-white"
              >
                {DIAGNOSTIC_CATALOG.map((d) => (
                  <option key={d.id} value={d.id}>
                    {SKILL_MAP.get(d.skillId)?.label ?? d.skillId} — {d.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Rubric Criteria Checklist */}
            <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3 space-y-1.5">
              <div className="font-mono text-[10px] uppercase text-slate-400">
                Explicit Rubric Criteria ({activeDiag.questions.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {activeDiag.questions.map((q) => {
                  const len = (answers[q.criterionId] ?? '').trim().length;
                  const ready = len >= q.minLength;
                  return (
                    <span
                      key={q.criterionId}
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                        ready
                          ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                          : 'border-slate-800 bg-[#0e1523] text-slate-400'
                      }`}
                    >
                      {ready ? '✓ ' : '○ '}
                      {q.criterionId}
                    </span>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleDiagnosticSubmit} className="space-y-4">
              {activeDiag.questions.map((q, idx) => (
                <div
                  key={q.criterionId}
                  className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-sky-400">
                    <span>Criterion {idx + 1} · {q.criterionId}</span>
                    <span className="text-[10px] text-slate-500">Min {q.minLength} chars</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200">{q.prompt}</p>
                  <textarea
                    rows={3}
                    maxLength={q.maxResponseChars}
                    value={answers[q.criterionId] ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.criterionId]: e.target.value,
                      }))
                    }
                    placeholder="Write your technical explanation (rubric-graded server-side)..."
                    className="w-full rounded-lg border border-slate-700 bg-[#0e1523] p-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Diagnostic evidence never exceeds T2 / 55%.
                </span>
                <button
                  type="submit"
                  disabled={diagBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-50"
                >
                  {diagBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Grade Diagnostic</span>
                </button>
              </div>
            </form>

            {diagResult && (
              <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-white">
                    Rubric Result: {diagResult.passedCount}/{diagResult.totalCount} Criteria Passed
                  </span>
                  <TierBadge tier="T2_DIAGNOSTIC" confidence={diagResult.resultingScore} showCap />
                </div>
                <div className="space-y-1">
                  {diagResult.criteriaResults.map((c) => (
                    <div key={c.criterionId} className="text-slate-300">
                      <span className={c.passed ? 'text-lime-400 font-mono' : 'text-amber-300 font-mono'}>
                        [{c.passed ? 'PASS' : 'MISS'}]
                      </span>{' '}
                      {c.feedback}
                    </div>
                  ))}
                </div>
                <div className="border-t border-sky-500/20 pt-2 text-[11px] text-slate-300 space-y-0.5">
                  <div><strong>Proves:</strong> Conceptual & debugging reasoning against rubric criteria.</div>
                  <div><strong>Next step:</strong> Publish an original non-fork repository in the Audit panel to reach T3 (up to 80%).</div>
                </div>
              </div>
            )}
          </section>

          {/* Right Column: Project Blueprint + Repo Audit */}
          <div className="lg:col-span-5 min-w-0 space-y-6">
            {/* Gap-Targeted Blueprint */}
            <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Hammer className="h-4 w-4 text-lime-400" />
                  <span>Gap-Targeted Project Blueprint</span>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateBlueprint}
                  disabled={bpBusy}
                  className="rounded-lg border border-lime-400/50 bg-lime-400/10 px-3 py-1.5 text-xs font-medium text-lime-300 hover:bg-lime-400/20 disabled:opacity-50"
                >
                  {bpBusy ? 'Generating...' : 'Generate Blueprint'}
                </button>
              </div>

              {blueprint ? (
                <div className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-3 text-xs">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-lime-400">
                      Target Skills: {blueprint.skillIds.join(', ')} · ~{blueprint.estimatedHours}h
                    </div>
                    <div className="font-semibold text-white text-sm mt-0.5">{blueprint.title}</div>
                  </div>
                  <p className="text-slate-300">{blueprint.summary}</p>
                  <div>
                    <div className="font-mono text-[10px] uppercase text-slate-400 mb-1">
                      Deliverables & Milestones
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {blueprint.deliverables.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase text-slate-400 mb-1">
                      Acceptance Rubric
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-400">
                      {blueprint.rubricCriteria.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded border border-amber-500/30 bg-amber-500/5 p-2 text-amber-200">
                    {blueprint.verificationNote}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Generates a concrete project specification for your highest-priority missing skills without claiming completion.
                </p>
              )}
            </section>

            {/* Public GitHub Repo Audit */}
            <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Code2 className="h-4 w-4 text-lime-400" />
                <span>Public GitHub Repository Audit (T3 · capped at 80%)</span>
              </div>
              <p className="text-xs text-slate-400">
                Submit an original <code className="text-slate-200 break-all">https://github.com/owner/repo</code> URL. Forks are rejected; code is never executed.
              </p>
              <form onSubmit={handleRepoAudit} className="space-y-3">
                <input
                  type="url"
                  required
                  value={auditUrl}
                  onChange={(e) => setAuditUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo"
                  className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-xs font-mono text-white focus:border-lime-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={auditBusy}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-lime-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300 disabled:opacity-50"
                >
                  {auditBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Audit Repository & Reassess</span>
                </button>
              </form>

              {auditMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-lime-400/40 bg-lime-400/10 p-3 text-xs text-lime-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-lime-400 mt-0.5" />
                  <span className="break-words">{auditMsg}</span>
                </div>
              )}
              {auditError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
                  <span className="break-words">{auditError}</span>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
