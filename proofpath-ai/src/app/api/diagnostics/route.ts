import { DIAGNOSTIC_CATALOG } from '@/data/diagnostics';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { handleRouteError, ok } from '@/lib/http/envelope';

export async function GET() {
  try {
    await requireAuthenticatedProfileId();
    return ok(DIAGNOSTIC_CATALOG);
  } catch (err) {
    return handleRouteError(err);
  }
}
