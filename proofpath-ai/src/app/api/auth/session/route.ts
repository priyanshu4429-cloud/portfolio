import { NextRequest } from 'next/server';
import { z } from 'zod';
import { DEMO_PROFILE_ID, SECONDARY_TEST_PROFILE_ID } from '@/data/fixtures';
import {
  createNewProfileId,
  getAuthenticatedProfileId,
  SESSION_COOKIE_NAME,
  signProfileToken,
} from '@/lib/auth/session';
import { fail, handleRouteError, ok } from '@/lib/http/envelope';
import {
  createOrUpdateProfileAggregate,
  getOwnedAggregate,
  resetDemoAggregate,
} from '@/lib/repositories/store';

const SessionActionSchema = z.object({
  mode: z.enum(['demo', 'reset_demo', 'new_student', 'secondary_demo']),
  displayName: z.string().min(1).max(100).optional(),
});

export async function GET() {
  try {
    const profileId = await getAuthenticatedProfileId();
    if (!profileId) {
      return ok({ authenticated: false, profile: null });
    }
    try {
      const agg = getOwnedAggregate(profileId);
      return ok({ authenticated: true, profile: agg.profile });
    } catch {
      return ok({ authenticated: false, profile: null });
    }
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SessionActionSchema.safeParse(body);
    if (!parsed.success) {
      return fail('INVALID_INPUT', 'Invalid session request.', 400, parsed.error.issues);
    }

    let profileId: string;
    if (parsed.data.mode === 'demo') {
      profileId = DEMO_PROFILE_ID;
      getOwnedAggregate(profileId);
    } else if (parsed.data.mode === 'reset_demo') {
      profileId = DEMO_PROFILE_ID;
      resetDemoAggregate();
    } else if (parsed.data.mode === 'secondary_demo') {
      profileId = SECONDARY_TEST_PROFILE_ID;
      getOwnedAggregate(profileId);
    } else {
      profileId = createNewProfileId();
      createOrUpdateProfileAggregate(profileId, {
        displayName: parsed.data.displayName || 'Student',
        onboardingCompleted: false,
      });
    }

    const agg = getOwnedAggregate(profileId);
    const token = signProfileToken(profileId);
    const response = ok({ authenticated: true, profile: agg.profile });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE() {
  const response = ok({ authenticated: false });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
