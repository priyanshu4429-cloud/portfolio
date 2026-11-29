import { SKILL_CATALOG } from '@/data/skills';
import {
  GraphAnalysis,
  GraphEdgeView,
  GraphNodeStatus,
  GraphNodeView,
  RoleProfile,
  SkillNode,
  StudentSkillState,
} from '@/lib/types/domain';

export interface DagValidationResult {
  isValid: boolean;
  topologicalOrder: string[];
  errors: string[];
}

export function validateSkillDag(catalog: SkillNode[] = SKILL_CATALOG): DagValidationResult {
  const errors: string[] = [];
  const nodeMap = new Map<string, SkillNode>();

  for (const skill of catalog) {
    if (nodeMap.has(skill.id)) {
      errors.push(`Duplicate skill ID: ${skill.id}`);
    }
    if (!skill.effortHours || skill.effortHours.typical <= 0) {
      errors.push(`Missing valid effortHours for ${skill.id}`);
    }
    if (!skill.curatedDocsUrl || !skill.curatedDocsUrl.startsWith('http')) {
      errors.push(`Missing valid curatedDocsUrl for ${skill.id}`);
    }
    nodeMap.set(skill.id, skill);
  }

  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();
  const seenEdges = new Set<string>();

  for (const skill of catalog) {
    inDegree.set(skill.id, 0);
    adjacency.set(skill.id, []);
  }

  for (const skill of catalog) {
    for (const prereq of skill.prerequisites) {
      if (prereq.skillId === skill.id) {
        errors.push(`Self-edge detected on ${skill.id}`);
        continue;
      }
      if (!nodeMap.has(prereq.skillId)) {
        errors.push(`Unknown prerequisite ID ${prereq.skillId} on ${skill.id}`);
        continue;
      }
      const edgeKey = `${prereq.skillId}->${skill.id}`;
      if (seenEdges.has(edgeKey)) {
        errors.push(`Duplicate edge ${edgeKey}`);
        continue;
      }
      seenEdges.add(edgeKey);
      adjacency.get(prereq.skillId)!.push(skill.id);
      inDegree.set(skill.id, (inDegree.get(skill.id) ?? 0) + 1);
    }
  }

  // Kahn's algorithm for cycle detection and topological ordering
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }
  queue.sort();

  const topologicalOrder: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    topologicalOrder.push(current);
    const neighbors = (adjacency.get(current) ?? []).slice().sort();
    for (const next of neighbors) {
      const updated = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, updated);
      if (updated === 0) {
        queue.push(next);
        queue.sort();
      }
    }
  }

  if (topologicalOrder.length !== catalog.length) {
    errors.push('GRAPH_INVALID: Cycle detected in skill prerequisite graph');
  }

  return {
    isValid: errors.length === 0,
    topologicalOrder,
    errors,
  };
}

export function analyzeDependencyGraph(
  role: RoleProfile,
  skillStates: StudentSkillState[],
  catalog: SkillNode[] = SKILL_CATALOG
): GraphAnalysis {
  const validation = validateSkillDag(catalog);
  if (!validation.isValid) {
    throw new Error(`GRAPH_INVALID: ${validation.errors.join('; ')}`);
  }

  const stateMap = new Map(skillStates.map((s) => [s.skillId, s]));
  const reqMap = new Map(role.requirements.map((r) => [r.skillId, r]));
  const skillMap = new Map(catalog.map((s) => [s.id, s]));

  // Include all role requirements + all their transitive prerequisites
  const includedIds = new Set<string>();
  const stack = role.requirements.map((r) => r.skillId);
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (includedIds.has(id)) continue;
    includedIds.add(id);
    const skill = skillMap.get(id);
    if (skill) {
      for (const p of skill.prerequisites) {
        stack.push(p.skillId);
      }
    }
  }

  const downstreamMap = new Map<string, string[]>();
  const edges: GraphEdgeView[] = [];
  for (const id of includedIds) {
    downstreamMap.set(id, []);
  }
  for (const id of includedIds) {
    const skill = skillMap.get(id);
    if (!skill) continue;
    for (const prereq of skill.prerequisites) {
      if (includedIds.has(prereq.skillId)) {
        downstreamMap.get(prereq.skillId)!.push(id);
        edges.push({
          from: prereq.skillId,
          to: id,
          rationale: prereq.rationale,
        });
      }
    }
  }

  const isSkillSatisfied = (skillId: string): boolean => {
    const conf = stateMap.get(skillId)?.confidence ?? 0;
    const req = reqMap.get(skillId);
    const target = req?.targetConfidence ?? 50;
    return conf >= target;
  };

  const nodes: GraphNodeView[] = [];
  let satisfiedCount = 0;
  let blockedCount = 0;
  let claimedOnlyCount = 0;

  for (const id of validation.topologicalOrder) {
    if (!includedIds.has(id)) continue;
    const skill = skillMap.get(id)!;
    const state = stateMap.get(id);
    const req = reqMap.get(id);
    const targetConfidence = req?.targetConfidence ?? 50;
    const confidence = state?.confidence ?? 0;
    const highestTier = state?.highestTier ?? 'T0_MISSING';
    const isClaimedUnverified = state?.isClaimedUnverified ?? false;

    const prereqViews = skill.prerequisites.map((p) => ({
      skillId: p.skillId,
      label: skillMap.get(p.skillId)?.label ?? p.skillId,
      rationale: p.rationale,
      satisfied: isSkillSatisfied(p.skillId),
    }));

    const allPrereqsSatisfied = prereqViews.every((p) => p.satisfied);
    const satisfied = confidence >= targetConfidence;

    let status: GraphNodeStatus;
    if (satisfied) {
      status = 'satisfied';
      satisfiedCount += 1;
    } else if (allPrereqsSatisfied) {
      status = 'outer_fringe';
    } else {
      status = 'blocked';
      blockedCount += 1;
    }

    if (isClaimedUnverified && !satisfied) {
      claimedOnlyCount += 1;
    }

    const roleWeight = req?.weight ?? 1;
    const downstreamSkillIds = downstreamMap.get(id) ?? [];
    const outerFringeRankScore = roleWeight * 2 + downstreamSkillIds.length;

    nodes.push({
      skillId: id,
      label: skill.label,
      domain: skill.domain,
      description: skill.description,
      curatedDocsUrl: skill.curatedDocsUrl,
      status,
      isClaimedUnverified,
      highestTier,
      confidence,
      targetConfidence,
      isRoleRequired: Boolean(req),
      roleWeight,
      downstreamUnlockCount: downstreamSkillIds.length,
      outerFringeRankScore,
      prerequisites: prereqViews,
      downstreamSkillIds,
      effortHours: skill.effortHours,
      explanation:
        state?.explanation ??
        'No evidence observed yet. Check prerequisites and curated proof tasks.',
    });
  }

  const outerFringeTop = nodes
    .filter((n) => n.status === 'outer_fringe')
    .sort((a, b) => b.outerFringeRankScore - a.outerFringeRankScore)
    .slice(0, 4);

  return {
    roleId: role.id,
    isValid: true,
    topologicalOrder: validation.topologicalOrder.filter((id) => includedIds.has(id)),
    nodes,
    edges,
    outerFringeTop,
    satisfiedCount,
    blockedCount,
    claimedOnlyCount,
  };
}
