'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { SKILL_MAP } from '@/data/skills';
import { usePassport } from '@/lib/hooks/usePassport';
import { CareerSimulationResult } from '@/lib/types/domain';
import { AlertTriangle, Info, SlidersHorizontal, Sparkles } from 'lucide-react';

const SIMULATABLE_SKILLS = [
  'docker',
  'typescript',
  'rest_apis',
  'postgresql',
  'llm_apis',
  'structured_outputs',
  'nextjs',
  'nodejs',
  'auth_security',
  'ai_evals',
];

export default function TwinPage() {
  const { data, persistenceMode, loading } = usePassport();
  const [hoursOverride, setHoursOverride] = useState<number | null>(null);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['docker']);
  const [simResult, setSimResult] = useState<CareerSimulationResult | null>(null);

  const weeklyHours = hoursOverride ?? data?.profile.weeklyHours ?? 10;

  useEffect(() => {
    let cancelled = false;
    async function runSim() {
      const res = await fetch('/api/simulations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weeklyHours,
          hypotheticalSkillIds: selectedSkills,
        }),
      });
      const json = await res.json();
      if (!cancelled && res.ok && json.data) {
        setSimResult(json.data);
      }
    }
    if (data) runSim();
    return () => {
      cancelled = true;
    };
  }, [weeklyHours, selectedSkills, data]);

  if (loading || !data) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm font-mono text-slate-400">
          Loading Career Twin simulator...
        </div>
      </AppShell>
    );
  }

  function toggleSkill(id: string) {
    setSelectedSkills((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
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
          title="Career Twin & What-If Simulator"
          description="Compare roles side by side and test hypothetical skill upgrades without mutating persisted evidence."
          targetRoleTitle={data.selectedRoleMatch.title}
          weeklyHours={weeklyHours}
          actions={
            <span className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 font-mono text-[11px] text-sky-300">
              Non-Persisted Overlay
            </span>
          }
        />

        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-3 text-xs sm:text-sm text-sky-200"
        >
          <Info className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
          <div>
            <strong>Simulation Notice:</strong> Readiness coverage simulation, not hiring
            prediction. This measures technical evidence coverage and study effort, not hiring
            probability or salary.
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <SlidersHorizontal className="h-4 w-4 text-lime-400" />
              <span>What-If Parameters (Does Not Modify Your Passport)</span>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-slate-300">
                Weekly Hours: <strong className="text-lime-400">{weeklyHours}h</strong> (
                {(weeklyHours * 0.8).toFixed(1)}h effective)
              </span>
              <input
                type="range"
                aria-label="Simulated weekly hours"
                min={5}
                max={30}
                value={weeklyHours}
                onChange={(e) => setHoursOverride(Number(e.target.value))}
                className="w-32 sm:w-40 accent-lime-400"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-mono uppercase text-slate-400">
              Hypothetical Skill Upgrades (Simulate T3 Verification)
            </div>
            <div className="flex flex-wrap gap-2">
              {SIMULATABLE_SKILLS.map((id) => {
                const active = selectedSkills.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleSkill(id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-lime-400 bg-lime-400/15 text-lime-300'
                        : 'border-slate-700 bg-[#080c14] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {SKILL_MAP.get(id)?.label ?? id}
                  </button>
                );
              })}
            </div>
          </div>

          {simResult?.overloadWarning && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
              <span>{simResult.overloadWarning}</span>
            </div>
          )}
        </div>

        {/* Side-by-side Role Cards */}
        {simResult && (
          <div className="grid gap-5 lg:grid-cols-3">
            {simResult.roles.map((r) => (
              <div
                key={r.roleId}
                className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold text-white">{r.title}</h2>
                    {r.readinessDelta > 0 && (
                      <span className="rounded bg-lime-400/15 border border-lime-400/40 px-2 py-0.5 text-xs font-mono text-lime-300 shrink-0">
                        +{r.readinessDelta}% delta
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-[#080c14] p-2.5">
                      <div className="text-slate-400">Baseline</div>
                      <div className="text-lg font-bold font-mono text-slate-200">
                        {r.baselineReadiness}%
                      </div>
                    </div>
                    <div className="rounded-lg border border-lime-400/30 bg-lime-400/5 p-2.5">
                      <div className="text-lime-300">Simulated</div>
                      <div className="text-lg font-bold font-mono text-lime-400">
                        {r.simulatedReadiness}%
                      </div>
                    </div>
                  </div>

                  {/* Before/After Bar */}
                  <div className="space-y-1">
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden flex">
                      <div
                        className="bg-slate-400 h-full"
                        style={{ width: `${r.baselineReadiness}%` }}
                      />
                      <div
                        className="bg-lime-400 h-full transition-all duration-300"
                        style={{ width: `${Math.max(0, r.readinessDelta)}%` }}
                      />
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      Gray: current · Lime: simulated gain
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-slate-400">
                    <div className="flex justify-between">
                      <span>Effort Range:</span>
                      <span className="font-mono text-slate-200">
                        {r.effortRange.min}–{r.effortRange.max}h (typ. {r.effortRange.typical}h)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Estimated Span:</span>
                      <span className="font-mono text-sky-400">
                        {r.weekRange.min}–{r.weekRange.max} weeks
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-400">
                      <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                      <span>Newly Unlocked Outer-Fringe Skills</span>
                    </div>
                    {r.unlockedSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {r.unlockedSkills.map((id) => (
                          <span
                            key={id}
                            className="rounded border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-[11px] font-mono text-sky-300"
                          >
                            {SKILL_MAP.get(id)?.label ?? id}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">
                        No new prerequisite unlocks from selected skills.
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500">
                  Simulation only · Persisted state unchanged
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
