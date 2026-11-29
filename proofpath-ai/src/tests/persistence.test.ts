import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { handleRouteError } from '@/lib/http/envelope';
import {
  getSupabaseAdminClient,
  isSupabaseConfigured,
  mapPersistenceError,
} from '@/lib/repositories/supabaseClient';

const REQUIRED_TABLES = [
  'profiles',
  'student_preferences',
  'career_roles',
  'career_role_skills',
  'skill_taxonomy',
  'skill_prerequisites',
  'student_skill_states',
  'evidence_records',
  'resume_documents',
  'github_connections',
  'github_repository_snapshots',
  'diagnostic_assessments',
  'diagnostic_questions',
  'diagnostic_submissions',
  'roadmaps',
  'roadmap_weeks',
  'roadmap_tasks',
  'progress_events',
  'career_simulations',
  'ai_generation_logs',
];

describe('SQL Migration Static Verification & Persistence Failure Handling', () => {
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/001_initial_schema.sql');
  const sql = readFileSync(sqlPath, 'utf8');

  it('defines all 20 required tables with RLS enabled and updated_at triggers', () => {
    for (const tbl of REQUIRED_TABLES) {
      expect(sql).toContain(`create table public.${tbl}`);
      expect(sql).toContain(`alter table public.${tbl} enable row level security`);
      expect(sql).toContain(`'${tbl}'`);
    }
    expect(sql).toContain('create or replace function public.set_updated_at()');
  });

  it('enforces DAG cycle validation, self-edge rejection, budget invariant, and tier caps', () => {
    expect(sql).toContain('check (skill_id <> prerequisite_skill_id)');
    expect(sql).toContain('create or replace function public.validate_skill_dag');
    expect(sql).toContain('check(allocated_hours <= available_budget_hours)');
    expect(sql).toContain("tier = 'T1_SELF_REPORTED' and score_contribution <= 25");
    expect(sql).toContain("tier = 'T2_DIAGNOSTIC' and score_contribution <= 55");
    expect(sql).toContain("tier = 'T3_ARTIFACT' and score_contribution <= 80");
    expect(sql).toContain('unique(profile_id, idempotency_key)');
  });

  it('prevents direct browser writes on server-authoritative evidence, states, and roadmaps', () => {
    expect(sql).not.toContain('create policy evidence_own_insert');
    expect(sql).toContain('create policy evidence_own_select on public.evidence_records for select');
    expect(sql).toContain('create policy skill_states_own_select on public.student_skill_states for select');
    expect(sql).toContain('create policy roadmaps_own_select on public.roadmaps for select');
  });

  it('handles unconfigured Supabase safely with PERSISTENCE_UNAVAILABLE (503) and no secret leak', async () => {
    expect(isSupabaseConfigured()).toBe(false);
    let caught: unknown;
    try {
      getSupabaseAdminClient();
    } catch (err) {
      caught = err;
    }
    const res = handleRouteError(caught);
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error.code).toBe('PERSISTENCE_UNAVAILABLE');
  });

  it('maps PostgreSQL RLS (42501), FK (23503), unique (23505), and check (23514) errors safely', async () => {
    const rlsRes = handleRouteError(mapPersistenceError({ code: '42501', message: 'secret detail' }));
    expect(rlsRes.status).toBe(403);
    expect((await rlsRes.json()).error.message).not.toContain('secret detail');

    const fkRes = handleRouteError(mapPersistenceError({ code: '23503' }));
    expect(fkRes.status).toBe(400);

    const dupRes = handleRouteError(mapPersistenceError({ code: '23505' }));
    expect(dupRes.status).toBe(400);

    const capRes = handleRouteError(mapPersistenceError({ code: '23514' }));
    expect(capRes.status).toBe(400);

    const genericRes = handleRouteError(mapPersistenceError({ code: 'XX000', message: 'internal sql' }));
    expect(genericRes.status).toBe(503);
    expect((await genericRes.json()).error.message).not.toContain('internal sql');
  });
});
