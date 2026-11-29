import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { analyzeGitHubProfile } from '@/lib/services/platformService';

const GithubAnalyzeSchema = z.object({
  username: z.string().regex(/^[A-Za-z0-9-]{1,39}$/),
});

export async function POST(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    const limit = Number(process.env.RATE_LIMIT_GITHUB_PER_HOUR || 10);
    if (!checkRateLimit(`github:${profileId}`, limit, 60 * 60_000)) {
      return fail('RATE_LIMITED', 'Hourly GitHub analysis limit reached.', 429);
    }

    const body = await req.json();
    const parsed = GithubAnalyzeSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        'INVALID_INPUT',
        'Invalid GitHub username format.',
        400,
        parsed.error.issues
      );
    }

    const idempotencyKey = req.headers.get('Idempotency-Key');
    const result = await analyzeGitHubProfile(
      profileId,
      parsed.data.username,
      idempotencyKey
    );
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
