import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { submitDiagnostic } from '@/lib/services/platformService';

const DiagnosticInputSchema = z.object({
  answers: z
    .array(
      z.object({
        criterionId: z.string().min(1),
        response: z.string().max(2000),
      })
    )
    .min(2)
    .max(4),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ assessmentId: string }> }
) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`diag:${profileId}`, 20, 60 * 60_000)) {
      return fail('RATE_LIMITED', 'Hourly diagnostic submission limit reached.', 429);
    }

    const { assessmentId } = await context.params;
    const body = await req.json();
    const parsed = DiagnosticInputSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid diagnostic submission.', 400, parsed.error.issues);
    }

    const idempotencyKey = req.headers.get('Idempotency-Key');
    const result = submitDiagnostic(
      profileId,
      assessmentId,
      parsed.data.answers,
      idempotencyKey
    );
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
