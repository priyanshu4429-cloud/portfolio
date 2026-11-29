export type EvidenceTier =
  | 'T0_MISSING'
  | 'T1_SELF_REPORTED'
  | 'T2_DIAGNOSTIC'
  | 'T3_ARTIFACT';

export type SkillDomain =
  | 'frontend'
  | 'backend'
  | 'ai_ml'
  | 'devops'
  | 'cs_core';

export type EvidenceSource =
  | 'resume_text'
  | 'self_checklist'
  | 'diagnostic_rubric'
  | 'github_repo'
  | 'deployed_artifact';

export type VerificationMethod =
  | 'self_declared'
  | 'deterministic_api'
  | 'rubric_eval';

export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'skipped';

export type ProgressEventType =
  | 'task_started'
  | 'task_completed'
  | 'task_skipped'
  | 'proof_submitted'
  | 'reassessment';

export interface EffortHours {
  min: number;
  typical: number;
  max: number;
}

export interface SkillPrerequisite {
  skillId: string;
  rationale: string;
}

export interface SkillNode {
  id: string;
  label: string;
  description: string;
  domain: SkillDomain;
  synonyms: string[];
  prerequisites: SkillPrerequisite[];
  effortHours: EffortHours;
  curatedDocsUrl: string;
}

export interface EvidenceRecord {
  id: string;
  profileId: string;
  skillId: string;
  tier: Exclude<EvidenceTier, 'T0_MISSING'>;
  source: EvidenceSource;
  verificationMethod: VerificationMethod;
  referenceUrl?: string;
  sourceKey: string;
  signals: Record<string, unknown>;
  scoreContribution: number;
  observedAt: string;
  summary: string;
  blindSpotNote?: string;
  engineVersion: string;
}

export interface StudentSkillState {
  profileId: string;
  skillId: string;
  highestTier: EvidenceTier;
  confidence: number;
  isClaimedUnverified: boolean;
  evidence: EvidenceRecord[];
  explanation: string;
  calculatedAt: string;
  engineVersion: string;
}

export interface RoleRequirement {
  skillId: string;
  weight: 1 | 2 | 3;
  targetConfidence: number;
}

export interface RoleProfile {
  id: string;
  title: string;
  description: string;
  targetLevel: 'Internship / Entry-Level';
  requirements: RoleRequirement[];
}

export interface StudentProfile {
  id: string;
  displayName: string;
  educationLevel?: string;
  fieldOfStudy?: string;
  githubUsername?: string;
  targetRoleId: string;
  interests: string[];
  weeklyHours: number;
  targetTimelineWeeks?: number;
  onboardingCompleted: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GitHubRepoSnapshot {
  id: string;
  providerRepoId: number;
  fullName: string;
  htmlUrl: string;
  isFork: boolean;
  isArchived: boolean;
  languages: Record<string, number>;
  topics: string[];
  dependencySignals: {
    dependencies: string[];
    hasDockerfile: boolean;
    hasCiConfig: boolean;
    hasTests: boolean;
  };
  hasReadme: boolean;
  hasTestsOrConfig: boolean;
  hasDeployedUrl: boolean;
  homepageUrl?: string;
  pushedAt: string;
  contentHash: string;
  fetchedAt: string;
}

export interface GitHubConnectionState {
  username: string;
  status: 'pending' | 'active' | 'rate_limited' | 'not_found' | 'error';
  lastSyncedAt?: string;
  lastErrorCode?: string;
  excludedForksCount: number;
  excludedForks: { fullName: string; htmlUrl: string }[];
  snapshots: GitHubRepoSnapshot[];
}

export interface RoleSkillGap {
  skillId: string;
  label: string;
  weight: 1 | 2 | 3;
  currentConfidence: number;
  targetConfidence: number;
  highestTier: EvidenceTier;
  isClaimedUnverified: boolean;
  remainingFactor: number;
  adjustedEffort: EffortHours;
}

export interface CareerMatchResult {
  roleId: string;
  title: string;
  description: string;
  targetLevel: string;
  currentReadiness: number;
  verifiedOnlyReadiness: number;
  claimInflationGap: number;
  criticalGaps: RoleSkillGap[];
  allGaps: RoleSkillGap[];
  satisfiedCount: number;
  totalRequirements: number;
  satisfiedPrerequisiteCount: number;
  typicalGapHours: number;
  effortRange: EffortHours;
  rationale: string;
}

export type GraphNodeStatus =
  | 'satisfied'
  | 'outer_fringe'
  | 'blocked';

export interface GraphNodeView {
  skillId: string;
  label: string;
  domain: SkillDomain;
  description: string;
  curatedDocsUrl: string;
  status: GraphNodeStatus;
  isClaimedUnverified: boolean;
  highestTier: EvidenceTier;
  confidence: number;
  targetConfidence: number;
  isRoleRequired: boolean;
  roleWeight: number;
  downstreamUnlockCount: number;
  outerFringeRankScore: number;
  prerequisites: {
    skillId: string;
    label: string;
    rationale: string;
    satisfied: boolean;
  }[];
  downstreamSkillIds: string[];
  effortHours: EffortHours;
  explanation: string;
}

export interface GraphEdgeView {
  from: string;
  to: string;
  rationale: string;
}

export interface GraphAnalysis {
  roleId: string;
  isValid: boolean;
  topologicalOrder: string[];
  nodes: GraphNodeView[];
  edges: GraphEdgeView[];
  outerFringeTop: GraphNodeView[];
  satisfiedCount: number;
  blockedCount: number;
  claimedOnlyCount: number;
}

export interface RoadmapTask {
  id: string;
  skillId: string;
  skillLabel: string;
  title: string;
  description?: string;
  estimatedHours: number;
  proofCheckpoint: string;
  resourceUrl: string;
  status: TaskStatus;
  completedAt?: string;
}

export interface RoadmapWeek {
  id: string;
  weekNumber: number;
  allocatedHours: number;
  availableBudgetHours: number;
  focusSkills: string[];
  tasks: RoadmapTask[];
}

export interface RoadmapPlan {
  id: string;
  profileId: string;
  roleId: string;
  weeklyHours: number;
  effectiveWeeklyHours: number;
  totalAllocatedHours: number;
  totalWeeks: number;
  effortRange: EffortHours;
  weekRange: EffortHours;
  weeks: RoadmapWeek[];
  inputHash: string;
  engineVersion: string;
  taxonomyVersion: string;
  createdAt: string;
}

export interface DiagnosticCriterion {
  criterionId: string;
  prompt: string;
  expectedKeywords: string[];
  minLength: number;
  maxResponseChars: number;
  rubricHint: string;
}

export interface DiagnosticAssessment {
  id: string;
  skillId: string;
  title: string;
  version: string;
  questions: DiagnosticCriterion[];
}

export interface DiagnosticSubmissionResult {
  id: string;
  assessmentId: string;
  skillId: string;
  passedCount: number;
  totalCount: number;
  passed: boolean;
  resultingScore: number;
  criteriaResults: {
    criterionId: string;
    passed: boolean;
    feedback: string;
  }[];
  createdAt: string;
}

export interface ProjectBlueprint {
  skillIds: string[];
  roleId: string;
  title: string;
  summary: string;
  deliverables: string[];
  rubricCriteria: string[];
  estimatedHours: number;
  verificationNote: string;
  generatedBy: 'ai' | 'deterministic_template';
}

export interface CareerSimulationResult {
  weeklyHours: number;
  effectiveWeeklyHours: number;
  overloadWarning: string | null;
  hypotheticalSkillIds: string[];
  disclaimer: string;
  roles: {
    roleId: string;
    title: string;
    baselineReadiness: number;
    simulatedReadiness: number;
    readinessDelta: number;
    verifiedOnlyReadiness: number;
    unlockedSkills: string[];
    effortRange: EffortHours;
    weekRange: EffortHours;
  }[];
}

export interface ProgressEvent {
  id: string;
  profileId: string;
  roadmapTaskId?: string;
  eventType: ProgressEventType;
  payload: Record<string, unknown>;
  idempotencyKey: string;
  createdAt: string;
}

export interface ExportedPassport {
  exportVersion: string;
  exportedAt: string;
  taxonomyVersion: string;
  engineVersion: string;
  limitationDisclosure: string;
  profile: StudentProfile;
  skillStates: StudentSkillState[];
  evidenceRecords: EvidenceRecord[];
  careerMatches: CareerMatchResult[];
}
