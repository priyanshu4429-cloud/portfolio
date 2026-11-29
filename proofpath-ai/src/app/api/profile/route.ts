import { NextRequest } from 'next/server';
import { z } from 'zod';
import {
  createNewProfileId,
  getAuthenticatedProfileId,
  requireAuthenticatedProfileId,
  SESSION_COOKIE_NAME,
  signProfileToken,
} from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import {
  deleteOwnedAggregate,
  getOwnedAggregate,
} from '@/lib/repositories/store';
import {
  ensureHydratedAggregate,
  updateProfileAndPreferences,
} from '@/lib/services/platformService';

const UpdateProfileSchema = z.object({
  displayName: z.string().min(1).max(100),
  educationLevel: z.string().max(100).optional(),
  fieldOfStudy: z.string().max(100).optional(),
  githubUsername: z
    .union([z.string().regex(/^[A-Za-z0-9-]{1,39}$/), z.literal('')])
    .optional()
    .transform((v) => (v === '' ? undefined : v)),
  targetRoleId: z.string().min(1).max(60).optional(),
  interests: z.array(z.string().max(50)).max(10).optional(),
  weeklyHours: z.number().min(1).max(40).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`profile:get:${profileId}`, 60, 60_000)) {
      return fail('RATE_LIMITED', 'Too many profile requests.', 429);
    }
    const requestedId = req.nextUrl.searchParams.get('profileId') ?? undefined;
    if (requestedId && requestedId !== profileId) {
      getOwnedAggregate(profileId, requestedId);
    }
    const agg = await ensureHydratedAggregate(profileId);
    return ok(agg.profile);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    let profileId = await getAuthenticatedProfileId();
    let isNewSession = false;
    if (!profileId) {
      profileId = createNewProfileId();
      isNewSession = true;
    }

    if (!checkRateLimit(`profile:patch:${profileId}`, 20, 60_000)) {
      return fail('RATE_LIMITED', 'Too many profile updates.', 429);
    }

    const body = await req.json();
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid profile data.', 400, parsed.error.issues);
    }

    const profile = await updateProfileAndPreferences(profileId, parsed.data);
    const response = ok(profile);
    if (isNewSession) {
      response.cookies.set(SESSION_COOKIE_NAME, signProfileToken(profileId), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    return response;
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    const body = (await req.json().catch(() => ({}))) as { confirm?: boolean };
    if (body.confirm !== true) {
      return fail('INVALID_INPUT', 'Explicit confirmation is required to delete profile.', 400);
    }
    deleteOwnedAggregate(profileId);
    const response = ok({ deleted: true });
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (err) {
    return handleRouteError(err);
  }
}
