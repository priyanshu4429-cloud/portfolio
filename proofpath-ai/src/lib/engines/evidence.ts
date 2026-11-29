import { createHash } from 'node:crypto';
import { ENGINE_VERSION, LIMITATION_DISCLOSURE, SKILL_CATALOG, SKILL_MAP } from '@/data/skills';
import {
  EvidenceRecord,
  GitHubRepoSnapshot,
  SkillNode,
} from '@/lib/types/domain';
import { computeT3RepoScore } from './confidence';

export interface ResumeSkillMatch {
  skillId: string;
  matchedTerm: string;
  excerpt: string;
}

const EXTRA_ALIASES: Record<string, string> = {
  reactjs: 'react',
  'react.js': 'react',
  'restful api': 'rest_apis',
  'restful apis': 'rest_apis',
  'rest api': 'rest_apis',
  postgres: 'postgresql',
  'next.js': 'nextjs',
  'node.js': 'nodejs',
  tailwindcss: 'tailwind_css',
  k8s: 'kubernetes',
  'github actions': 'ci_cd',
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractSkillsFromResumeText(
  rawText: string,
  catalog: SkillNode[] = SKILL_CATALOG
): ResumeSkillMatch[] {
  const text = rawText.trim();
  if (!text) return [];
  const lower = text.toLowerCase();
  const matches = new Map<string, ResumeSkillMatch>();

  for (const [alias, skillId] of Object.entries(EXTRA_ALIASES)) {
    if (!SKILL_MAP.has(skillId)) continue;
    const regex = new RegExp(`(^|[^a-z0-9])${escapeRegExp(alias)}($|[^a-z0-9])`, 'i');
    const hit = regex.exec(lower);
    if (hit && !matches.has(skillId)) {
      const start = Math.max(0, hit.index - 24);
      const end = Math.min(text.length, hit.index + alias.length + 36);
      matches.set(skillId, {
        skillId,
        matchedTerm: alias,
        excerpt: text.slice(start, end).replace(/\s+/g, ' ').trim(),
      });
    }
  }

  for (const skill of catalog) {
    if (matches.has(skill.id)) continue;
    const terms = [skill.id.replace(/_/g, ' '), skill.label.toLowerCase(), ...skill.synonyms];
    for (const term of terms) {
      const normalizedTerm = term.toLowerCase().trim();
      if (!normalizedTerm) continue;
      const regex = new RegExp(
        `(^|[^a-z0-9])${escapeRegExp(normalizedTerm)}($|[^a-z0-9])`,
        'i'
      );
      const hit = regex.exec(lower);
      if (hit) {
        const start = Math.max(0, hit.index - 24);
        const end = Math.min(text.length, hit.index + normalizedTerm.length + 36);
        matches.set(skill.id, {
          skillId: skill.id,
          matchedTerm: normalizedTerm,
          excerpt: text.slice(start, end).replace(/\s+/g, ' ').trim(),
        });
        break;
      }
    }
  }

  return Array.from(matches.values());
}

export function buildResumeEvidenceRecords(
  profileId: string,
  rawText: string,
  observedAt: string = new Date().toISOString(),
  suggestedSkillIds: string[] = []
): EvidenceRecord[] {
  const deterministicMatches = extractSkillsFromResumeText(rawText);
  const bySkill = new Map<string, ResumeSkillMatch>();
  for (const m of deterministicMatches) {
    bySkill.set(m.skillId, m);
  }
  for (const id of suggestedSkillIds) {
    if (SKILL_MAP.has(id) && !bySkill.has(id)) {
      bySkill.set(id, {
        skillId: id,
        matchedTerm: id,
        excerpt: 'Mapped from resume context via validated skill allow-list',
      });
    }
  }

  const textHash = createHash('sha256').update(rawText).digest('hex').slice(0, 12);

  return Array.from(bySkill.values()).map((match) => ({
    id: `ev-resume-${match.skillId}-${textHash}`,
    profileId,
    skillId: match.skillId,
    tier: 'T1_SELF_REPORTED',
    source: 'resume_text',
    verificationMethod: 'self_declared',
    sourceKey: `resume:${match.skillId}:${textHash}`,
    signals: {
      matchedTerm: match.matchedTerm,
      excerpt: match.excerpt,
    },
    scoreContribution: 20,
    observedAt,
    summary: `Self-reported in resume text (matched "${match.matchedTerm}"). Unverified until diagnostic or artifact proof.`,
    blindSpotNote: LIMITATION_DISCLOSURE,
    engineVersion: ENGINE_VERSION,
  }));
}

const LANGUAGE_TO_SKILL: Record<string, string> = {
  javascript: 'javascript',
  typescript: 'typescript',
  python: 'python',
  html: 'html_css',
  css: 'html_css',
  dockerfile: 'docker',
  shell: 'linux_cli',
  sql: 'sql',
};

const DEPENDENCY_TO_SKILL: Record<string, string> = {
  react: 'react',
  'react-dom': 'react',
  next: 'nextjs',
  tailwindcss: 'tailwind_css',
  '@tailwindcss/postcss': 'tailwind_css',
  zustand: 'state_management',
  '@tanstack/react-query': 'state_management',
  redux: 'state_management',
  vitest: 'software_testing',
  jest: 'software_testing',
  playwright: 'frontend_testing',
  express: 'nodejs',
  fastify: 'nodejs',
  zod: 'rest_apis',
  pg: 'postgresql',
  '@supabase/supabase-js': 'postgresql',
  prisma: 'orm_migrations',
  'drizzle-orm': 'orm_migrations',
  openai: 'llm_apis',
  '@google/genai': 'llm_apis',
  '@anthropic-ai/sdk': 'llm_apis',
  langchain: 'rag_architecture',
  redis: 'caching_redis',
};

export function extractSkillsFromRepoSnapshot(repo: GitHubRepoSnapshot): string[] {
  if (repo.isFork) {
    return [];
  }

  const detected = new Set<string>();

  for (const lang of Object.keys(repo.languages)) {
    const mapped = LANGUAGE_TO_SKILL[lang.toLowerCase()];
    if (mapped && SKILL_MAP.has(mapped)) {
      detected.add(mapped);
    }
  }

  for (const topic of repo.topics) {
    const t = topic.toLowerCase().trim();
    if (SKILL_MAP.has(t)) {
      detected.add(t);
    } else if (EXTRA_ALIASES[t] && SKILL_MAP.has(EXTRA_ALIASES[t])) {
      detected.add(EXTRA_ALIASES[t]);
    }
  }

  for (const dep of repo.dependencySignals.dependencies) {
    const mapped = DEPENDENCY_TO_SKILL[dep.toLowerCase()];
    if (mapped && SKILL_MAP.has(mapped)) {
      detected.add(mapped);
    }
  }

  if (repo.dependencySignals.hasDockerfile) {
    detected.add('docker');
  }
  if (repo.dependencySignals.hasCiConfig) {
    detected.add('ci_cd');
  }
  if (repo.dependencySignals.hasTests) {
    detected.add('software_testing');
  }

  // Non-fork public repo demonstrates baseline Git usage
  detected.add('git');

  return Array.from(detected);
}

export function extractEvidenceFromGitHubRepos(
  profileId: string,
  snapshots: GitHubRepoSnapshot[],
  now: Date = new Date()
): {
  records: EvidenceRecord[];
  nonForkSnapshots: GitHubRepoSnapshot[];
  excludedForks: GitHubRepoSnapshot[];
} {
  // Deterministic fork exclusion BEFORE any skill/score inspection
  const excludedForks = snapshots.filter((r) => r.isFork);
  const nonForkSnapshots = snapshots.filter((r) => !r.isFork);
  const records: EvidenceRecord[] = [];

  for (const repo of nonForkSnapshots) {
    const skills = extractSkillsFromRepoSnapshot(repo);
    const repoScore = computeT3RepoScore(repo, now);

    for (const skillId of skills) {
      records.push({
        id: `ev-gh-${repo.providerRepoId}-${skillId}-${repo.contentHash.slice(0, 8)}`,
        profileId,
        skillId,
        tier: 'T3_ARTIFACT',
        source: 'github_repo',
        verificationMethod: 'deterministic_api',
        referenceUrl: repo.htmlUrl,
        sourceKey: `github:${repo.providerRepoId}:${skillId}:${repo.contentHash}`,
        signals: {
          repoFullName: repo.fullName,
          isFork: false,
          hasReadme: repo.hasReadme,
          hasTestsOrConfig: repo.hasTestsOrConfig,
          hasDeployedUrl: repo.hasDeployedUrl,
          pushedAt: repo.pushedAt,
          languages: Object.keys(repo.languages),
        },
        scoreContribution: repoScore,
        observedAt: repo.fetchedAt,
        summary: `Verified in non-fork public repository ${repo.fullName}${repo.hasDeployedUrl ? ' (with live deployment)' : ''}.`,
        blindSpotNote:
          'Public repository signal only; does not measure private repositories, team collaboration, or production scale.',
        engineVersion: ENGINE_VERSION,
      });
    }
  }

  return { records, nonForkSnapshots, excludedForks };
}
