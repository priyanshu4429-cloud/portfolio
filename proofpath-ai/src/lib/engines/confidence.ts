import { ENGINE_VERSION, SKILL_CATALOG, SKILL_MAP } from '@/data/skills';
import {
  EvidenceRecord,
  EvidenceTier,
  GitHubRepoSnapshot,
  SkillNode,
  StudentSkillState,
} from '@/lib/types/domain';

export const TIER_CAPS: Record<EvidenceTier, number> = {
  T0_MISSING: 0,
  T1_SELF_REPORTED: 25,
  T2_DIAGNOSTIC: 55,
  T3_ARTIFACT: 80,
};

export function computeRecencyDecay(pushedAtIso: string, now: Date = new Date()): number {
  const pushedMs = new Date(pushedAtIso).getTime();
  if (Number.isNaN(pushedMs)) return 0.2;
  const ageDays = Math.max(0, (now.getTime() - pushedMs) / (1000 * 60 * 60 * 24));
  if (ageDays <= 90) return 1.0;
  if (ageDays <= 180) return 0.7;
  if (ageDays <= 365) return 0.4;
  return 0.2;
}

export function computeT1Score(claimed: boolean): number {
  return claimed ? 20 : 0;
}

export function computeT2Score(passed: number, total: number): number {
  if (total <= 0 || passed <= 0) return 0;
  const r = Math.min(1, Math.max(0, passed / total));
  const raw = r >= 0.5 ? Math.round(25 + 30 * r) : Math.round(20 * r);
  return Math.min(TIER_CAPS.T2_DIAGNOSTIC, raw);
}

export function computeT3RepoScore(repo: GitHubRepoSnapshot, now: Date = new Date()): number {
  if (repo.isFork) return 0;
  const decay = computeRecencyDecay(repo.pushedAt, now);
  const raw =
    35 +
    (repo.hasReadme ? 10 : 0) +
    (repo.hasTestsOrConfig ? 10 : 0) +
    (repo.hasDeployedUrl ? 12 : 0) +
    13 * decay;
  return Math.min(TIER_CAPS.T3_ARTIFACT, Math.round(raw));
}

export function reconcileStudentSkillStates(
  profileId: string,
  evidenceRecords: EvidenceRecord[],
  catalog: SkillNode[] = SKILL_CATALOG,
  nowIso: string = new Date().toISOString()
): StudentSkillState[] {
  const grouped = new Map<string, EvidenceRecord[]>();
  for (const record of evidenceRecords) {
    if (!SKILL_MAP.has(record.skillId)) continue;
    const list = grouped.get(record.skillId) ?? [];
    list.push(record);
    grouped.set(record.skillId, list);
  }

  const states: StudentSkillState[] = [];

  for (const skill of catalog) {
    const records = grouped.get(skill.id) ?? [];
    if (records.length === 0) {
      states.push({
        profileId,
        skillId: skill.id,
        highestTier: 'T0_MISSING',
        confidence: 0,
        isClaimedUnverified: false,
        evidence: [],
        explanation:
          'No resume claim, diagnostic, or public GitHub signal observed yet. Missing signal does not mean lack of ability.',
        calculatedAt: nowIso,
        engineVersion: ENGINE_VERSION,
      });
      continue;
    }

    const t1Records = records.filter((r) => r.tier === 'T1_SELF_REPORTED');
    const t2Records = records.filter((r) => r.tier === 'T2_DIAGNOSTIC');
    const t3Records = records.filter((r) => r.tier === 'T3_ARTIFACT');

    const sT1 = t1Records.length > 0 ? Math.min(TIER_CAPS.T1_SELF_REPORTED, 20) : 0;
    const sT2 =
      t2Records.length > 0
        ? Math.min(
            TIER_CAPS.T2_DIAGNOSTIC,
            Math.max(...t2Records.map((r) => r.scoreContribution))
          )
        : 0;

    let sT3 = 0;
    if (t3Records.length > 0) {
      const distinctRepoKeys = new Set(
        t3Records.map((r) => r.referenceUrl ?? r.sourceKey)
      );
      const bestRepo = Math.max(...t3Records.map((r) => r.scoreContribution));
      const consistencyBonus = distinctRepoKeys.size >= 2 ? 8 : 0;
      sT3 = Math.min(TIER_CAPS.T3_ARTIFACT, bestRepo + consistencyBonus);
    }

    const confidence = Math.max(sT1, sT2, sT3);
    let highestTier: EvidenceTier = 'T0_MISSING';
    if (sT3 > 0 && sT3 >= sT2 && sT3 >= sT1) {
      highestTier = 'T3_ARTIFACT';
    } else if (sT2 > 0 && sT2 >= sT1) {
      highestTier = 'T2_DIAGNOSTIC';
    } else if (sT1 > 0) {
      highestTier = 'T1_SELF_REPORTED';
    }

    const isClaimedUnverified = t1Records.length > 0 && t2Records.length === 0 && t3Records.length === 0;

    let explanation = '';
    if (highestTier === 'T3_ARTIFACT') {
      explanation = `Artifact-backed (${confidence}% / cap 80%) from ${t3Records.length} non-fork public repository signal(s).`;
    } else if (highestTier === 'T2_DIAGNOSTIC') {
      explanation = `Diagnostic-checked (${confidence}% / cap 55%) via rubric-evaluated scenario.`;
    } else {
      explanation = `Claimed-only (${confidence}% / cap 25%): listed in self-reported resume, with no public GitHub artifact or diagnostic proof yet. This does not mean you lack the skill—private or offline work is not visible.`;
    }

    states.push({
      profileId,
      skillId: skill.id,
      highestTier,
      confidence,
      isClaimedUnverified,
      evidence: records,
      explanation,
      calculatedAt: nowIso,
      engineVersion: ENGINE_VERSION,
    });
  }

  return states;
}
