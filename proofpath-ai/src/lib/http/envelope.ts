import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ENGINE_VERSION, TAXONOMY_VERSION } from '@/data/skills';
import { ApiErrorCode, ApiFailure, ApiSuccess } from '@/lib/types/api';

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

export function getPersistenceMode(): 'supabase' | 'local_server_memory' {
  const hasSupabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) &&
    process.env.ENABLE_PERSISTENCE !== 'false';
  return hasSupabase ? 'supabase' : 'local_server_memory';
}

export function ok<T>(data: T, status: number = 200): NextResponse<ApiSuccess<T>> {
  return NextResponse.json(
    {
      data,
      meta: {
        requestId: randomUUID(),
        engineVersion: ENGINE_VERSION,
        taxonomyVersion: TAXONOMY_VERSION,
        persistenceMode: getPersistenceMode(),
      },
      error: null,
    },
    { status }
  );
}

export function fail(
  code: ApiErrorCode,
  message: string,
  status: number,
  details?: unknown
): NextResponse<ApiFailure> {
  return NextResponse.json(
    {
      data: null,
      meta: {
        requestId: randomUUID(),
      },
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status }
  );
}

export function handleRouteError(err: unknown): NextResponse<ApiFailure> {
  const msg = err instanceof Error ? err.message : 'Unexpected server error';

  if (msg.startsWith('UNAUTHORIZED:')) {
    return fail('UNAUTHORIZED', msg.replace('UNAUTHORIZED:', '').trim(), 401);
  }
  if (msg.startsWith('FORBIDDEN:')) {
    return fail('FORBIDDEN', msg.replace('FORBIDDEN:', '').trim(), 403);
  }
  if (msg.startsWith('NOT_FOUND:')) {
    return fail('NOT_FOUND', msg.replace('NOT_FOUND:', '').trim(), 404);
  }
  if (msg.startsWith('INVALID_INPUT:')) {
    return fail('INVALID_INPUT', msg.replace('INVALID_INPUT:', '').trim(), 400);
  }
  if (msg.startsWith('GITHUB_NOT_FOUND:')) {
    return fail('GITHUB_NOT_FOUND', msg.replace('GITHUB_NOT_FOUND:', '').trim(), 404);
  }
  if (msg.startsWith('GITHUB_RATE_LIMIT:')) {
    return fail('GITHUB_RATE_LIMIT', msg.replace('GITHUB_RATE_LIMIT:', '').trim(), 429);
  }
  if (msg.startsWith('GITHUB_UNAVAILABLE:')) {
    return fail('GITHUB_UNAVAILABLE', msg.replace('GITHUB_UNAVAILABLE:', '').trim(), 503);
  }
  if (msg.startsWith('RESUME_EXTRACTION_FAILED:')) {
    return fail(
      'RESUME_EXTRACTION_FAILED',
      msg.replace('RESUME_EXTRACTION_FAILED:', '').trim(),
      422
    );
  }
  if (msg.startsWith('GRAPH_INVALID:')) {
    return fail('GRAPH_INVALID', msg.replace('GRAPH_INVALID:', '').trim(), 500);
  }
  if (msg.startsWith('PERSISTENCE_UNAVAILABLE:')) {
    return fail(
      'PERSISTENCE_UNAVAILABLE',
      msg.replace('PERSISTENCE_UNAVAILABLE:', '').trim(),
      503
    );
  }

  return fail('INTERNAL_ERROR', 'An internal error occurred.', 500);
}
