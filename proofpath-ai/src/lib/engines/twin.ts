import { ROLE_CATALOG } from '@/data/roles';
import { SIMULATION_DISCLAIMER, SKILL_CATALOG } from '@/data/skills';
import {
  CareerSimulationResult,
  RoleProfile,
  SkillNode,
  StudentSkillState,
} from '@/lib/types/domain';
import { analyzeDependencyGraph } from './graph';
import { evaluateCareerMatches } from './matching';

export function simulateCareerTwin(input: {
  skillStates: StudentSkillState[];
  weeklyHours: number;
  hypotheticalSkillIds: string[];
  roleIds?: string[];
  roles?: RoleProfile[];
  catalog?: SkillNode[];
}): CareerSimulationResult {
  const {
    skillStates,
    weeklyHours,
    hypotheticalSkillIds,
    roleIds,
    roles = ROLE_CATALOG,
    catalog = SKILL_CATALOG,
  } = input;

  const targetRoles = roleIds?.length
    ? roles.filter((r) => roleIds.includes(r.id))
    : roles;

  const effectiveWeeklyHours = Number((weeklyHours * 0.8).toFixed(2));
  const upgradeSet = new Set(hypotheticalSkillIds);

  // Clone states cleanly; NEVER mutate persisted student_skill_states
  const simulatedStates: StudentSkillState[] = skillStates.map((s) => {
    if (!upgradeSet.has(s.skillId)) return { ...s };
    const upgradedConfidence = Math.max(s.confidence, 75);
    return {
      ...s,
      highestTier: 'T3_ARTIFACT',
      confidence: upgradedConfidence,
      isClaimedUnverified: false,
      explanation: `${s.explanation} [Hypothetical simulation: upgraded to ${upgradedConfidence}%]`,
    };
  });

  const baselineMatches = evaluateCareerMatches(skillStates, targetRoles, catalog);
  const simulatedMatches = evaluateCareerMatches(simulatedStates, targetRoles, catalog);

  const baselineMap = new Map(baselineMatches.map((m) => [m.roleId, m]));
  const simulatedMap = new Map(simulatedMatches.map((m) => [m.roleId, m]));

  const roleResults = targetRoles.map((role) => {
    const base = baselineMap.get(role.id)!;
    const sim = simulatedMap.get(role.id)!;

    const baseGraph = analyzeDependencyGraph(role, skillStates, catalog);
    const simGraph = analyzeDependencyGraph(role, simulatedStates, catalog);

    const baseOuter = new Set(baseGraph.outerFringeTop.map((n) => n.skillId));
    const unlockedSkills = simGraph.nodes
      .filter((n) => n.status === 'outer_fringe' && !baseOuter.has(n.skillId))
      .map((n) => n.skillId);

    const weekRange = {
      min: Math.ceil(sim.effortRange.min / effectiveWeeklyHours),
      typical: Math.ceil(sim.effortRange.typical / effectiveWeeklyHours),
      max: Math.ceil(sim.effortRange.max / effectiveWeeklyHours),
    };

    return {
      roleId: role.id,
      title: role.title,
      baselineReadiness: base.currentReadiness,
      simulatedReadiness: sim.currentReadiness,
      readinessDelta: sim.currentReadiness - base.currentReadiness,
      verifiedOnlyReadiness: sim.verifiedOnlyReadiness,
      unlockedSkills,
      effortRange: sim.effortRange,
      weekRange,
    };
  });

  let overloadWarning: string | null = null;
  if (weeklyHours > 25) {
    overloadWarning = `High weekly study commitment (${weeklyHours} hrs/wk). Above 25 hrs/wk increases burnout risk alongside coursework.`;
  } else if (roleResults.some((r) => r.weekRange.typical > 24)) {
    overloadWarning = `At ${weeklyHours} hrs/wk (${effectiveWeeklyHours} effective hrs/wk), the typical effort span exceeds 24 weeks for at least one role. Consider staging with stepping-stone milestones.`;
  }

  return {
    weeklyHours,
    effectiveWeeklyHours,
    overloadWarning,
    hypotheticalSkillIds,
    disclaimer: SIMULATION_DISCLAIMER,
    roles: roleResults,
  };
}
