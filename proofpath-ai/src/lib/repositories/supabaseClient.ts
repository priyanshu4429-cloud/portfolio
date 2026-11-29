import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedAdminClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) &&
    process.env.ENABLE_PERSISTENCE !== 'false'
  );
}

export function getSupabaseAdminClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'PERSISTENCE_UNAVAILABLE: Supabase persistence is not configured. Running in Local Server Mode.'
    );
  }
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return cachedAdminClient;
}

export function mapPersistenceError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === '42501') {
    return new Error('FORBIDDEN: Row-level security policy rejected this operation.');
  }
  if (code === '23503') {
    return new Error('INVALID_INPUT: Referenced catalog or profile record does not exist.');
  }
  if (code === '23505') {
    return new Error('INVALID_INPUT: Duplicate record or idempotency key conflict.');
  }
  if (code === '23514') {
    return new Error('INVALID_INPUT: Constraint check failed (tier cap or budget invariant).');
  }
  return new Error(
    'PERSISTENCE_UNAVAILABLE: Database operation failed safely with no partial state changes.'
  );
}
