'use client';

import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { Toast } from '@/components/ui/Toast';
import { ROLE_CATALOG } from '@/data/roles';
import { usePassport } from '@/lib/hooks/usePassport';
import { RoadmapTask, TaskStatus } from '@/lib/types/domain';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  X,
} from 'lucide-react';

export default function RoadmapPage() {
  const { data, persistenceMode, loading, refresh } = usePassport();
  const [roleDraft, setRoleDraft] = useState<string | null>(null);
  const [hoursDraft, setHoursDraft] = useState<number | null>(null);
  const [recomputing, setRecomputing] = useState(false);
  const [inspectedTask, setInspectedTask] = useState<RoadmapTask | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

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
  const effectiveHours = Number((activeHours * 0.8).toFixed(1));

  async function handleRecalculate(nextRoleId: string, nextHours: number) {
    setRecomputing(true);
    try {
      await fetch('/api/roadmaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleId: nextRoleId, weeklyHours: nextHours }),
      });
      await refresh();
      setToastMsg(`Roadmap recalculated for ${nextHours}h/wk (${(nextHours * 0.8).toFixed(1)}h effective).`);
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
    setToastMsg(
      status === 'completed'
        ? 'Task marked completed and progress event recorded.'
        : `Task status updated to ${status}.`
    );
  }

  const showOverloadWarning =
    activeHours > 25 || (roadmap ? roadmap.weekRange.typical > 24 : false);

  return (
    <AppShell
      profileName={data.profile.displayName}
      targetRoleTitle={data.selectedRoleMatch.title}
      weeklyHours={data.profile.weeklyHours}
      persistenceMode={persistenceMode}
    >
      <div className="space-y-6">
        <PageHeader
          title="Adaptive Study Roadmap"
          description={`${activeHours} stated hours × 0.80 = ${effectiveHours} effective hours/week. Prerequisite-ordered sprints never exceed your weekly budget.`}
          targetRoleTitle={ROLE_CATALOG.find((r) => r.id === activeRoleId)?.title}
          weeklyHours={activeHours}
          actions={
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#0e1523] p-2">
              <select
                aria-label="Target role"
                value={activeRoleId}
                onChange={(e) => {
                  setRoleDraft(e.target.value);
                  handleRecalculate(e.target.value, activeHours);
                }}
                className="rounded-lg border border-slate-700 bg-[#080c14] px-2.5 py-1.5 text-xs text-white"
              >
                {ROLE_CATALOG.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>

              <input
                type="range"
                aria-label="Weekly study hours"
                min={2}
                max={30}
                value={activeHours}
                onChange={(e) => setHoursDraft(Number(e.target.value))}
                onMouseUp={() => handleRecalculate(activeRoleId, activeHours)}
                onTouchEnd={() => handleRecalculate(activeRoleId, activeHours)}
                className="w-24 accent-lime-400"
              />
              <button
                type="button"
                onClick={() => handleRecalculate(activeRoleId, activeHours)}
                disabled={recomputing}
                className="rounded-lg bg-lime-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-lime-300 disabled:opacity-50"
              >
                {recomputing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Recalculate'}
              </button>
            </div>
          }
        />

        {showOverloadWarning && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <span>
              {activeHours > 25
                ? `Above 25 stated hours/week (${activeHours}h) increases burnout risk alongside coursework.`
                : `At ${effectiveHours} effective hrs/wk, this path spans ${roadmap?.weekRange.typical} typical weeks. Consider focusing on outer-fringe milestones first.`}
            </span>
          </div>
        )}

        {!roadmap ? (
          <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-8 text-center text-sm text-slate-400">
            No roadmap generated yet. Select a target role and click Recalculate.
          </div>
        ) : (
          <>
            {/* Effort Range Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4">
                <div className="text-[11px] font-mono uppercase text-slate-400">
                  Optimistic Effort
                </div>
                <div className="text-2xl font-bold font-mono text-lime-400 mt-1">
                  {roadmap.effortRange.min}h · {roadmap.weekRange.min} wks
                </div>
                <div className="text-xs text-slate-500 mt-0.5">Fastest range if prior concepts transfer</div>
              </div>
              <div className="rounded-xl border border-sky-500/30 bg-[#0e1523] p-4">
                <div className="text-[11px] font-mono uppercase text-sky-300">
                  Expected Effort
                </div>
                <div className="text-2xl font-bold font-mono text-white mt-1">
                  {roadmap.effortRange.typical}h · {roadmap.weekRange.typical} wks
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  At {roadmap.effectiveWeeklyHours} effective hrs/wk
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-4">
                <div className="text-[11px] font-mono uppercase text-slate-400">
                  Conservative Effort
                </div>
                <div className="text-2xl font-bold font-mono text-amber-300 mt-1">
                  {roadmap.effortRange.max}h · {roadmap.weekRange.max} wks
                </div>
                <div className="text-xs text-slate-500 mt-0.5">Includes extra debugging & test iteration</div>
              </div>
            </div>

            {/* Week Cards */}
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
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-lime-400">
                          WEEK {week.weekNumber}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          Focus: {week.focusSkills.join(', ')}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-300">
                        <Clock className="h-3.5 w-3.5 text-lime-400" />
                        <span>
                          Stated {roadmap.weeklyHours}h · Eff. {week.availableBudgetHours}h · Alloc.{' '}
                          <strong className="text-lime-400">{week.allocatedHours}h</strong> · Rem.{' '}
                          {Number((week.availableBudgetHours - week.allocatedHours).toFixed(1))}h
                        </span>
                      </div>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-lime-400 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      {week.tasks.map((task) => {
                        const statusStyle =
                          task.status === 'completed'
                            ? 'border-lime-400/40 bg-lime-400/5'
                            : task.status === 'in_progress'
                            ? 'border-sky-500/40 bg-sky-500/5'
                            : 'border-slate-800 bg-[#080c14]';
                        return (
                          <div
                            key={task.id}
                            className={`rounded-lg border p-4 space-y-2.5 ${statusStyle}`}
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
                              <div className="flex items-center gap-3">
                                <a
                                  href={task.resourceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-mono text-lime-400 hover:underline"
                                >
                                  <span>Docs</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setInspectedTask(task)}
                                  className="text-[11px] font-mono text-sky-400 hover:underline"
                                >
                                  Details
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center gap-1">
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
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Task Detail Modal */}
      {inspectedTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Roadmap task details"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-700 bg-[#0e1523] p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] uppercase text-sky-400">
                  {inspectedTask.skillId} · {inspectedTask.estimatedHours}h
                </div>
                <h2 className="text-lg font-bold text-white">{inspectedTask.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedTask(null)}
                aria-label="Close task details"
                className="rounded p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">{inspectedTask.description}</p>
            <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3 text-xs text-slate-200">
              <strong>Proof Checkpoint:</strong> {inspectedTask.proofCheckpoint}
            </div>
            <div className="flex items-center justify-between pt-2">
              <a
                href={inspectedTask.resourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono text-lime-400 hover:underline"
              >
                <span>Open Curated Docs</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => {
                  handleTaskStatus(inspectedTask.id, 'completed');
                  setInspectedTask(null);
                }}
                className="rounded-lg bg-lime-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-lime-300"
              >
                Mark Completed
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast message={toastMsg} onClose={() => setToastMsg(null)} />
    </AppShell>
  );
}
