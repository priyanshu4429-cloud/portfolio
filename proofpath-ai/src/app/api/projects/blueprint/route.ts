import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { createGapBlueprint } from '@/lib/services/platformService';

const BlueprintInputSchema = z.object({
  roleId: z.string().optional(),
  skillIds: z.array(z.string()).max(3).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`blueprint:${profileId}`, 15, 60 * 60_000)) {
      return fail('RATE_LIMITED', 'Hourly blueprint generation limit reached.', 429);
    }

    const body = await req.json().catch(() => ({}));
    const parsed = BlueprintInputSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid blueprint parameters.', 400, parsed.error.issues);
    }

    const blueprint = await createGapBlueprint(profileId, parsed.data);
    return ok(blueprint);
  } catch (err) {
    return handleRouteError(err);
  }
}
