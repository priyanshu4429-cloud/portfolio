import { ROLE_CATALOG } from '@/data/roles';
import { SKILL_CATALOG } from '@/data/skills';
import { ok } from '@/lib/http/envelope';

export async function GET() {
  return ok({
    roles: ROLE_CATALOG,
    skills: SKILL_CATALOG,
  });
}
