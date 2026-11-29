import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { recommendCareers } from '@/lib/services/platformService';

export async function POST() {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`careers:rec:${profileId}`, 30, 60_000)) {
      return fail('RATE_LIMITED', 'Too many career recommendation requests.', 429);
    }
    const matches = await recommendCareers(profileId);
    return ok(matches);
  } catch (err) {
    return handleRouteError(err);
  }
}
