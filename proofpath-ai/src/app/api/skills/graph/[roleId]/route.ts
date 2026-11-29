import { NextRequest } from 'next/server';
import { requireAuthenticatedProfileId } from '@/lib/auth/session';
import { checkRateLimit, fail, handleRouteError, ok } from '@/lib/http/envelope';
import { getRoleDependencyGraph } from '@/lib/services/platformService';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ roleId: string }> }
) {
  try {
    const profileId = await requireAuthenticatedProfileId();
    if (!checkRateLimit(`graph:${profileId}`, 60, 60_000)) {
      return fail('RATE_LIMITED', 'Too many graph requests.', 429);
    }
    const { roleId } = await context.params;
    const graph = getRoleDependencyGraph(profileId, roleId);
    return ok(graph);
  } catch (err) {
    return handleRouteError(err);
  }
}
