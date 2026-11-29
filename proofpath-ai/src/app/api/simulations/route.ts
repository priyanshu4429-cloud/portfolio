import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { runCareerSimulation } from '@/lib/services/platformService';

const SimulationSchema = z.object({
  weeklyHours: z.number().min(1).max(40),
  hypotheticalSkillIds: z.array(z.string()).max(20).default([]),
  roleIds: z.array(z.string()).max(5).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`sim:${profileId}`, 60, 60_000)) {
      return fail('RATE_LIMITED', 'Too many simulation requests.', 429);
    }

    const body = await req.json();
    const parsed = SimulationSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid simulation parameters.', 400, parsed.error.issues);
    }

    const result = runCareerSimulation(profileId, parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
