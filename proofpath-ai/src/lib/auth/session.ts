import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { DEMO_PROFILE_ID } from '@/data/fixtures';

export const SESSION_COOKIE_NAME = 'proofpath_session';

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'proofpath-local-dev-hmac-secret-change-in-prod'
  );
}

export function signProfileToken(profileId: string): string {
  const payload = Buffer.from(JSON.stringify({ pid: profileId, iat: Date.now() })).toString(
    'base64url'
  );
  const sig = createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyProfileToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      pid?: string;
    };
    return typeof decoded.pid === 'string' && decoded.pid.length > 0 ? decoded.pid : null;
  } catch {
    return null;
  }
}

export async function getAuthenticatedProfileId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyProfileToken(token);
}

export async function requireAuthenticatedProfileId(): Promise<string> {
  const pid = await getAuthenticatedProfileId();
  if (!pid) {
    throw new Error('UNAUTHORIZED: Authentication required.');
  }
  return pid;
}

export function createNewProfileId(): string {
  return randomUUID();
}

export function getDemoProfileId(): string {
  return DEMO_PROFILE_ID;
}
