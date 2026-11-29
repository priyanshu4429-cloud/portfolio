import { createHash } from 'node:crypto';
import { AUDIT_FIXTURE_REPOS, DEMO_GITHUB_FIXTURE_REPOS } from '@/data/fixtures';
import { GitHubRepoSnapshot } from '@/lib/types/domain';

const GITHUB_API_URL = process.env.GITHUB_API_URL || 'https://api.github.com';
const CACHE_TTL_MS = 10 * 60 * 1000;

interface CachedUserResult {
  fetchedAt: number;
  repos: GitHubRepoSnapshot[];
  excludedForks: { fullName: string; htmlUrl: string }[];
}

const userCache = new Map<string, CachedUserResult>();

function githubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PROOFPATH-AI-MVP/2.0',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function parseGitHubRepoUrl(
  urlStr: string
): { owner: string; repo: string; canonicalUrl: string } | null {
  try {
    const parsed = new URL(urlStr.trim());
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') {
      return null;
    }
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length !== 2) return null;
    const [owner, rawRepo] = parts;
    const repo = rawRepo.replace(/\.git$/i, '');
    if (!/^[A-Za-z0-9-]{1,39}$/.test(owner) || !/^[A-Za-z0-9._-]{1,100}$/.test(repo)) {
      return null;
    }
    return {
      owner,
      repo,
      canonicalUrl: `https://github.com/${owner}/${repo}`,
    };
  } catch {
    return null;
  }
}

interface GitHubApiRepo {
  id: number;
  full_name: string;
  html_url: string;
  fork: boolean;
  archived: boolean;
  language: string | null;
  topics?: string[];
  homepage?: string | null;
  pushed_at: string | null;
  default_branch?: string;
}

async function fetchRepoSignals(
  owner: string,
  repoName: string,
  apiRepo: GitHubApiRepo
): Promise<GitHubRepoSnapshot> {
  const headers = githubHeaders();
  const base = `${GITHUB_API_URL}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`;

  let languages: Record<string, number> = {};
  if (apiRepo.language) {
    languages[apiRepo.language] = 1000;
  }

  let hasReadme = false;
  let hasDockerfile = false;
  let hasCiConfig = false;
  let hasTests = false;
  let dependencies: string[] = [];

  try {
    const [langRes, contentsRes] = await Promise.all([
      fetch(`${base}/languages`, { headers, signal: AbortSignal.timeout(4000) }),
      fetch(`${base}/contents`, { headers, signal: AbortSignal.timeout(4000) }),
    ]);

    if (langRes.ok) {
      languages = (await langRes.json()) as Record<string, number>;
    }

    if (contentsRes.ok) {
      const items = (await contentsRes.json()) as { name: string; type: string; download_url?: string }[];
      if (Array.isArray(items)) {
        const names = items.map((i) => i.name.toLowerCase());
        hasReadme = names.some((n) => n.startsWith('readme'));
        hasDockerfile = names.some((n) => n === 'dockerfile' || n.startsWith('docker-compose'));
        hasCiConfig = names.includes('.github');
        hasTests = names.some((n) => n === 'tests' || n === '__tests__' || n.includes('vitest') || n.includes('jest'));

        const pkgItem = items.find((i) => i.name === 'package.json' && i.download_url);
        if (pkgItem?.download_url) {
          try {
            const pkgRes = await fetch(pkgItem.download_url, {
              signal: AbortSignal.timeout(3000),
            });
            if (pkgRes.ok) {
              const pkgJson = (await pkgRes.json()) as {
                dependencies?: Record<string, string>;
                devDependencies?: Record<string, string>;
                scripts?: Record<string, string>;
              };
              dependencies = [
                ...Object.keys(pkgJson.dependencies ?? {}),
                ...Object.keys(pkgJson.devDependencies ?? {}),
              ];
              if (pkgJson.scripts?.test) {
                hasTests = true;
              }
            }
          } catch {
            // Non-fatal: continue with manifest-free signals
          }
        }
      }
    }
  } catch {
    // Non-fatal: keep base repo metadata
  }

  const pushedAt = apiRepo.pushed_at ?? new Date().toISOString();
  const hasDeployedUrl = Boolean(apiRepo.homepage && apiRepo.homepage.startsWith('http'));
  const contentHash = createHash('sha256')
    .update(
      JSON.stringify({
        id: apiRepo.id,
        pushedAt,
        languages,
        dependencies,
        hasReadme,
        hasDockerfile,
        hasTests,
      })
    )
    .digest('hex')
    .slice(0, 16);

  return {
    id: `snap-${apiRepo.id}-${contentHash}`,
    providerRepoId: apiRepo.id,
    fullName: apiRepo.full_name,
    htmlUrl: apiRepo.html_url,
    isFork: false,
    isArchived: Boolean(apiRepo.archived),
    languages,
    topics: apiRepo.topics ?? [],
    dependencySignals: {
      dependencies,
      hasDockerfile,
      hasCiConfig,
      hasTests,
    },
    hasReadme,
    hasTestsOrConfig: hasTests || hasCiConfig || hasDockerfile,
    hasDeployedUrl,
    homepageUrl: apiRepo.homepage ?? undefined,
    pushedAt,
    contentHash,
    fetchedAt: new Date().toISOString(),
  };
}

export async function analyzePublicGitHubUser(username: string): Promise<{
  repos: GitHubRepoSnapshot[];
  excludedForks: { fullName: string; htmlUrl: string }[];
  source: 'live_github' | 'fixture' | 'cache';
  warning?: string;
}> {
  const cleanUser = username.trim();
  if (cleanUser.toLowerCase() === DEMO_GITHUB_FIXTURE_REPOS.username) {
    return {
      repos: DEMO_GITHUB_FIXTURE_REPOS.repos,
      excludedForks: DEMO_GITHUB_FIXTURE_REPOS.excludedForks,
      source: 'fixture',
    };
  }

  const liveEnabled = process.env.ENABLE_LIVE_GITHUB !== 'false';
  const cached = userCache.get(cleanUser.toLowerCase());
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return {
      repos: cached.repos,
      excludedForks: cached.excludedForks,
      source: 'cache',
    };
  }

  if (!liveEnabled) {
    if (cached) {
      return {
        repos: cached.repos,
        excludedForks: cached.excludedForks,
        source: 'cache',
        warning: 'Live GitHub disabled; serving cached snapshot.',
      };
    }
    throw new Error('GITHUB_UNAVAILABLE: Live GitHub fetching is disabled and no cached snapshot exists.');
  }

  try {
    const res = await fetch(
      `${GITHUB_API_URL}/users/${encodeURIComponent(cleanUser)}/repos?type=owner&sort=pushed&per_page=15`,
      { headers: githubHeaders(), signal: AbortSignal.timeout(7000) }
    );

    if (res.status === 404) {
      throw new Error(`GITHUB_NOT_FOUND: GitHub user "${cleanUser}" was not found.`);
    }
    if (res.status === 403 || res.status === 429) {
      if (cached) {
        return {
          repos: cached.repos,
          excludedForks: cached.excludedForks,
          source: 'cache',
          warning: 'GitHub rate limit reached; serving last cached snapshot.',
        };
      }
      throw new Error('GITHUB_RATE_LIMIT: GitHub API rate limit reached. Try again later or add GITHUB_TOKEN.');
    }
    if (!res.ok) {
      throw new Error(`GITHUB_UNAVAILABLE: GitHub API returned HTTP ${res.status}.`);
    }

    const rawRepos = (await res.json()) as GitHubApiRepo[];
    // Deterministic fork exclusion BEFORE inspecting repo contents
    const excludedForks = rawRepos
      .filter((r) => r.fork)
      .map((r) => ({ fullName: r.full_name, htmlUrl: r.html_url }));

    const nonForks = rawRepos.filter((r) => !r.fork).slice(0, 6);
    const snapshots = await Promise.all(
      nonForks.map((r) => {
        const [owner, name] = r.full_name.split('/');
        return fetchRepoSignals(owner, name, r);
      })
    );

    userCache.set(cleanUser.toLowerCase(), {
      fetchedAt: Date.now(),
      repos: snapshots,
      excludedForks,
    });

    return {
      repos: snapshots,
      excludedForks,
      source: 'live_github',
    };
  } catch (err) {
    if (err instanceof Error && (err.message.startsWith('GITHUB_NOT_FOUND') || err.message.startsWith('GITHUB_RATE_LIMIT'))) {
      throw err;
    }
    if (cached) {
      return {
        repos: cached.repos,
        excludedForks: cached.excludedForks,
        source: 'cache',
        warning: 'GitHub unreachable; serving last cached snapshot.',
      };
    }
    throw new Error(
      err instanceof Error && err.message.startsWith('GITHUB_')
        ? err.message
        : 'GITHUB_UNAVAILABLE: Unable to reach GitHub API right now.'
    );
  }
}

export async function auditPublicGitHubRepo(repositoryUrl: string): Promise<{
  snapshot: GitHubRepoSnapshot;
  source: 'live_github' | 'fixture';
}> {
  const parsed = parseGitHubRepoUrl(repositoryUrl);
  if (!parsed) {
    throw new Error(
      'INVALID_INPUT: Repository URL must be a valid https://github.com/{owner}/{repo} URL.'
    );
  }

  const fixture = AUDIT_FIXTURE_REPOS[parsed.canonicalUrl];
  if (fixture) {
    return { snapshot: fixture, source: 'fixture' };
  }

  const res = await fetch(
    `${GITHUB_API_URL}/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
    { headers: githubHeaders(), signal: AbortSignal.timeout(7000) }
  );

  if (res.status === 404) {
    throw new Error('GITHUB_NOT_FOUND: Public repository not found.');
  }
  if (res.status === 403 || res.status === 429) {
    throw new Error('GITHUB_RATE_LIMIT: GitHub API rate limit reached.');
  }
  if (!res.ok) {
    throw new Error(`GITHUB_UNAVAILABLE: GitHub returned HTTP ${res.status}.`);
  }

  const apiRepo = (await res.json()) as GitHubApiRepo;
  if (apiRepo.fork) {
    throw new Error(
      'INVALID_INPUT: Forked repositories are excluded from artifact evidence. Submit an original non-fork repository.'
    );
  }

  const snapshot = await fetchRepoSignals(parsed.owner, parsed.repo, apiRepo);
  return { snapshot, source: 'live_github' };
}
