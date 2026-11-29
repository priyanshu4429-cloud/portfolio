import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { exportStudentPassport } from '@/lib/services/platformService';

export async function GET() {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`export:${profileId}`, 20, 60 * 60_000)) {
      return fail('RATE_LIMITED', 'Hourly export limit reached.', 429);
    }
    const exported = exportStudentPassport(profileId);
    return ok(exported);
  } catch (err) {
    return handleRouteError(err);
  }
}
