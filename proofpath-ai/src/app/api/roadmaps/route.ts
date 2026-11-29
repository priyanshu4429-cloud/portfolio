import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { recalculateRoadmap } from '@/lib/services/platformService';

const RoadmapInputSchema = z.object({
  roleId: z.string().min(1),
  weeklyHours: z.number().min(1).max(40),
  completedTaskIds: z.array(z.string()).max(200).default([]),
});

export async function POST(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`roadmaps:${profileId}`, 20, 60_000)) {
      return fail('RATE_LIMITED', 'Too many roadmap recalculations.', 429);
    }

    const body = await req.json();
    const parsed = RoadmapInputSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid roadmap parameters.', 400, parsed.error.issues);
    }

    const roadmap = recalculateRoadmap(profileId, parsed.data);
    return ok(roadmap);
  } catch (err) {
    return handleRouteError(err);
  }
}
