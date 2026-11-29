import { ROLE_CATALOG } from '@/data/roles';
import { SKILL_CATALOG } from '@/data/skills';
import {
  CareerMatchResult,
  EffortHours,
  RoleProfile,
  RoleSkillGap,
  SkillNode,
  StudentSkillState,
} from '@/lib/types/domain';

export function computeRemainingFactor(confidence: number, targetConfidence: number): number {
  if (targetConfidence <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, confidence / targetConfidence));
  return Number((1 - 0.6 * ratio).toFixed(4));
}

export function evaluateCareerMatches(
  skillStates: StudentSkillState[],
  roles: RoleProfile[] = ROLE_CATALOG,
  catalog: SkillNode[] = SKILL_CATALOG
): CareerMatchResult[] {
  const stateMap = new Map(skillStates.map((s) => [s.skillId, s]));
  const skillMap = new Map(catalog.map((s) => [s.id, s]));

  const results: CareerMatchResult[] = roles.map((role) => {
    let totalWeight = 0;
    let weightedSum = 0;
    let verifiedWeightedSum = 0;
    let satisfiedCount = 0;
    let satisfiedPrereqCount = 0;

    let minHours = 0;
    let typicalHours = 0;
    let maxHours = 0;

    const allGaps: RoleSkillGap[] = [];

    for (const req of role.requirements) {
      const state = stateMap.get(req.skillId);
      const skill = skillMap.get(req.skillId);
      const confidence = state?.confidence ?? 0;
      const highestTier = state?.highestTier ?? 'T0_MISSING';
      const verifiedConfidence =
        highestTier === 'T2_DIAGNOSTIC' || highestTier === 'T3_ARTIFACT'
          ? confidence
          : 0;

      totalWeight += req.weight;
      weightedSum += req.weight * Math.min(1, confidence / req.targetConfidence);
      verifiedWeightedSum +=
        req.weight * Math.min(1, verifiedConfidence / req.targetConfidence);

      if (skill) {
        for (const prereq of skill.prerequisites) {
          const pState = stateMap.get(prereq.skillId);
          if ((pState?.confidence ?? 0) >= 50) {
            satisfiedPrereqCount += 1;
          }
        }
      }

      if (confidence >= req.targetConfidence) {
        satisfiedCount += 1;
      } else {
        const remainingFactor = computeRemainingFactor(confidence, req.targetConfidence);
        const baseEffort = skill?.effortHours ?? { min: 6, typical: 10, max: 14 };
        const adjusted: EffortHours = {
          min: Math.max(1, Math.round(baseEffort.min * remainingFactor)),
          typical: Math.max(1, Math.round(baseEffort.typical * remainingFactor)),
          max: Math.max(1, Math.round(baseEffort.max * remainingFactor)),
        };

        minHours += adjusted.min;
        typicalHours += adjusted.typical;
        maxHours += adjusted.max;

        allGaps.push({
          skillId: req.skillId,
          label: skill?.label ?? req.skillId,
          weight: req.weight,
          currentConfidence: confidence,
          targetConfidence: req.targetConfidence,
          highestTier,
          isClaimedUnverified: state?.isClaimedUnverified ?? false,
          remainingFactor,
          adjustedEffort: adjusted,
        });
      }
    }

    const currentReadiness =
      totalWeight > 0 ? Math.round((100 * weightedSum) / totalWeight) : 0;
    const verifiedOnlyReadiness =
      totalWeight > 0 ? Math.round((100 * verifiedWeightedSum) / totalWeight) : 0;
    const claimInflationGap = Math.max(0, currentReadiness - verifiedOnlyReadiness);

    allGaps.sort((a, b) => b.weight - a.weight || a.currentConfidence - b.currentConfidence);
    const criticalGaps = allGaps.filter((g) => g.weight >= 2);

    const rationale = `Technical evidence alignment is ${currentReadiness}% (${verifiedOnlyReadiness}% verified-only; ${claimInflationGap}% claim inflation gap). ${satisfiedCount}/${role.requirements.length} weighted requirements meet target confidence.`;

    return {
      roleId: role.id,
      title: role.title,
      description: role.description,
      targetLevel: role.targetLevel,
      currentReadiness,
      verifiedOnlyReadiness,
      claimInflationGap,
      criticalGaps,
      allGaps,
      satisfiedCount,
      totalRequirements: role.requirements.length,
      satisfiedPrerequisiteCount: satisfiedPrereqCount,
      typicalGapHours: typicalHours,
      effortRange: { min: minHours, typical: typicalHours, max: maxHours },
      rationale,
    };
  });

  // Deterministic recommendation order:
  // 1. highest weighted readiness
  // 2. fewest critical gaps
  // 3. lowest weighted typical gap hours
  // 4. highest satisfied prerequisite count
  results.sort((a, b) => {
    if (b.currentReadiness !== a.currentReadiness) {
      return b.currentReadiness - a.currentReadiness;
    }
    if (a.criticalGaps.length !== b.criticalGaps.length) {
      return a.criticalGaps.length - b.criticalGaps.length;
    }
    if (a.typicalGapHours !== b.typicalGapHours) {
      return a.typicalGapHours - b.typicalGapHours;
    }
    return b.satisfiedPrerequisiteCount - a.satisfiedPrerequisiteCount;
  });

  return results;
}
