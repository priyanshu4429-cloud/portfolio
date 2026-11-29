import { randomUUID } from 'node:crypto';
import { DIAGNOSTIC_MAP } from '@/data/diagnostics';
import { ROLE_CATALOG, ROLE_MAP } from '@/data/roles';
import { ENGINE_VERSION, LIMITATION_DISCLOSURE, SKILL_CATALOG, TAXONOMY_VERSION } from '@/data/skills';
import {
  appendAiLog,
  checkIdempotency,
  createOrUpdateProfileAggregate,
  getOwnedAggregate,
  ProfileAggregate,
  replaceResumeEvidence,
  saveIdempotency,
  setCachedAggregate,
  updateTaskStatusInRoadmap,
  upsertEvidenceRecords,
} from '@/lib/repositories/store';
import {
  hydrateAggregateFromSupabase,
  syncEvidenceAndStatesToSupabase,
  syncProfileToSupabase,
  syncRoadmapToSupabase,
} from '@/lib/repositories/supabaseStore';
import { isSupabaseConfigured } from '@/lib/repositories/supabaseClient';
import {
  explainCareerMatch,
  generateProjectBlueprint,
  suggestCanonicalSkills,
} from '@/lib/ai/orchestrator';
import {
  buildResumeEvidenceRecords,
  extractEvidenceFromGitHubRepos,
} from '@/lib/engines/evidence';
import { analyzeDependencyGraph } from '@/lib/engines/graph';
import { evaluateCareerMatches } from '@/lib/engines/matching';
import { gradeDiagnosticSubmission } from '@/lib/engines/progress';
import { generateAdaptiveRoadmap } from '@/lib/engines/roadmap';
import { simulateCareerTwin } from '@/lib/engines/twin';
import {
  analyzePublicGitHubUser,
  auditPublicGitHubRepo,
} from '@/lib/integrations/github';
import { processPastedResumeText } from '@/lib/integrations/resume';
import {
  CareerMatchResult,
  CareerSimulationResult,
  DiagnosticSubmissionResult,
  ExportedPassport,
  GraphAnalysis,
  ProgressEventType,
  ProjectBlueprint,
  RoadmapPlan,
  TaskStatus,
} from '@/lib/types/domain';

export async function ensureHydratedAggregate(profileId: string): Promise<ProfileAggregate> {
  try {
    return getOwnedAggregate(profileId);
  } catch (err) {
    if (isSupabaseConfigured()) {
      const hydrated = await hydrateAggregateFromSupabase(profileId);
      if (hydrated) {
        setCachedAggregate(profileId, hydrated);
        return hydrated;
      }
    }
    throw err;
  }
}

export function getPassportBundle(profileId: string) {
  const agg = getOwnedAggregate(profileId);
  const matches = evaluateCareerMatches(agg.skillStates);
  const selectedRole =
    ROLE_MAP.get(agg.profile.targetRoleId) ?? ROLE_CATALOG[0];
  const graph = analyzeDependencyGraph(selectedRole, agg.skillStates);

  return {
    profile: agg.profile,
    resumeText: agg.resumeText,
    githubConnection: agg.githubConnection,
    skillStates: agg.skillStates,
    evidenceRecords: agg.evidenceRecords,
    careerMatches: matches,
    selectedRoleMatch:
      matches.find((m) => m.roleId === selectedRole.id) ?? matches[0],
    graph,
    roadmap: agg.roadmap,
    diagnosticSubmissions: agg.diagnosticSubmissions,
    progressEvents: agg.progressEvents,
    limitationDisclosure: LIMITATION_DISCLOSURE,
  };
}

export async function updateProfileAndPreferences(
  profileId: string,
  input: {
    displayName: string;
    educationLevel?: string;
    fieldOfStudy?: string;
    githubUsername?: string;
    targetRoleId?: string;
    interests?: string[];
    weeklyHours?: number;
  }
) {
  const agg = createOrUpdateProfileAggregate(profileId, input);
  const role = ROLE_MAP.get(agg.profile.targetRoleId) ?? ROLE_CATALOG[0];
  agg.roadmap = generateAdaptiveRoadmap({
    profileId,
    role,
    skillStates: agg.skillStates,
    weeklyHours: agg.profile.weeklyHours,
  });
  await syncProfileToSupabase(agg);
  await syncRoadmapToSupabase(agg);
  return agg.profile;
}

export async function ingestResumeText(
  profileId: string,
  rawText: string,
  idempotencyKey: string | null
) {
  const agg = getOwnedAggregate(profileId);
  const cached = checkIdempotency<{
    extractedCount: number;
    skillStates: ProfileAggregate['skillStates'];
    evidenceRecords: ProfileAggregate['evidenceRecords'];
  }>(agg, idempotencyKey);
  if (cached) return cached;

  const processed = processPastedResumeText(rawText);
  const { suggestedSkillIds, log } = await suggestCanonicalSkills(
    processed.extractedText,
    SKILL_CATALOG.map((s) => s.id)
  );
  appendAiLog(log);

  const t1Records = buildResumeEvidenceRecords(
    profileId,
    processed.extractedText,
    new Date().toISOString(),
    suggestedSkillIds
  );

  replaceResumeEvidence(agg, processed.extractedText, t1Records);

  const role = ROLE_MAP.get(agg.profile.targetRoleId) ?? ROLE_CATALOG[0];
  agg.roadmap = generateAdaptiveRoadmap({
    profileId,
    role,
    skillStates: agg.skillStates,
    weeklyHours: agg.profile.weeklyHours,
  });

  const result = {
    extractedCount: t1Records.length,
    skillStates: agg.skillStates,
    evidenceRecords: agg.evidenceRecords,
  };
  await syncEvidenceAndStatesToSupabase(agg);
  await syncRoadmapToSupabase(agg);
  saveIdempotency(agg, idempotencyKey, result);
  return result;
}

export async function analyzeGitHubProfile(
  profileId: string,
  username: string,
  idempotencyKey: string | null
) {
  const agg = getOwnedAggregate(profileId);
  const cached = checkIdempotency<ReturnType<typeof getPassportBundle> & { source: string; warning?: string }>(
    agg,
    idempotencyKey
  );
  if (cached) return cached;

  const ghResult = await analyzePublicGitHubUser(username);
  const { records, nonForkSnapshots, excludedForks } = extractEvidenceFromGitHubRepos(
    profileId,
    ghResult.repos
  );

  // Replace previous github_repo records for clean reconciliation
  agg.evidenceRecords = agg.evidenceRecords.filter(
    (r) => r.source !== 'github_repo'
  );
  upsertEvidenceRecords(agg, records);

  agg.profile.githubUsername = username;
  agg.githubConnection = {
    username,
    status: 'active',
    lastSyncedAt: new Date().toISOString(),
    excludedForksCount: ghResult.excludedForks.length + excludedForks.length,
    excludedForks: ghResult.excludedForks,
    snapshots: nonForkSnapshots,
  };

  const role = ROLE_MAP.get(agg.profile.targetRoleId) ?? ROLE_CATALOG[0];
  agg.roadmap = generateAdaptiveRoadmap({
    profileId,
    role,
    skillStates: agg.skillStates,
    weeklyHours: agg.profile.weeklyHours,
  });

  const bundle = {
    ...getPassportBundle(profileId),
    source: ghResult.source,
    warning: ghResult.warning,
  };
  await syncEvidenceAndStatesToSupabase(agg);
  await syncRoadmapToSupabase(agg);
  saveIdempotency(agg, idempotencyKey, bundle);
  return bundle;
}

export async function recommendCareers(
  profileId: string
): Promise<CareerMatchResult[]> {
  const agg = getOwnedAggregate(profileId);
  const matches = evaluateCareerMatches(agg.skillStates);
  const top = matches[0];
  if (top) {
    const { rationale, log } = await explainCareerMatch({
      roleTitle: top.title,
      currentReadiness: top.currentReadiness,
      verifiedOnlyReadiness: top.verifiedOnlyReadiness,
      claimInflationGap: top.claimInflationGap,
      topGaps: top.criticalGaps.map((g) => g.label),
    });
    appendAiLog(log);
    top.rationale = rationale;
  }
  return matches;
}

export function getRoleDependencyGraph(
  profileId: string,
  roleId: string
): GraphAnalysis {
  const agg = getOwnedAggregate(profileId);
  const role = ROLE_MAP.get(roleId);
  if (!role) {
    throw new Error(`NOT_FOUND: Role "${roleId}" does not exist.`);
  }
  return analyzeDependencyGraph(role, agg.skillStates);
}

export function recalculateRoadmap(
  profileId: string,
  input: { roleId: string; weeklyHours: number; completedTaskIds?: string[] }
): RoadmapPlan {
  const agg = getOwnedAggregate(profileId);
  const role = ROLE_MAP.get(input.roleId);
  if (!role) {
    throw new Error(`NOT_FOUND: Role "${input.roleId}" does not exist.`);
  }
  agg.profile.targetRoleId = role.id;
  agg.profile.weeklyHours = input.weeklyHours;

  const roadmap = generateAdaptiveRoadmap({
    profileId,
    role,
    skillStates: agg.skillStates,
    weeklyHours: input.weeklyHours,
    completedTaskIds: input.completedTaskIds,
  });
  agg.roadmap = roadmap;
  void syncRoadmapToSupabase(agg);
  return roadmap;
}

export function recordTaskProgress(
  profileId: string,
  input: {
    taskId?: string;
    status?: TaskStatus;
    eventType: ProgressEventType;
    payload?: Record<string, unknown>;
    idempotencyKey: string;
  }
) {
  const agg = getOwnedAggregate(profileId);
  const cached = checkIdempotency<{ roadmap: RoadmapPlan | null }>(
    agg,
    input.idempotencyKey
  );
  if (cached) return cached;

  // Append-first immutable progress event
  const event = {
    id: randomUUID(),
    profileId,
    roadmapTaskId: input.taskId,
    eventType: input.eventType,
    payload: input.payload ?? {},
    idempotencyKey: input.idempotencyKey,
    createdAt: new Date().toISOString(),
  };
  agg.progressEvents.unshift(event);

  if (input.taskId && input.status) {
    updateTaskStatusInRoadmap(agg, input.taskId, input.status);
  }

  const result = { event, roadmap: agg.roadmap };
  saveIdempotency(agg, input.idempotencyKey, result);
  return result;
}

export function runCareerSimulation(
  profileId: string,
  input: {
    weeklyHours: number;
    hypotheticalSkillIds: string[];
    roleIds?: string[];
  }
): CareerSimulationResult {
  const agg = getOwnedAggregate(profileId);
  return simulateCareerTwin({
    skillStates: agg.skillStates,
    weeklyHours: input.weeklyHours,
    hypotheticalSkillIds: input.hypotheticalSkillIds,
    roleIds: input.roleIds,
  });
}

export function submitDiagnostic(
  profileId: string,
  assessmentId: string,
  answers: { criterionId: string; response: string }[],
  idempotencyKey: string | null
) {
  const agg = getOwnedAggregate(profileId);
  const cached = checkIdempotency<{
    submission: DiagnosticSubmissionResult;
    skillStates: ProfileAggregate['skillStates'];
  }>(agg, idempotencyKey);
  if (cached) return cached;

  const assessment = DIAGNOSTIC_MAP.get(assessmentId);
  if (!assessment) {
    throw new Error(`NOT_FOUND: Diagnostic "${assessmentId}" not found.`);
  }

  const submissionId = randomUUID();
  const { result, evidenceRecord } = gradeDiagnosticSubmission({
    submissionId,
    profileId,
    assessment,
    answers,
  });

  agg.diagnosticSubmissions.unshift(result);
  if (evidenceRecord) {
    upsertEvidenceRecords(agg, [evidenceRecord]);
  }

  agg.progressEvents.unshift({
    id: randomUUID(),
    profileId,
    eventType: 'reassessment',
    payload: {
      assessmentId,
      skillId: assessment.skillId,
      resultingScore: result.resultingScore,
    },
    idempotencyKey: idempotencyKey || `diag-${submissionId}`,
    createdAt: new Date().toISOString(),
  });

  const role = ROLE_MAP.get(agg.profile.targetRoleId) ?? ROLE_CATALOG[0];
  agg.roadmap = generateAdaptiveRoadmap({
    profileId,
    role,
    skillStates: agg.skillStates,
    weeklyHours: agg.profile.weeklyHours,
  });

  const response = {
    submission: result,
    skillStates: agg.skillStates,
    evidenceRecords: agg.evidenceRecords,
  };
  saveIdempotency(agg, idempotencyKey, response);
  return response;
}

export async function createGapBlueprint(
  profileId: string,
  input: { roleId?: string; skillIds?: string[] }
): Promise<ProjectBlueprint> {
  const agg = getOwnedAggregate(profileId);
  const role = ROLE_MAP.get(input.roleId || agg.profile.targetRoleId) ?? ROLE_CATALOG[0];
  const matches = evaluateCareerMatches(agg.skillStates, [role]);
  const topGaps = matches[0]?.criticalGaps.slice(0, 2).map((g) => g.skillId) ?? [];
  const targetSkillIds = input.skillIds?.length ? input.skillIds : topGaps;

  const { blueprint, log } = await generateProjectBlueprint({
    roleId: role.id,
    roleTitle: role.title,
    skillIds: targetSkillIds.length > 0 ? targetSkillIds : ['docker', 'rest_apis'],
  });
  appendAiLog(log);
  return blueprint;
}

export async function auditRepositoryProof(
  profileId: string,
  repositoryUrl: string,
  idempotencyKey: string | null
) {
  const agg = getOwnedAggregate(profileId);
  const cached = checkIdempotency<{
    auditedRepoUrl: string;
    recordsAdded: number;
    skillStates: ProfileAggregate['skillStates'];
  }>(agg, idempotencyKey);
  if (cached) return cached;

  const { snapshot, source } = await auditPublicGitHubRepo(repositoryUrl);
  const { records } = extractEvidenceFromGitHubRepos(profileId, [snapshot]);
  upsertEvidenceRecords(agg, records);

  agg.progressEvents.unshift({
    id: randomUUID(),
    profileId,
    eventType: 'proof_submitted',
    payload: { repositoryUrl: snapshot.htmlUrl, recordsAdded: records.length, source },
    idempotencyKey: idempotencyKey || `audit-${snapshot.contentHash}`,
    createdAt: new Date().toISOString(),
  });

  const role = ROLE_MAP.get(agg.profile.targetRoleId) ?? ROLE_CATALOG[0];
  agg.roadmap = generateAdaptiveRoadmap({
    profileId,
    role,
    skillStates: agg.skillStates,
    weeklyHours: agg.profile.weeklyHours,
  });

  const response = {
    auditedRepoUrl: snapshot.htmlUrl,
    recordsAdded: records.length,
    skillStates: agg.skillStates,
    evidenceRecords: agg.evidenceRecords,
  };
  saveIdempotency(agg, idempotencyKey, response);
  return response;
}

export function exportStudentPassport(profileId: string): ExportedPassport {
  const agg = getOwnedAggregate(profileId);
  const careerMatches = evaluateCareerMatches(agg.skillStates);
  return {
    exportVersion: '2.0.0',
    exportedAt: new Date().toISOString(),
    taxonomyVersion: TAXONOMY_VERSION,
    engineVersion: ENGINE_VERSION,
    limitationDisclosure: LIMITATION_DISCLOSURE,
    profile: agg.profile,
    skillStates: agg.skillStates,
    evidenceRecords: agg.evidenceRecords,
    careerMatches,
  };
}
