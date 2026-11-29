import { NextRequest } from 'next/server';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { getOwnedAggregate } from '@/lib/repositories/store';
import { getPassportBundle } from '@/lib/services/platformService';

export async function GET(req: NextRequest) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`passport:${profileId}`, 60, 60_000)) {
      return fail('RATE_LIMITED', 'Too many passport requests.', 429);
    }

    const requestedProfileId = req.nextUrl.searchParams.get('profileId') ?? undefined;
    getOwnedAggregate(profileId, requestedProfileId);

    const bundle = getPassportBundle(profileId);
    return ok(bundle);
  } catch (err) {
    return handleRouteError(err);
  }
}
