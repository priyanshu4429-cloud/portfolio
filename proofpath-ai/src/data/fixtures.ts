import { GitHubRepoSnapshot, StudentProfile } from '@/lib/types/domain';

export const DEMO_PROFILE_ID = '00000000-0000-4000-8000-000000000001';
export const SECONDARY_TEST_PROFILE_ID = '00000000-0000-4000-8000-000000000002';

export const DEMO_PROFILE: StudentProfile = {
  id: DEMO_PROFILE_ID,
  displayName: 'Aarav Mehta',
  educationLevel: 'B.Tech Computer Science (3rd Year)',
  fieldOfStudy: 'Computer Science & Engineering',
  githubUsername: 'aarav-demo',
  targetRoleId: 'fullstack_ai_engineer',
  interests: ['Full-Stack Web', 'AI Engineering', 'Developer Tools'],
  weeklyHours: 10,
  targetTimelineWeeks: 12,
  onboardingCompleted: true,
  isDemo: true,
  createdAt: '2026-11-20T10:00:00.000Z',
  updatedAt: '2026-11-29T08:00:00.000Z',
};

export const DEMO_RESUME_TEXT = `Aarav Mehta — B.Tech CSE Student
Skills: JavaScript, React, HTML5, CSS3, Git, Docker
Projects:
- Built an interactive campus analytics dashboard using React and JavaScript.
- Containerized a local coursework microservice with Docker (private university repo).`;

const now = Date.now();
const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

export const DEMO_GITHUB_FIXTURE_REPOS: {
  username: string;
  repos: GitHubRepoSnapshot[];
  excludedForks: { fullName: string; htmlUrl: string }[];
} = {
  username: 'aarav-demo',
  excludedForks: [
    {
      fullName: 'aarav-demo/docker-microservices-starter',
      htmlUrl: 'https://github.com/aarav-demo/docker-microservices-starter',
    },
  ],
  repos: [
    {
      id: 'snap-demo-1',
      providerRepoId: 901001,
      fullName: 'aarav-demo/react-analytics-ui',
      htmlUrl: 'https://github.com/aarav-demo/react-analytics-ui',
      isFork: false,
      isArchived: false,
      languages: { JavaScript: 48200, CSS: 12400, HTML: 4100 },
      topics: ['react', 'javascript', 'dashboard'],
      dependencySignals: {
        dependencies: ['react', 'react-dom', 'vite', 'vitest'],
        hasDockerfile: false,
        hasCiConfig: true,
        hasTests: true,
      },
      hasReadme: true,
      hasTestsOrConfig: true,
      hasDeployedUrl: true,
      homepageUrl: 'https://react-analytics-demo.vercel.app',
      pushedAt: daysAgo(14),
      contentHash: 'demo-hash-react-analytics-ui-v1',
      fetchedAt: new Date().toISOString(),
    },
    {
      id: 'snap-demo-2',
      providerRepoId: 901002,
      fullName: 'aarav-demo/js-study-planner',
      htmlUrl: 'https://github.com/aarav-demo/js-study-planner',
      isFork: false,
      isArchived: false,
      languages: { JavaScript: 22100, HTML: 3200, CSS: 2800 },
      topics: ['javascript', 'web-app'],
      dependencySignals: {
        dependencies: ['react', 'eslint'],
        hasDockerfile: false,
        hasCiConfig: false,
        hasTests: true,
      },
      hasReadme: true,
      hasTestsOrConfig: true,
      hasDeployedUrl: false,
      pushedAt: daysAgo(45),
      contentHash: 'demo-hash-js-study-planner-v1',
      fetchedAt: new Date().toISOString(),
    },
  ],
};

export const AUDIT_FIXTURE_REPOS: Record<string, GitHubRepoSnapshot> = {
  'https://github.com/aarav-demo/docker-api-proof': {
    id: 'snap-audit-docker-1',
    providerRepoId: 901099,
    fullName: 'aarav-demo/docker-api-proof',
    htmlUrl: 'https://github.com/aarav-demo/docker-api-proof',
    isFork: false,
    isArchived: false,
    languages: { TypeScript: 18500, Dockerfile: 1200 },
    topics: ['docker', 'typescript', 'rest-api'],
    dependencySignals: {
      dependencies: ['zod', 'express', 'vitest'],
      hasDockerfile: true,
      hasCiConfig: true,
      hasTests: true,
    },
    hasReadme: true,
    hasTestsOrConfig: true,
    hasDeployedUrl: false,
    pushedAt: daysAgo(2),
    contentHash: 'audit-hash-docker-api-proof-v1',
    fetchedAt: new Date().toISOString(),
  },
};
