import { ROLE_CATALOG } from '@/data/roles';
import { SKILL_CATALOG, TAXONOMY_VERSION } from '@/data/skills';
import { reconcileStudentSkillStates } from '@/lib/engines/confidence';
import { ProfileAggregate } from '@/lib/repositories/store';
import {
  getSupabaseAdminClient,
  isSupabaseConfigured,
  mapPersistenceError,
} from '@/lib/repositories/supabaseClient';
import {
  EvidenceRecord,
  GitHubRepoSnapshot,
  RoadmapPlan,
  StudentProfile,
} from '@/lib/types/domain';

let catalogSeeded = false;

export async function ensureSupabaseCatalogSeeded(): Promise<void> {
  if (!isSupabaseConfigured() || catalogSeeded) return;
  const admin = getSupabaseAdminClient();

  const skillRows = SKILL_CATALOG.map((s) => ({
    id: s.id,
    label: s.label,
    description: s.description,
    domain: s.domain,
    synonyms: s.synonyms,
    effort_hours: s.effortHours,
    curated_docs_url: s.curatedDocsUrl,
    taxonomy_version: TAXONOMY_VERSION,
    is_active: true,
  }));

  const { error: skillErr } = await admin
    .from('skill_taxonomy')
    .upsert(skillRows, { onConflict: 'id' });
  if (skillErr) throw mapPersistenceError(skillErr);

  const roleRows = ROLE_CATALOG.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    target_level: r.targetLevel,
    taxonomy_version: TAXONOMY_VERSION,
    is_active: true,
  }));

  const { error: roleErr } = await admin
    .from('career_roles')
    .upsert(roleRows, { onConflict: 'id' });
  if (roleErr) throw mapPersistenceError(roleErr);

  const roleSkillRows = ROLE_CATALOG.flatMap((r) =>
    r.requirements.map((req) => ({
      role_id: r.id,
      skill_id: req.skillId,
      weight: req.weight,
      target_confidence: req.targetConfidence,
    }))
  );

  const { error: rsErr } = await admin
    .from('career_role_skills')
    .upsert(roleSkillRows, { onConflict: 'role_id,skill_id' });
  if (rsErr) throw mapPersistenceError(rsErr);

  const prereqRows = SKILL_CATALOG.flatMap((s) =>
    s.prerequisites.map((p) => ({
      skill_id: s.id,
      prerequisite_skill_id: p.skillId,
      rationale: p.rationale,
      taxonomy_version: TAXONOMY_VERSION,
    }))
  );

  if (prereqRows.length > 0) {
    const { error: pErr } = await admin
      .from('skill_prerequisites')
      .upsert(prereqRows, { onConflict: 'skill_id,prerequisite_skill_id,taxonomy_version' });
    if (pErr) throw mapPersistenceError(pErr);
  }

  catalogSeeded = true;
}

async function ensureAuthUserExists(profileId: string): Promise<void> {
  const admin = getSupabaseAdminClient();
  const { data } = await admin.auth.admin.getUserById(profileId);
  if (!data?.user) {
    await admin.auth.admin.createUser({
      id: profileId,
      email: `student-${profileId}@proofpath.local`,
      email_confirm: true,
    });
  }
}

export async function syncProfileToSupabase(agg: ProfileAggregate): Promise<void> {
  if (!isSupabaseConfigured()) return;
  await ensureSupabaseCatalogSeeded();
  const admin = getSupabaseAdminClient();
  await ensureAuthUserExists(agg.profile.id);

  const { error: pErr } = await admin.from('profiles').upsert({
    id: agg.profile.id,
    display_name: agg.profile.displayName,
    education_level: agg.profile.educationLevel ?? null,
    field_of_study: agg.profile.fieldOfStudy ?? null,
    github_username: agg.profile.githubUsername ?? null,
    target_role_id: agg.profile.targetRoleId,
    onboarding_completed: agg.profile.onboardingCompleted,
  });
  if (pErr) throw mapPersistenceError(pErr);

  const { error: prefErr } = await admin.from('student_preferences').upsert({
    profile_id: agg.profile.id,
    interests: agg.profile.interests,
    weekly_hours: agg.profile.weeklyHours,
    target_timeline_weeks: agg.profile.targetTimelineWeeks ?? null,
  });
  if (prefErr) throw mapPersistenceError(prefErr);
}

export async function syncEvidenceAndStatesToSupabase(agg: ProfileAggregate): Promise<void> {
  if (!isSupabaseConfigured()) return;
  await syncProfileToSupabase(agg);
  const admin = getSupabaseAdminClient();

  if (agg.evidenceRecords.length > 0) {
    const rows = agg.evidenceRecords.map((e) => ({
      profile_id: agg.profile.id,
      skill_id: e.skillId,
      tier: e.tier,
      source: e.source,
      verification_method: e.verificationMethod,
      reference_url: e.referenceUrl ?? null,
      source_key: e.sourceKey,
      signals: e.signals,
      score_contribution: e.scoreContribution,
      summary: e.summary,
      blind_spot_note: e.blindSpotNote ?? null,
      observed_at: e.observedAt,
      engine_version: e.engineVersion,
    }));
    const { error } = await admin
      .from('evidence_records')
      .upsert(rows, { onConflict: 'profile_id,source_key' });
    if (error) throw mapPersistenceError(error);
  }

  const stateRows = agg.skillStates
    .filter((s) => s.highestTier !== 'T0_MISSING')
    .map((s) => ({
      profile_id: agg.profile.id,
      skill_id: s.skillId,
      highest_tier: s.highestTier,
      confidence: s.confidence,
      is_claimed_unverified: s.isClaimedUnverified,
      explanation: s.explanation,
      calculated_at: s.calculatedAt,
      engine_version: s.engineVersion,
    }));

  if (stateRows.length > 0) {
    const { error } = await admin
      .from('student_skill_states')
      .upsert(stateRows, { onConflict: 'profile_id,skill_id' });
    if (error) throw mapPersistenceError(error);
  }
}

export async function syncRoadmapToSupabase(agg: ProfileAggregate): Promise<void> {
  if (!isSupabaseConfigured() || !agg.roadmap) return;
  await syncProfileToSupabase(agg);
  const admin = getSupabaseAdminClient();
  const r = agg.roadmap;

  await admin.from('roadmaps').delete().eq('profile_id', agg.profile.id);

  const { data: insertedRoadmap, error: rErr } = await admin
    .from('roadmaps')
    .insert({
      profile_id: agg.profile.id,
      role_id: r.roleId,
      weekly_hours: r.weeklyHours,
      effective_weekly_hours: r.effectiveWeeklyHours,
      status: 'active',
      input_hash: r.inputHash,
      engine_version: r.engineVersion,
      taxonomy_version: r.taxonomyVersion,
    })
    .select('id')
    .single();
  if (rErr || !insertedRoadmap) throw mapPersistenceError(rErr);

  for (const w of r.weeks) {
    const { data: insertedWeek, error: wErr } = await admin
      .from('roadmap_weeks')
      .insert({
        roadmap_id: insertedRoadmap.id,
        week_number: w.weekNumber,
        allocated_hours: w.allocatedHours,
        available_budget_hours: w.availableBudgetHours,
        focus_skill_ids: w.focusSkills,
      })
      .select('id')
      .single();
    if (wErr || !insertedWeek) throw mapPersistenceError(wErr);

    if (w.tasks.length > 0) {
      const taskRows = w.tasks.map((t) => ({
        roadmap_week_id: insertedWeek.id,
        skill_id: t.skillId,
        title: t.title,
        description: t.description ?? null,
        estimated_hours: t.estimatedHours,
        proof_checkpoint: t.proofCheckpoint,
        resource_url: t.resourceUrl,
        status: t.status,
        completed_at: t.completedAt ?? null,
      }));
      const { error: tErr } = await admin.from('roadmap_tasks').insert(taskRows);
      if (tErr) throw mapPersistenceError(tErr);
    }
  }
}

export async function hydrateAggregateFromSupabase(
  profileId: string
): Promise<ProfileAggregate | null> {
  if (!isSupabaseConfigured()) return null;
  const admin = getSupabaseAdminClient();

  const { data: prof } = await admin
    .from('profiles')
    .select('*')
    .eq('id', profileId)
    .maybeSingle();
  if (!prof) return null;

  const { data: prefs } = await admin
    .from('student_preferences')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle();

  const { data: evRows } = await admin
    .from('evidence_records')
    .select('*')
    .eq('profile_id', profileId);

  const evidenceRecords: EvidenceRecord[] = (evRows ?? []).map((e) => ({
    id: e.id,
    profileId: e.profile_id,
    skillId: e.skill_id,
    tier: e.tier,
    source: e.source,
    verificationMethod: e.verification_method,
    referenceUrl: e.reference_url ?? undefined,
    sourceKey: e.source_key,
    signals: e.signals ?? {},
    scoreContribution: Number(e.score_contribution),
    observedAt: e.observed_at,
    summary: e.summary,
    blindSpotNote: e.blind_spot_note ?? undefined,
    engineVersion: e.engine_version,
  }));

  const skillStates = reconcileStudentSkillStates(profileId, evidenceRecords);

  const profile: StudentProfile = {
    id: prof.id,
    displayName: prof.display_name,
    educationLevel: prof.education_level ?? undefined,
    fieldOfStudy: prof.field_of_study ?? undefined,
    githubUsername: prof.github_username ?? undefined,
    targetRoleId: prof.target_role_id || 'fullstack_ai_engineer',
    interests: prefs?.interests ?? [],
    weeklyHours: prefs?.weekly_hours ? Number(prefs.weekly_hours) : 10,
    targetTimelineWeeks: prefs?.target_timeline_weeks ?? undefined,
    onboardingCompleted: Boolean(prof.onboarding_completed),
    createdAt: prof.created_at,
    updatedAt: prof.updated_at,
  };

  let roadmap: RoadmapPlan | null = null;
  const { data: rmRow } = await admin
    .from('roadmaps')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (rmRow) {
    const { data: wkRows } = await admin
      .from('roadmap_weeks')
      .select('*')
      .eq('roadmap_id', rmRow.id)
      .order('week_number', { ascending: true });

    const weeks = [];
    for (const w of wkRows ?? []) {
      const { data: tRows } = await admin
        .from('roadmap_tasks')
        .select('*')
        .eq('roadmap_week_id', w.id);
      weeks.push({
        id: w.id,
        weekNumber: w.week_number,
        allocatedHours: Number(w.allocated_hours),
        availableBudgetHours: Number(w.available_budget_hours),
        focusSkills: w.focus_skill_ids ?? [],
        tasks: (tRows ?? []).map((t) => ({
          id: t.id,
          skillId: t.skill_id,
          skillLabel: SKILL_CATALOG.find((s) => s.id === t.skill_id)?.label ?? t.skill_id,
          title: t.title,
          description: t.description ?? undefined,
          estimatedHours: Number(t.estimated_hours),
          proofCheckpoint: t.proof_checkpoint,
          resourceUrl: t.resource_url,
          status: t.status,
          completedAt: t.completed_at ?? undefined,
        })),
      });
    }

    const totalAllocated = weeks.reduce((s, w) => s + w.allocatedHours, 0);
    roadmap = {
      id: rmRow.id,
      profileId,
      roleId: rmRow.role_id,
      weeklyHours: Number(rmRow.weekly_hours),
      effectiveWeeklyHours: Number(rmRow.effective_weekly_hours),
      totalAllocatedHours: totalAllocated,
      totalWeeks: weeks.length,
      effortRange: { min: totalAllocated, typical: totalAllocated, max: totalAllocated },
      weekRange: { min: weeks.length, typical: weeks.length, max: weeks.length },
      weeks,
      inputHash: rmRow.input_hash,
      engineVersion: rmRow.engine_version,
      taxonomyVersion: rmRow.taxonomy_version,
      createdAt: rmRow.created_at,
    };
  }

  const snapshots: GitHubRepoSnapshot[] = [];
  return {
    profile,
    resumeText: '',
    githubConnection: profile.githubUsername
      ? {
          username: profile.githubUsername,
          status: 'active',
          excludedForksCount: 0,
          excludedForks: [],
          snapshots,
        }
      : null,
    evidenceRecords,
    skillStates,
    roadmap,
    diagnosticSubmissions: [],
    progressEvents: [],
    idempotencyCache: new Map(),
  };
}
