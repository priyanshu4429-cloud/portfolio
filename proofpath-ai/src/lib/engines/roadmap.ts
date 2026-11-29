import { createHash } from 'node:crypto';
import { ENGINE_VERSION, SKILL_CATALOG, TAXONOMY_VERSION } from '@/data/skills';
import {
  EffortHours,
  RoadmapPlan,
  RoadmapTask,
  RoadmapWeek,
  RoleProfile,
  SkillNode,
  StudentSkillState,
  TaskStatus,
} from '@/lib/types/domain';
import { analyzeDependencyGraph } from './graph';
import { computeRemainingFactor } from './matching';

interface RawTask {
  id: string;
  skillId: string;
  skillLabel: string;
  title: string;
  description: string;
  estimatedHours: number;
  proofCheckpoint: string;
  resourceUrl: string;
}

export function generateAdaptiveRoadmap(input: {
  profileId: string;
  role: RoleProfile;
  skillStates: StudentSkillState[];
  weeklyHours: number;
  completedTaskIds?: string[];
  taskStatuses?: Record<string, TaskStatus>;
  catalog?: SkillNode[];
  nowIso?: string;
}): RoadmapPlan {
  const {
    profileId,
    role,
    skillStates,
    weeklyHours,
    completedTaskIds = [],
    taskStatuses = {},
    catalog = SKILL_CATALOG,
    nowIso = new Date().toISOString(),
  } = input;

  if (weeklyHours <= 0 || weeklyHours > 40) {
    throw new Error('INVALID_INPUT: weeklyHours must be between 1 and 40');
  }

  const effectiveWeeklyHours = Number((weeklyHours * 0.8).toFixed(2));
  const graph = analyzeDependencyGraph(role, skillStates, catalog);
  const nodeMap = new Map(graph.nodes.map((n) => [n.skillId, n]));
  const skillMap = new Map(catalog.map((s) => [s.id, s]));

  // Collect unsatisfied nodes in topological order
  const unsatisfiedOrdered = graph.topologicalOrder
    .map((id) => nodeMap.get(id)!)
    .filter((n) => n && n.status !== 'satisfied');

  // Sort within topological levels: prioritize higher role weight + outer fringe + downstream unlocks
  // while strictly preserving prerequisite order (every prereq appears before dependent).
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  const unsatisfiedSet = new Set(unsatisfiedOrdered.map((n) => n.skillId));

  for (const node of unsatisfiedOrdered) {
    const unmetPrereqs = node.prerequisites.filter((p) => unsatisfiedSet.has(p.skillId));
    inDegree.set(node.skillId, unmetPrereqs.length);
    for (const p of unmetPrereqs) {
      const list = adj.get(p.skillId) ?? [];
      list.push(node.skillId);
      adj.set(p.skillId, list);
    }
  }

  const readyQueue = unsatisfiedOrdered
    .filter((n) => (inDegree.get(n.skillId) ?? 0) === 0)
    .sort((a, b) => b.outerFringeRankScore - a.outerFringeRankScore || a.skillId.localeCompare(b.skillId));

  const scheduledOrder: typeof unsatisfiedOrdered = [];
  while (readyQueue.length > 0) {
    const current = readyQueue.shift()!;
    scheduledOrder.push(current);
    for (const nextId of adj.get(current.skillId) ?? []) {
      const nextDeg = (inDegree.get(nextId) ?? 0) - 1;
      inDegree.set(nextId, nextDeg);
      if (nextDeg === 0) {
        const nextNode = nodeMap.get(nextId)!;
        readyQueue.push(nextNode);
        readyQueue.sort(
          (a, b) => b.outerFringeRankScore - a.outerFringeRankScore || a.skillId.localeCompare(b.skillId)
        );
      }
    }
  }

  let totalMin = 0;
  let totalTypical = 0;
  let totalMax = 0;

  const rawTasks: RawTask[] = [];
  for (const node of scheduledOrder) {
    const skill = skillMap.get(node.skillId)!;
    const factor = computeRemainingFactor(node.confidence, node.targetConfidence);
    const minH = Math.max(1, Math.round(skill.effortHours.min * factor));
    const typH = Math.max(1, Math.round(skill.effortHours.typical * factor));
    const maxH = Math.max(1, Math.round(skill.effortHours.max * factor));

    totalMin += minH;
    totalTypical += typH;
    totalMax += maxH;

    // Split oversized tasks so every single task fits within effectiveWeeklyHours
    if (typH <= effectiveWeeklyHours) {
      rawTasks.push({
        id: `task-${role.id}-${node.skillId}-1`,
        skillId: node.skillId,
        skillLabel: node.label,
        title: node.isClaimedUnverified
          ? `Verify ${node.label} (Claimed-Only → Proof)`
          : `Build & Verify ${node.label}`,
        description: skill.description,
        estimatedHours: typH,
        proofCheckpoint: `Publish a non-fork GitHub module or pass the ${node.label} diagnostic rubric with documented README & tests.`,
        resourceUrl: skill.curatedDocsUrl,
      });
    } else {
      const parts = Math.ceil(typH / effectiveWeeklyHours);
      let remaining = typH;
      for (let i = 1; i <= parts; i++) {
        const chunk = i === parts ? remaining : Math.min(remaining, Math.floor(effectiveWeeklyHours));
        remaining = Number((remaining - chunk).toFixed(2));
        rawTasks.push({
          id: `task-${role.id}-${node.skillId}-${i}`,
          skillId: node.skillId,
          skillLabel: node.label,
          title: `${node.label} — Milestone ${i}/${parts}`,
          description:
            i === 1
              ? `Core concepts & guided setup: ${skill.description}`
              : `Applied implementation & proof verification for ${node.label}.`,
          estimatedHours: chunk,
          proofCheckpoint:
            i === parts
              ? `Push final ${node.label} artifact with README + tests to a non-fork public repo or pass diagnostic.`
              : `Complete Milestone ${i} exercises and commit reproducible notes/code.`,
          resourceUrl: skill.curatedDocsUrl,
        });
      }
    }
  }

  // Deterministic sequential/first-fit bin-packing preserving topological order
  const weeks: RoadmapWeek[] = [];
  let currentWeekTasks: RoadmapTask[] = [];
  let currentHours = 0;

  const flushWeek = () => {
    if (currentWeekTasks.length === 0) return;
    const weekNum = weeks.length + 1;
    weeks.push({
      id: `week-${role.id}-${weekNum}`,
      weekNumber: weekNum,
      allocatedHours: Number(currentHours.toFixed(2)),
      availableBudgetHours: effectiveWeeklyHours,
      focusSkills: Array.from(new Set(currentWeekTasks.map((t) => t.skillId))),
      tasks: currentWeekTasks,
    });
    currentWeekTasks = [];
    currentHours = 0;
  };

  for (const rt of rawTasks) {
    const status: TaskStatus = completedTaskIds.includes(rt.id)
      ? 'completed'
      : taskStatuses[rt.id] ?? 'todo';

    const task: RoadmapTask = {
      ...rt,
      status,
      completedAt: status === 'completed' ? nowIso : undefined,
    };

    if (currentHours + task.estimatedHours > effectiveWeeklyHours + 1e-9) {
      flushWeek();
    }
    currentWeekTasks.push(task);
    currentHours += task.estimatedHours;
  }
  flushWeek();

  const totalAllocatedHours = Number(
    weeks.reduce((sum, w) => sum + w.allocatedHours, 0).toFixed(2)
  );

  const effortRange: EffortHours = {
    min: totalMin,
    typical: totalTypical,
    max: totalMax,
  };

  const weekRange: EffortHours = {
    min: effectiveWeeklyHours > 0 ? Math.ceil(totalMin / effectiveWeeklyHours) : 0,
    typical: effectiveWeeklyHours > 0 ? Math.ceil(totalTypical / effectiveWeeklyHours) : 0,
    max: effectiveWeeklyHours > 0 ? Math.ceil(totalMax / effectiveWeeklyHours) : 0,
  };

  const inputHash = createHash('sha256')
    .update(
      JSON.stringify({
        roleId: role.id,
        weeklyHours,
        states: skillStates.map((s) => [s.skillId, s.confidence, s.highestTier]),
        completedTaskIds,
      })
    )
    .digest('hex')
    .slice(0, 16);

  return {
    id: `roadmap-${role.id}-${inputHash}`,
    profileId,
    roleId: role.id,
    weeklyHours,
    effectiveWeeklyHours,
    totalAllocatedHours,
    totalWeeks: weeks.length,
    effortRange,
    weekRange,
    weeks,
    inputHash,
    engineVersion: ENGINE_VERSION,
    taxonomyVersion: TAXONOMY_VERSION,
    createdAt: nowIso,
  };
}
