import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { recordTaskProgress } from '@/lib/services/platformService';

const TaskStatusSchema = z.object({
  status: z.enum(['todo', 'in_progress', 'completed', 'skipped']),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`task:${profileId}`, 60, 60_000)) {
      return fail('RATE_LIMITED', 'Too many task updates.', 429);
    }

    const { taskId } = await context.params;
    const body = await req.json();
    const parsed = TaskStatusSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid task status.', 400, parsed.error.issues);
    }

    const eventType =
      parsed.data.status === 'completed'
        ? 'task_completed'
        : parsed.data.status === 'skipped'
        ? 'task_skipped'
        : 'task_started';

    const idempotencyKey =
      req.headers.get('Idempotency-Key') || `task-${taskId}-${parsed.data.status}-${randomUUID()}`;

    const result = recordTaskProgress(profileId, {
      taskId,
      status: parsed.data.status,
      eventType,
      idempotencyKey,
    });
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
