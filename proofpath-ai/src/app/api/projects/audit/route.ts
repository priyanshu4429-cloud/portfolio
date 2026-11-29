import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { auditRepositoryProof } from '@/lib/services/platformService';

const ProjectAuditSchema = z.object({
  repositoryUrl: z.string().url(),
});

export async function POST(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`audit:${profileId}`, 15, 60 * 60_000)) {
      return fail('RATE_LIMITED', 'Hourly repository audit limit reached.', 429);
    }

    const body = await req.json();
    const parsed = ProjectAuditSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid repository URL.', 400, parsed.error.issues);
    }

    const idempotencyKey = req.headers.get('Idempotency-Key');
    const result = await auditRepositoryProof(
      profileId,
      parsed.data.repositoryUrl,
      idempotencyKey
    );
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
