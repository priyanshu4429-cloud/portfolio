-- PROOFPATH AI — Initial PostgreSQL + Supabase RLS Migration
-- Authoritative schema from PROOFPATH_AI.brain v2.0

create extension if not exists pgcrypto;
create extension if not exists citext;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  education_level text,
  field_of_study text,
  github_username citext,
  target_role_id text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.student_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  interests jsonb not null default '[]',
  weekly_hours numeric(5,2) not null default 10 check (weekly_hours between 1 and 40),
  target_timeline_weeks integer check (target_timeline_weeks is null or target_timeline_weeks between 1 and 260),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.skill_taxonomy (
  id text primary key,
  label text not null,
  description text not null default '',
  domain text not null check (domain in ('frontend','backend','ai_ml','devops','cs_core')),
  synonyms jsonb not null default '[]',
  effort_hours jsonb not null,
  curated_docs_url text not null,
  taxonomy_version text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.career_roles (
  id text primary key,
  title text not null,
  description text not null,
  target_level text not null default 'Internship / Entry-Level',
  taxonomy_version text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.career_role_skills (
  role_id text not null references public.career_roles(id) on delete cascade,
  skill_id text not null references public.skill_taxonomy(id) on delete restrict,
  weight smallint not null check (weight between 1 and 3),
  target_confidence numeric(5,2) not null check (target_confidence between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (role_id, skill_id)
);

create table public.skill_prerequisites (
  skill_id text not null references public.skill_taxonomy(id) on delete cascade,
  prerequisite_skill_id text not null references public.skill_taxonomy(id) on delete restrict,
  rationale text not null,
  taxonomy_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (skill_id, prerequisite_skill_id, taxonomy_version),
  check (skill_id <> prerequisite_skill_id)
);

create table public.resume_documents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (source_type in ('pdf','text','pasted_text')),
  file_name text,
  mime_type text,
  file_size_bytes integer check (file_size_bytes is null or file_size_bytes between 1 and 5242880),
  extracted_text text not null,
  extraction_status text not null default 'completed',
  extraction_error text,
  content_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id, content_hash)
);

create table public.github_connections (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  username citext not null,
  provider_user_id bigint,
  status text not null default 'pending' check (status in ('pending','active','rate_limited','not_found','error')),
  last_synced_at timestamptz,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.github_repository_snapshots (
  id uuid primary key default gen_random_uuid(),
  github_connection_id uuid not null references public.github_connections(id) on delete cascade,
  provider_repo_id bigint not null,
  full_name text not null,
  html_url text not null,
  is_fork boolean not null,
  is_archived boolean not null default false,
  languages jsonb not null default '{}',
  topics jsonb not null default '[]',
  dependency_signals jsonb not null default '{}',
  has_readme boolean not null default false,
  has_tests_or_config boolean not null default false,
  has_deployed_url boolean not null default false,
  pushed_at timestamptz,
  content_hash text not null,
  fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(github_connection_id, provider_repo_id, content_hash)
);

create table public.evidence_records (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  skill_id text not null references public.skill_taxonomy(id) on delete restrict,
  tier text not null check (tier in ('T1_SELF_REPORTED','T2_DIAGNOSTIC','T3_ARTIFACT')),
  source text not null check (source in ('resume_text','self_checklist','diagnostic_rubric','github_repo','deployed_artifact')),
  verification_method text not null check (verification_method in ('self_declared','deterministic_api','rubric_eval')),
  reference_url text,
  source_key text not null,
  signals jsonb not null default '{}',
  score_contribution numeric(5,2) not null check(
    score_contribution >= 0 and (
      (tier = 'T1_SELF_REPORTED' and score_contribution <= 25) or
      (tier = 'T2_DIAGNOSTIC' and score_contribution <= 55) or
      (tier = 'T3_ARTIFACT' and score_contribution <= 80)
    )
  ),
  summary text not null,
  blind_spot_note text,
  observed_at timestamptz not null,
  engine_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id, source_key)
);

create table public.student_skill_states (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  skill_id text not null references public.skill_taxonomy(id) on delete restrict,
  highest_tier text not null check (highest_tier in ('T0_MISSING','T1_SELF_REPORTED','T2_DIAGNOSTIC','T3_ARTIFACT')),
  confidence numeric(5,2) not null check(
    confidence >= 0 and (
      (highest_tier = 'T0_MISSING' and confidence = 0) or
      (highest_tier = 'T1_SELF_REPORTED' and confidence <= 25) or
      (highest_tier = 'T2_DIAGNOSTIC' and confidence <= 55) or
      (highest_tier = 'T3_ARTIFACT' and confidence <= 80)
    )
  ),
  is_claimed_unverified boolean not null default false,
  explanation text not null,
  calculated_at timestamptz not null default now(),
  engine_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(profile_id, skill_id)
);

create table public.diagnostic_assessments (
  id uuid primary key default gen_random_uuid(),
  skill_id text not null references public.skill_taxonomy(id),
  title text not null,
  version text not null,
  rubric jsonb not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(skill_id, version)
);

create table public.diagnostic_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.diagnostic_assessments(id) on delete cascade,
  criterion_id text not null,
  prompt text not null,
  max_response_chars integer not null default 2000,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(assessment_id, criterion_id)
);

create table public.diagnostic_submissions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  assessment_id uuid not null references public.diagnostic_assessments(id),
  answers jsonb not null,
  rubric_result jsonb not null,
  passed boolean not null,
  resulting_score numeric(5,2) not null check(resulting_score between 0 and 55),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role_id text not null references public.career_roles(id),
  weekly_hours numeric(5,2) not null check(weekly_hours between 1 and 40),
  effective_weekly_hours numeric(5,2) not null,
  status text not null check(status in ('draft','active','archived')),
  input_hash text not null,
  engine_version text not null,
  taxonomy_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roadmap_weeks (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps(id) on delete cascade,
  week_number integer not null check(week_number > 0),
  allocated_hours numeric(5,2) not null check(allocated_hours >= 0),
  available_budget_hours numeric(5,2) not null check(available_budget_hours >= 0),
  focus_skill_ids jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(roadmap_id, week_number),
  check(allocated_hours <= available_budget_hours)
);

create table public.roadmap_tasks (
  id uuid primary key default gen_random_uuid(),
  roadmap_week_id uuid not null references public.roadmap_weeks(id) on delete cascade,
  skill_id text not null references public.skill_taxonomy(id),
  title text not null,
  description text,
  estimated_hours numeric(5,2) not null check(estimated_hours > 0),
  proof_checkpoint text not null,
  resource_url text not null,
  status text not null default 'todo' check (status in ('todo','in_progress','completed','skipped')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.progress_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  roadmap_task_id uuid references public.roadmap_tasks(id) on delete set null,
  event_type text not null check (event_type in ('task_started','task_completed','task_skipped','proof_submitted','reassessment')),
  payload jsonb not null default '{}',
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id, idempotency_key)
);

create table public.career_simulations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role_ids jsonb not null,
  weekly_hours numeric(5,2) not null check(weekly_hours between 1 and 40),
  hypothetical_upgrades jsonb not null default '[]',
  result jsonb not null,
  is_persisted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_generation_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  operation text not null,
  provider text not null,
  model text,
  request_hash text not null,
  response_schema text not null,
  status text not null check (status in ('success','timeout','invalid','fallback','error')),
  latency_ms integer,
  validation_errors jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes
create index idx_evidence_records_profile_skill on public.evidence_records(profile_id, skill_id);
create index idx_student_skill_states_profile on public.student_skill_states(profile_id);
create index idx_roadmaps_profile_created on public.roadmaps(profile_id, created_at desc);
create index idx_progress_events_profile_created on public.progress_events(profile_id, created_at desc);
create index idx_github_snapshots_conn_fetched on public.github_repository_snapshots(github_connection_id, fetched_at desc);
create index idx_career_role_skills_skill on public.career_role_skills(skill_id);
create index idx_skill_prerequisites_prereq on public.skill_prerequisites(prerequisite_skill_id);

-- Updated_at triggers
do $$
declare
  tbl text;
begin
  for tbl in
    select unnest(array[
      'profiles','student_preferences','skill_taxonomy','career_roles','career_role_skills',
      'skill_prerequisites','resume_documents','github_connections','github_repository_snapshots',
      'evidence_records','student_skill_states','diagnostic_assessments','diagnostic_questions',
      'diagnostic_submissions','roadmaps','roadmap_weeks','roadmap_tasks','progress_events',
      'career_simulations','ai_generation_logs'
    ])
  loop
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();', tbl, tbl);
  end loop;
end;
$$;

-- Graph cycle validator function
create or replace function public.validate_skill_dag(p_version text)
returns boolean
language plpgsql
as $$
declare
  has_cycle boolean;
begin
  with recursive walk(skill_id, prerequisite_skill_id, path, cycle) as (
    select sp.skill_id, sp.prerequisite_skill_id, array[sp.skill_id, sp.prerequisite_skill_id], sp.skill_id = sp.prerequisite_skill_id
    from public.skill_prerequisites sp
    where sp.taxonomy_version = p_version
    union all
    select sp.skill_id, sp.prerequisite_skill_id, w.path || sp.prerequisite_skill_id, sp.prerequisite_skill_id = any(w.path)
    from public.skill_prerequisites sp
    join walk w on w.prerequisite_skill_id = sp.skill_id
    where sp.taxonomy_version = p_version and not w.cycle
  )
  select exists(select 1 from walk where cycle) into has_cycle;

  if has_cycle then
    raise exception 'GRAPH_INVALID: Cycle detected in skill_prerequisites for version %', p_version;
  end if;
  return true;
end;
$$;

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.student_preferences enable row level security;
alter table public.resume_documents enable row level security;
alter table public.github_connections enable row level security;
alter table public.github_repository_snapshots enable row level security;
alter table public.evidence_records enable row level security;
alter table public.student_skill_states enable row level security;
alter table public.diagnostic_submissions enable row level security;
alter table public.roadmaps enable row level security;
alter table public.roadmap_weeks enable row level security;
alter table public.roadmap_tasks enable row level security;
alter table public.progress_events enable row level security;
alter table public.career_simulations enable row level security;
alter table public.ai_generation_logs enable row level security;

-- Catalog tables: authenticated read only
alter table public.skill_taxonomy enable row level security;
alter table public.career_roles enable row level security;
alter table public.career_role_skills enable row level security;
alter table public.skill_prerequisites enable row level security;
alter table public.diagnostic_assessments enable row level security;
alter table public.diagnostic_questions enable row level security;

create policy catalog_skill_taxonomy_read on public.skill_taxonomy for select to authenticated using (true);
create policy catalog_career_roles_read on public.career_roles for select to authenticated using (true);
create policy catalog_career_role_skills_read on public.career_role_skills for select to authenticated using (true);
create policy catalog_skill_prerequisites_read on public.skill_prerequisites for select to authenticated using (true);
create policy catalog_diagnostic_assessments_read on public.diagnostic_assessments for select to authenticated using (true);
create policy catalog_diagnostic_questions_read on public.diagnostic_questions for select to authenticated using (true);

-- Student-owned policies (server-authoritative tables are SELECT-only for browser clients)
create policy profiles_own on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy preferences_own on public.student_preferences for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy resumes_own_select on public.resume_documents for select using (profile_id = auth.uid());
create policy github_connections_own_select on public.github_connections for select using (profile_id = auth.uid());
create policy github_snapshots_own on public.github_repository_snapshots for select using (
  exists (select 1 from public.github_connections c where c.id = github_repository_snapshots.github_connection_id and c.profile_id = auth.uid())
);
create policy evidence_own_select on public.evidence_records for select using (profile_id = auth.uid());
create policy skill_states_own_select on public.student_skill_states for select using (profile_id = auth.uid());
create policy diagnostic_submissions_own on public.diagnostic_submissions for select using (profile_id = auth.uid());
create policy roadmaps_own_select on public.roadmaps for select using (profile_id = auth.uid());
create policy roadmap_weeks_own on public.roadmap_weeks for select using (
  exists (select 1 from public.roadmaps r where r.id = roadmap_weeks.roadmap_id and r.profile_id = auth.uid())
);
create policy roadmap_tasks_own on public.roadmap_tasks for select using (
  exists (
    select 1 from public.roadmap_weeks w
    join public.roadmaps r on r.id = w.roadmap_id
    where w.id = roadmap_tasks.roadmap_week_id and r.profile_id = auth.uid()
  )
);
create policy progress_events_own on public.progress_events for select using (profile_id = auth.uid());
create policy career_simulations_own on public.career_simulations for select using (profile_id = auth.uid());
create policy ai_logs_own_select on public.ai_generation_logs for select using (profile_id = auth.uid());

-- Explicit role grants (RLS remains enforced for authenticated clients; service_role is server-only)
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on public.profiles, public.student_preferences to authenticated;
