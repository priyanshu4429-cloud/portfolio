'use client';

import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { ROLE_CATALOG } from '@/data/roles';
import { usePassport } from '@/lib/hooks/usePassport';
import { TaskStatus } from '@/lib/types/domain';
import { CheckCircle2, Clock, ExternalLink, Loader2 } from 'lucide-react';

export default function RoadmapPage() {
  const { data, persistenceMode, loading, refresh } = usePassport();
  const [roleDraft, setRoleDraft] = useState<string | null>(null);
  const [hoursDraft, setHoursDraft] = useState<number | null>(null);
  const [recomputing, setRecomputing] = useState(false);

  if (loading || !data) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm font-mono text-slate-400">
          Calculating prerequisite-ordered weekly roadmap...
        </div>
      </AppShell>
    );
  }

  const roadmap = data.roadmap;
  const activeRoleId = roleDraft ?? roadmap?.roleId ?? data.profile.targetRoleId;
  const activeHours = hoursDraft ?? roadmap?.weeklyHours ?? data.profile.weeklyHours;

  async function handleRecalculate(nextRoleId: string, nextHours: number) {
    setRecomputing(true);
    try {
      await fetch('/api/roadmaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleId: nextRoleId, weeklyHours: nextHours }),
      });
      await refresh();
    } finally {
      setRecomputing(false);
    }
  }

  async function handleTaskStatus(taskId: string, status: TaskStatus) {
    const idemKey = `task-${taskId}-${status}-${crypto.randomUUID()}`;
    await fetch(`/api/roadmaps/tasks/${taskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idemKey,
      },
      body: JSON.stringify({ status }),
    });
    await refresh();
  }

  return (
    <AppShell
      profileName={data.profile.displayName}
      targetRoleTitle={data.selectedRoleMatch.title}
      persistenceMode={persistenceMode}
    >
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Adaptive Study Roadmap</h1>
            <p className="text-sm text-slate-400">
              Effective weekly budget = <span className="font-mono text-lime-400">weeklyHours × 0.80</span> (20% practice friction buffer). Never exceeds weekly budget.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-[#0e1523] p-3">
            <select
              aria-label="Target role"
              value={activeRoleId}
              onChange={(e) => {
                setRoleDraft(e.target.value);
                handleRecalculate(e.target.value, activeHours);
              }}
              className="rounded-lg border border-slate-700 bg-[#080c14] px-3 py-1.5 text-xs text-white"
            >
              {ROLE_CATALOG.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono text-slate-300">
                {activeHours}h/wk → {(activeHours * 0.8).toFixed(1)}h eff.
              </span>
              <input
                type="range"
                aria-label="Weekly study hours"
                min={2}
                max={30}
                value={activeHours}
                onChange={(e) => setHoursDraft(Number(e.target.value))}
                onMouseUp={() => handleRecalculate(activeRoleId, activeHours)}
                onTouchEnd={() => handleRecalculate(activeRoleId, activeHours)}
                className="w-28 accent-lime-400"
              />
              <button
                type="button"
                onClick={() => handleRecalculate(activeRoleId, activeHours)}
                disabled={recomputing}
                className="rounded bg-lime-400 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-lime-300 disabled:opacity-50"
              >
                {recomputing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Apply'}
              </button>
            </div>
          </div>
        </div>

        {roadmap && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4">
                <div className="text-xs font-mono uppercase text-slate-400">
                  Effective Weekly Budget
                </div>
                <div className="text-2xl font-bold font-mono text-lime-400 mt-1">
                  {roadmap.effectiveWeeklyHours} hrs / wk
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  From {roadmap.weeklyHours} raw study hours
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4">
                <div className="text-xs font-mono uppercase text-slate-400">
                  Effort Range (Min / Typ / Max)
                </div>
                <div className="text-2xl font-bold font-mono text-white mt-1">
                  {roadmap.effortRange.min} / {roadmap.effortRange.typical} / {roadmap.effortRange.max}h
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  No guaranteed completion dates
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4">
                <div className="text-xs font-mono uppercase text-slate-400">
                  Estimated Span
                </div>
                <div className="text-2xl font-bold font-mono text-sky-400 mt-1">
                  {roadmap.weekRange.min}–{roadmap.weekRange.max} weeks
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {roadmap.totalWeeks} scheduled sprint weeks
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {roadmap.weeks.map((week) => {
                const pct = Math.min(
                  100,
                  Math.round((week.allocatedHours / week.availableBudgetHours) * 100)
                );
                return (
                  <div
                    key={week.id}
                    className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-bold text-lime-400">
                          WEEK {week.weekNumber}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          Focus: {week.focusSkills.join(', ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                        <Clock className="h-3.5 w-3.5 text-lime-400" />
                        <span>
                          {week.allocatedHours}h / {week.availableBudgetHours}h budget ({pct}%)
                        </span>
                      </div>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-lime-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      {week.tasks.map((task) => (
                        <div
                          key={task.id}
                          className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-mono text-[10px] text-sky-400 uppercase">
                                {task.skillId}
                              </span>
                              <h3 className="text-sm font-semibold text-white">
                                {task.title}
                              </h3>
                            </div>
                            <span className="font-mono text-xs text-lime-400 shrink-0">
                              {task.estimatedHours}h
                            </span>
                          </div>

                          <p className="text-xs text-slate-400">
                            <strong className="text-slate-200">Proof Checkpoint: </strong>
                            {task.proofCheckpoint}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <a
                              href={task.resourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-mono text-lime-400 hover:underline"
                            >
                              <span>Docs</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>

                            <div className="flex items-center gap-1">
                              {(['todo', 'in_progress', 'completed', 'skipped'] as const).map(
                                (st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => handleTaskStatus(task.id, st)}
                                    className={`rounded px-2 py-0.5 text-[10px] font-mono border transition-colors ${
                                      task.status === st
                                        ? st === 'completed'
                                          ? 'border-lime-400 bg-lime-400/20 text-lime-300'
                                          : 'border-sky-400 bg-sky-400/20 text-sky-200'
                                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {st === 'completed' && (
                                      <CheckCircle2 className="inline h-2.5 w-2.5 mr-1" />
                                    )}
                                    {st}
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
