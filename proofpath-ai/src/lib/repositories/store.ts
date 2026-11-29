import {
  DEMO_GITHUB_FIXTURE_REPOS,
  DEMO_PROFILE,
  DEMO_PROFILE_ID,
  DEMO_RESUME_TEXT,
  SECONDARY_TEST_PROFILE_ID,
} from '@/data/fixtures';
import { ROLE_MAP } from '@/data/roles';
import { AiLogEntry } from '@/lib/ai/orchestrator';
import { reconcileStudentSkillStates } from '@/lib/engines/confidence';
import {
  buildResumeEvidenceRecords,
  extractEvidenceFromGitHubRepos,
} from '@/lib/engines/evidence';
import { generateAdaptiveRoadmap } from '@/lib/engines/roadmap';
import {
  DiagnosticSubmissionResult,
  EvidenceRecord,
  GitHubConnectionState,
  ProgressEvent,
  RoadmapPlan,
  StudentProfile,
  StudentSkillState,
  TaskStatus,
} from '@/lib/types/domain';

export interface ProfileAggregate {
  profile: StudentProfile;
  resumeText: string;
  githubConnection: GitHubConnectionState | null;
  evidenceRecords: EvidenceRecord[];
  skillStates: StudentSkillState[];
  roadmap: RoadmapPlan | null;
  diagnosticSubmissions: DiagnosticSubmissionResult[];
  progressEvents: ProgressEvent[];
  idempotencyCache: Map<string, unknown>;
}

interface GlobalStore {
  profiles: Map<string, ProfileAggregate>;
  aiLogs: AiLogEntry[];
}

declare global {
  var __proofpathStore: GlobalStore | undefined;
}

function buildDemoAggregate(): ProfileAggregate {
  const resumeRecords = buildResumeEvidenceRecords(
    DEMO_PROFILE_ID,
    DEMO_RESUME_TEXT,
    DEMO_PROFILE.updatedAt
  );
  const { records: ghRecords, excludedForks } = extractEvidenceFromGitHubRepos(
    DEMO_PROFILE_ID,
    DEMO_GITHUB_FIXTURE_REPOS.repos
  );

  const evidenceRecords = [...resumeRecords, ...ghRecords];
  const skillStates = reconcileStudentSkillStates(DEMO_PROFILE_ID, evidenceRecords);
  const role = ROLE_MAP.get(DEMO_PROFILE.targetRoleId)!;
  const roadmap = generateAdaptiveRoadmap({
    profileId: DEMO_PROFILE_ID,
    role,
    skillStates,
    weeklyHours: DEMO_PROFILE.weeklyHours,
  });

  return {
    profile: { ...DEMO_PROFILE },
    resumeText: DEMO_RESUME_TEXT,
    githubConnection: {
      username: DEMO_GITHUB_FIXTURE_REPOS.username,
      status: 'active',
      lastSyncedAt: DEMO_PROFILE.updatedAt,
      excludedForksCount: excludedForks.length,
      excludedForks: excludedForks.map((f) => ({
        fullName: f.fullName,
        htmlUrl: f.htmlUrl,
      })),
      snapshots: DEMO_GITHUB_FIXTURE_REPOS.repos,
    },
    evidenceRecords,
    skillStates,
    roadmap,
    diagnosticSubmissions: [],
    progressEvents: [],
    idempotencyCache: new Map(),
  };
}

function buildSecondaryTestAggregate(): ProfileAggregate {
  const profile: StudentProfile = {
    id: SECONDARY_TEST_PROFILE_ID,
    displayName: 'Maya Nair',
    educationLevel: 'B.Sc Computer Science',
    fieldOfStudy: 'Software Engineering',
    targetRoleId: 'backend_engineer',
    interests: ['Backend Systems'],
    weeklyHours: 12,
    onboardingCompleted: true,
    isDemo: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const skillStates = reconcileStudentSkillStates(SECONDARY_TEST_PROFILE_ID, []);
  return {
    profile,
    resumeText: '',
    githubConnection: null,
    evidenceRecords: [],
    skillStates,
    roadmap: null,
    diagnosticSubmissions: [],
    progressEvents: [],
    idempotencyCache: new Map(),
  };
}

function getStore(): GlobalStore {
  if (!globalThis.__proofpathStore) {
    const profiles = new Map<string, ProfileAggregate>();
    profiles.set(DEMO_PROFILE_ID, buildDemoAggregate());
    profiles.set(SECONDARY_TEST_PROFILE_ID, buildSecondaryTestAggregate());
    globalThis.__proofpathStore = {
      profiles,
      aiLogs: [],
    };
  }
  return globalThis.__proofpathStore;
}

export function getOwnedAggregate(
  sessionProfileId: string,
  requestedProfileId?: string
): ProfileAggregate {
  if (requestedProfileId && requestedProfileId !== sessionProfileId) {
    throw new Error('FORBIDDEN: Access denied for requested profile.');
  }
  const store = getStore();
  const agg = store.profiles.get(sessionProfileId);
  if (!agg) {
    throw new Error('NOT_FOUND: Student profile not found.');
  }
  return agg;
}

export function setCachedAggregate(profileId: string, agg: ProfileAggregate): void {
  const store = getStore();
  store.profiles.set(profileId, agg);
}

export function createOrUpdateProfileAggregate(
  profileId: string,
  input: Partial<StudentProfile> & { displayName: string }
): ProfileAggregate {
  const store = getStore();
  const existing = store.profiles.get(profileId);
  const now = new Date().toISOString();

  if (existing) {
    existing.profile = {
      ...existing.profile,
      ...input,
      id: profileId,
      updatedAt: now,
    };
    return existing;
  }

  const profile: StudentProfile = {
    id: profileId,
    displayName: input.displayName,
    educationLevel: input.educationLevel,
    fieldOfStudy: input.fieldOfStudy,
    githubUsername: input.githubUsername,
    targetRoleId: input.targetRoleId || 'fullstack_ai_engineer',
    interests: input.interests ?? [],
    weeklyHours: input.weeklyHours ?? 10,
    targetTimelineWeeks: input.targetTimelineWeeks,
    onboardingCompleted: true,
    createdAt: now,
    updatedAt: now,
  };

  const agg: ProfileAggregate = {
    profile,
    resumeText: '',
    githubConnection: null,
    evidenceRecords: [],
    skillStates: reconcileStudentSkillStates(profileId, []),
    roadmap: null,
    diagnosticSubmissions: [],
    progressEvents: [],
    idempotencyCache: new Map(),
  };
  store.profiles.set(profileId, agg);
  return agg;
}

export function resetDemoAggregate(): ProfileAggregate {
  const store = getStore();
  const fresh = buildDemoAggregate();
  store.profiles.set(DEMO_PROFILE_ID, fresh);
  return fresh;
}

export function deleteOwnedAggregate(sessionProfileId: string): void {
  const store = getStore();
  if (!store.profiles.has(sessionProfileId)) {
    throw new Error('NOT_FOUND: Profile does not exist.');
  }
  store.profiles.delete(sessionProfileId);
}

export function upsertEvidenceRecords(
  agg: ProfileAggregate,
  newRecords: EvidenceRecord[]
): void {
  const bySourceKey = new Map<string, EvidenceRecord>();
  for (const r of agg.evidenceRecords) {
    bySourceKey.set(r.sourceKey, r);
  }
  for (const r of newRecords) {
    bySourceKey.set(r.sourceKey, r);
  }
  agg.evidenceRecords = Array.from(bySourceKey.values());
  agg.skillStates = reconcileStudentSkillStates(agg.profile.id, agg.evidenceRecords);
}

export function replaceResumeEvidence(
  agg: ProfileAggregate,
  resumeText: string,
  newT1Records: EvidenceRecord[]
): void {
  agg.resumeText = resumeText;
  const nonResume = agg.evidenceRecords.filter((r) => r.source !== 'resume_text');
  agg.evidenceRecords = [...nonResume, ...newT1Records];
  agg.skillStates = reconcileStudentSkillStates(agg.profile.id, agg.evidenceRecords);
}

export function updateTaskStatusInRoadmap(
  agg: ProfileAggregate,
  taskId: string,
  status: TaskStatus
): boolean {
  if (!agg.roadmap) return false;
  let found = false;
  const now = new Date().toISOString();
  for (const week of agg.roadmap.weeks) {
    for (const task of week.tasks) {
      if (task.id === taskId) {
        task.status = status;
        task.completedAt = status === 'completed' ? now : undefined;
        found = true;
      }
    }
  }
  return found;
}

export function checkIdempotency<T>(
  agg: ProfileAggregate,
  key: string | null
): T | undefined {
  if (!key) return undefined;
  return agg.idempotencyCache.get(key) as T | undefined;
}

export function saveIdempotency(
  agg: ProfileAggregate,
  key: string | null,
  result: unknown
): void {
  if (!key) return;
  agg.idempotencyCache.set(key, result);
}

export function appendAiLog(entry: AiLogEntry): void {
  const store = getStore();
  store.aiLogs.push(entry);
  if (store.aiLogs.length > 200) {
    store.aiLogs.shift();
  }
}
