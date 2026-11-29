import { RoleProfile } from '@/lib/types/domain';

export const ROLE_CATALOG: RoleProfile[] = [
  {
    id: 'frontend_engineer',
    title: 'Frontend Engineer',
    description:
      'Builds accessible, performant, component-driven web applications with strong TypeScript, React, Next.js, and automated UI testing.',
    targetLevel: 'Internship / Entry-Level',
    requirements: [
      { skillId: 'html_css', weight: 3, targetConfidence: 70 },
      { skillId: 'javascript', weight: 3, targetConfidence: 75 },
      { skillId: 'typescript', weight: 3, targetConfidence: 70 },
      { skillId: 'react', weight: 3, targetConfidence: 75 },
      { skillId: 'nextjs', weight: 2, targetConfidence: 65 },
      { skillId: 'tailwind_css', weight: 2, targetConfidence: 65 },
      { skillId: 'state_management', weight: 2, targetConfidence: 60 },
      { skillId: 'web_accessibility', weight: 2, targetConfidence: 60 },
      { skillId: 'frontend_testing', weight: 2, targetConfidence: 60 },
      { skillId: 'git', weight: 2, targetConfidence: 65 },
      { skillId: 'http_networking', weight: 1, targetConfidence: 55 },
      { skillId: 'web_performance', weight: 1, targetConfidence: 55 },
    ],
  },
  {
    id: 'backend_engineer',
    title: 'Backend Engineer',
    description:
      'Designs reliable APIs, relational data models, authentication, automated tests, and containerized deployments.',
    targetLevel: 'Internship / Entry-Level',
    requirements: [
      { skillId: 'nodejs', weight: 3, targetConfidence: 70 },
      { skillId: 'rest_apis', weight: 3, targetConfidence: 75 },
      { skillId: 'postgresql', weight: 3, targetConfidence: 75 },
      { skillId: 'sql', weight: 3, targetConfidence: 70 },
      { skillId: 'auth_security', weight: 3, targetConfidence: 70 },
      { skillId: 'docker', weight: 2, targetConfidence: 65 },
      { skillId: 'backend_testing', weight: 2, targetConfidence: 65 },
      { skillId: 'git', weight: 2, targetConfidence: 65 },
      { skillId: 'http_networking', weight: 2, targetConfidence: 65 },
      { skillId: 'linux_cli', weight: 2, targetConfidence: 60 },
      { skillId: 'ci_cd', weight: 1, targetConfidence: 55 },
      { skillId: 'observability', weight: 1, targetConfidence: 55 },
    ],
  },
  {
    id: 'fullstack_ai_engineer',
    title: 'Full-Stack AI Engineer',
    description:
      'Ships end-to-end AI-enabled web products combining TypeScript/React/Next.js, validated REST APIs, PostgreSQL, Docker, and grounded LLM/RAG pipelines.',
    targetLevel: 'Internship / Entry-Level',
    requirements: [
      { skillId: 'javascript', weight: 3, targetConfidence: 70 },
      { skillId: 'typescript', weight: 3, targetConfidence: 70 },
      { skillId: 'react', weight: 3, targetConfidence: 70 },
      { skillId: 'nextjs', weight: 2, targetConfidence: 65 },
      { skillId: 'nodejs', weight: 2, targetConfidence: 65 },
      { skillId: 'rest_apis', weight: 3, targetConfidence: 70 },
      { skillId: 'postgresql', weight: 2, targetConfidence: 65 },
      { skillId: 'docker', weight: 2, targetConfidence: 60 },
      { skillId: 'llm_apis', weight: 3, targetConfidence: 70 },
      { skillId: 'structured_outputs', weight: 3, targetConfidence: 70 },
      { skillId: 'ai_evals', weight: 2, targetConfidence: 60 },
      { skillId: 'git', weight: 2, targetConfidence: 65 },
    ],
  },
];

export const ROLE_MAP = new Map<string, RoleProfile>(
  ROLE_CATALOG.map((r) => [r.id, r])
);
