import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { recordTaskProgress } from '@/lib/services/platformService';

const ProgressInputSchema = z.object({
  eventType: z.enum([
    'task_started',
    'task_completed',
    'task_skipped',
    'proof_submitted',
    'reassessment',
  ]),
  roadmapTaskId: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'completed', 'skipped']).optional(),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`progress:${profileId}`, 60, 60_000)) {
      return fail('RATE_LIMITED', 'Too many progress events.', 429);
    }

    const body = await req.json();
    const parsed = ProgressInputSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid progress payload.', 400, parsed.error.issues);
    }

    const idempotencyKey =
      req.headers.get('Idempotency-Key') || `prog-${randomUUID()}`;

    const result = recordTaskProgress(profileId, {
      taskId: parsed.data.roadmapTaskId,
      status: parsed.data.status,
      eventType: parsed.data.eventType,
      payload: parsed.data.payload,
      idempotencyKey,
    });
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
