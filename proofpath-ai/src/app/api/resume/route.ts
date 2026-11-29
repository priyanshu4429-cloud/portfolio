import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { ingestResumeText } from '@/lib/services/platformService';

const ResumeTextSchema = z.object({
  resumeText: z.string().min(10).max(100_000),
});

export async function POST(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`resume:${profileId}`, 15, 10 * 60_000)) {
      return fail('RATE_LIMITED', 'Resume upload rate limit reached.', 429);
    }

    const body = await req.json();
    const parsed = ResumeTextSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        'INVALID_INPUT',
        'Please provide at least 10 characters of resume text.',
        400,
        parsed.error.issues
      );
    }

    const idempotencyKey = req.headers.get('Idempotency-Key');
    const result = await ingestResumeText(
      profileId,
      parsed.data.resumeText,
      idempotencyKey
    );
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
