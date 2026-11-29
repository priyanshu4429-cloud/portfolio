import { describe, expect, it } from 'vitest';
import { DEMO_PROFILE_ID, SECONDARY_TEST_PROFILE_ID } from '@/data/fixtures';
import { containsForbiddenClaims, generateProjectBlueprint } from '@/lib/ai/orchestrator';
import { signProfileToken, verifyProfileToken } from '@/lib/auth/session';
import { parseGitHubRepoUrl } from '@/lib/integrations/github';
import {
  checkIdempotency,
  getOwnedAggregate,
  saveIdempotency,
} from '@/lib/repositories/store';

describe('Security, Ownership, AI Guardrails & SSRF Protection', () => {
  it('blocks cross-user profile access (User A requesting User B UUID)', () => {
    expect(() =>
      getOwnedAggregate(DEMO_PROFILE_ID, SECONDARY_TEST_PROFILE_ID)
    ).toThrow(/FORBIDDEN/);
  });

  it('rejects tampered HMAC session tokens', () => {
    const valid = signProfileToken(DEMO_PROFILE_ID);
    expect(verifyProfileToken(valid)).toBe(DEMO_PROFILE_ID);
    const tampered = valid.slice(0, -4) + 'XXXX';
    expect(verifyProfileToken(tampered)).toBeNull();
  });

  it('restricts repository audit URLs to canonical https://github.com/{owner}/{repo}', () => {
    expect(parseGitHubRepoUrl('https://github.com/aarav-demo/docker-api-proof')).not.toBeNull();
    expect(parseGitHubRepoUrl('http://127.0.0.1:8080/internal')).toBeNull();
    expect(parseGitHubRepoUrl('https://evil.com/owner/repo')).toBeNull();
    expect(parseGitHubRepoUrl('https://github.com/owner/repo/issues/1')).toBeNull();
  });

  it('works with no AI key via deterministic fallback and blocks forbidden claims', async () => {
    expect(containsForbiddenClaims('You have a guaranteed job and salary of $120k')).toBe(true);
    expect(containsForbiddenClaims('Complete unit tests for your repository.')).toBe(false);

    const { blueprint, log } = await generateProjectBlueprint({
      roleId: 'fullstack_ai_engineer',
      roleTitle: 'Full-Stack AI Engineer',
      skillIds: ['docker', 'rest_apis'],
    });
    expect(log.status).toBe('fallback');
    expect(blueprint.deliverables.length).toBeGreaterThanOrEqual(2);
    expect(blueprint.verificationNote.toLowerCase()).toContain('unverified');
  });

  it('enforces idempotency cache per profile', () => {
    const agg = getOwnedAggregate(DEMO_PROFILE_ID);
    const key = 'test-idempotency-key-1';
    expect(checkIdempotency(agg, key)).toBeUndefined();
    saveIdempotency(agg, key, { ok: true });
    expect(checkIdempotency(agg, key)).toEqual({ ok: true });
  });
});
