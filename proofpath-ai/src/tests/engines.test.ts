import { describe, expect, it } from 'vitest';
import { DIAGNOSTIC_MAP } from '@/data/diagnostics';
import { DEMO_GITHUB_FIXTURE_REPOS, DEMO_PROFILE_ID, DEMO_RESUME_TEXT } from '@/data/fixtures';
import { ROLE_MAP } from '@/data/roles';
import { SKILL_CATALOG } from '@/data/skills';
import {
  computeRecencyDecay,
  computeT2Score,
  computeT3RepoScore,
  reconcileStudentSkillStates,
} from '@/lib/engines/confidence';
import {
  buildResumeEvidenceRecords,
  extractEvidenceFromGitHubRepos,
  extractSkillsFromResumeText,
} from '@/lib/engines/evidence';
import { analyzeDependencyGraph, validateSkillDag } from '@/lib/engines/graph';
import { evaluateCareerMatches } from '@/lib/engines/matching';
import { gradeDiagnosticSubmission } from '@/lib/engines/progress';
import { generateAdaptiveRoadmap } from '@/lib/engines/roadmap';
import { simulateCareerTwin } from '@/lib/engines/twin';
import { GitHubRepoSnapshot, SkillNode } from '@/lib/types/domain';

describe('Evidence & Confidence Engines', () => {
  it('maps resume synonyms deterministically and caps T1 at 20 (max 25)', () => {
    const matches = extractSkillsFromResumeText('Built ReactJS & RESTful API with Postgres and Docker.');
    const ids = matches.map((m) => m.skillId);
    expect(ids).toContain('react');
    expect(ids).toContain('rest_apis');
    expect(ids).toContain('postgresql');
    expect(ids).toContain('docker');

    const records = buildResumeEvidenceRecords(DEMO_PROFILE_ID, DEMO_RESUME_TEXT);
    const states = reconcileStudentSkillStates(DEMO_PROFILE_ID, records);
    const docker = states.find((s) => s.skillId === 'docker')!;
    expect(docker.highestTier).toBe('T1_SELF_REPORTED');
    expect(docker.confidence).toBe(20);
    expect(docker.confidence).toBeLessThanOrEqual(25);
    expect(docker.isClaimedUnverified).toBe(true);
  });

  it('excludes forked repositories deterministically before scoring', () => {
    const forkedRepo: GitHubRepoSnapshot = {
      ...DEMO_GITHUB_FIXTURE_REPOS.repos[0],
      id: 'forked-docker',
      providerRepoId: 999999,
      fullName: 'user/forked-docker',
      isFork: true,
      dependencySignals: {
        dependencies: ['react', 'next'],
        hasDockerfile: true,
        hasCiConfig: true,
        hasTests: true,
      },
    };

    const { records, excludedForks } = extractEvidenceFromGitHubRepos(DEMO_PROFILE_ID, [
      forkedRepo,
    ]);
    expect(excludedForks).toHaveLength(1);
    expect(records).toHaveLength(0);
  });

  it('applies recency decay boundaries and caps T3 at 80', () => {
    const now = new Date('2026-11-29T00:00:00Z');
    expect(computeRecencyDecay('2026-11-01T00:00:00Z', now)).toBe(1.0);
    expect(computeRecencyDecay('2026-07-15T00:00:00Z', now)).toBe(0.7);
    expect(computeRecencyDecay('2026-02-01T00:00:00Z', now)).toBe(0.4);
    expect(computeRecencyDecay('2024-01-01T00:00:00Z', now)).toBe(0.2);

    const score = computeT3RepoScore(DEMO_GITHUB_FIXTURE_REPOS.repos[0], new Date());
    expect(score).toBeGreaterThan(35);
    expect(score).toBeLessThanOrEqual(80);
  });

  it('grades diagnostics deterministically and caps T2 at 55 (never T3)', () => {
    expect(computeT2Score(1, 3)).toBe(7);
    expect(computeT2Score(3, 3)).toBe(55);

    const diag = DIAGNOSTIC_MAP.get('diag-docker-v1')!;
    const { result, evidenceRecord } = gradeDiagnosticSubmission({
      submissionId: 'sub-1',
      profileId: DEMO_PROFILE_ID,
      assessment: diag,
      answers: [
        {
          criterionId: 'multi_stage_caching',
          response:
            'Copy package.json first for npm ci layer caching, then use a multi-stage alpine build.',
        },
        {
          criterionId: 'non_root_secrets',
          response:
            'Avoid ENV in image layers; pass runtime env and switch to a non-root USER.',
        },
        {
          criterionId: 'healthcheck_compose',
          response:
            'Add a healthcheck and depends_on condition service_healthy with connection retry.',
        },
      ],
    });

    expect(result.passedCount).toBe(3);
    expect(result.resultingScore).toBe(55);
    expect(evidenceRecord?.tier).toBe('T2_DIAGNOSTIC');
  });
});

describe('Career Matching, Dependency Graph, Roadmap & Twin', () => {
  it('computes demo persona readiness, verified-only, and claim inflation gap', () => {
    const resumeRecords = buildResumeEvidenceRecords(DEMO_PROFILE_ID, DEMO_RESUME_TEXT);
    const { records: ghRecords } = extractEvidenceFromGitHubRepos(
      DEMO_PROFILE_ID,
      DEMO_GITHUB_FIXTURE_REPOS.repos
    );
    const states = reconcileStudentSkillStates(DEMO_PROFILE_ID, [
      ...resumeRecords,
      ...ghRecords,
    ]);

    const matches = evaluateCareerMatches(states);
    const fullstack = matches.find((m) => m.roleId === 'fullstack_ai_engineer')!;
    expect(fullstack.currentReadiness).toBeGreaterThan(fullstack.verifiedOnlyReadiness);
    expect(fullstack.claimInflationGap).toBe(
      fullstack.currentReadiness - fullstack.verifiedOnlyReadiness
    );
  });

  it('validates static skill DAG and rejects cycles', () => {
    const valid = validateSkillDag(SKILL_CATALOG);
    expect(valid.isValid).toBe(true);
    expect(valid.topologicalOrder.length).toBe(SKILL_CATALOG.length);

    const cyclic: SkillNode[] = [
      {
        ...SKILL_CATALOG[0],
        id: 'a',
        prerequisites: [{ skillId: 'b', rationale: 'cycle' }],
      },
      {
        ...SKILL_CATALOG[0],
        id: 'b',
        prerequisites: [{ skillId: 'a', rationale: 'cycle' }],
      },
    ];
    const invalid = validateSkillDag(cyclic);
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors.some((e) => e.includes('Cycle'))).toBe(true);
  });

  it('enforces effective weekly budget invariant (10h -> <=8h/week) and repacks on 20h', () => {
    const resumeRecords = buildResumeEvidenceRecords(DEMO_PROFILE_ID, DEMO_RESUME_TEXT);
    const { records: ghRecords } = extractEvidenceFromGitHubRepos(
      DEMO_PROFILE_ID,
      DEMO_GITHUB_FIXTURE_REPOS.repos
    );
    const states = reconcileStudentSkillStates(DEMO_PROFILE_ID, [
      ...resumeRecords,
      ...ghRecords,
    ]);
    const role = ROLE_MAP.get('fullstack_ai_engineer')!;

    const plan10 = generateAdaptiveRoadmap({
      profileId: DEMO_PROFILE_ID,
      role,
      skillStates: states,
      weeklyHours: 10,
    });
    expect(plan10.effectiveWeeklyHours).toBe(8);
    for (const week of plan10.weeks) {
      expect(week.allocatedHours).toBeLessThanOrEqual(8);
    }

    const plan20 = generateAdaptiveRoadmap({
      profileId: DEMO_PROFILE_ID,
      role,
      skillStates: states,
      weeklyHours: 20,
    });
    expect(plan20.effectiveWeeklyHours).toBe(16);
    expect(plan20.totalWeeks).toBeLessThan(plan10.totalWeeks);
  });

  it('simulates Career Twin without mutating persisted skill states', () => {
    const states = reconcileStudentSkillStates(DEMO_PROFILE_ID, []);
    const beforeSnapshot = JSON.stringify(states);

    const sim = simulateCareerTwin({
      skillStates: states,
      weeklyHours: 12,
      hypotheticalSkillIds: ['docker', 'typescript', 'react'],
    });

    expect(JSON.stringify(states)).toBe(beforeSnapshot);
    expect(sim.roles.some((r) => r.readinessDelta > 0)).toBe(true);
  });

  it('identifies outer-fringe and blocked nodes accurately', () => {
    const states = reconcileStudentSkillStates(DEMO_PROFILE_ID, []);
    const role = ROLE_MAP.get('fullstack_ai_engineer')!;
    const graph = analyzeDependencyGraph(role, states);
    const nextJs = graph.nodes.find((n) => n.skillId === 'nextjs')!;
    const git = graph.nodes.find((n) => n.skillId === 'git')!;
    expect(git.status).toBe('outer_fringe');
    expect(nextJs.status).toBe('blocked');
  });
});
