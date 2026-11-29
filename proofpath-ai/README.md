# PROOFPATH AI — Evidence-Based AI Career Development Platform

PROOFPATH AI helps students understand what they actually know, what evidence supports their skills, what they need to learn next, and how to reach a realistic technology career goal—without fake hiring predictions, salary promises, or unverified resume inflation.

## Central Product Loop

`Student Claims → Evidence Collection → Skill Verification → Career Matching → Skill Dependencies → Adaptive Roadmap → Practical Proof → Progress Reassessment`

---

## Setup

```bash
cd proofpath-ai
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Supabase Production Persistence Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the full migration script:
   - `supabase/migrations/001_initial_schema.sql`
   This creates all 20 tables, foreign-key and tier-cap constraints, indexes, `updated_at` triggers, `validate_skill_dag(p_version)`, and Row Level Security (RLS) policies.
3. Copy `.env.example` to `.env.local` and set your Supabase credentials:
   - **Required for Supabase Persistence:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`
   - **Optional:** `GITHUB_TOKEN`, `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL`
4. **Security Warning:** Never commit `.env`, `.env.local`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, `GITHUB_TOKEN`, or `LLM_API_KEY` to Git. Keep `.env.example` with empty placeholders only.

### RLS & Ownership Model

- **Catalog Tables (`skill_taxonomy`, `career_roles`, `career_role_skills`, `skill_prerequisites`, `diagnostic_assessments`, `diagnostic_questions`):** Authenticated read-only; migration-only write.
- **Server-Authoritative Tables (`evidence_records`, `student_skill_states`, `roadmaps`, `roadmap_weeks`, `roadmap_tasks`, `diagnostic_submissions`, `progress_events`, `ai_generation_logs`):** Browser clients have `SELECT`-only RLS policies scoped to `profile_id = auth.uid()` (or parent join). Clients cannot directly insert or modify skill confidence, evidence scores, or roadmap allocations.
- **Server-Only Mutations:** All writes go through Next.js API routes → Zod validation → session ownership check → deterministic domain engines → server-only `SUPABASE_SERVICE_ROLE_KEY`.

### Local Server Mode Limitations

When Supabase credentials are not configured, the app runs in **Local Server Mode** (in-memory server store isolated by HMAC-signed HTTP-only cookies) and displays:
> `Local mode — progress resets when the server restarts.`

It never claims cloud persistence when Supabase is unavailable.

### Testing Persistence & Resetting Demo Data

- Run `npm run test` to execute all unit, security, and static SQL migration/failure-handling tests.
- To reset the seeded demo persona (**Aarav Mehta**), click **Reset Demo Persona** in the sidebar or **Reset Aarav Demo** on `/settings`.

---

## Environment Variables

See `.env.example`:

- `NEXT_PUBLIC_APP_URL` — Base URL (default `http://localhost:3000`)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Optional Supabase persistence
- `SESSION_SECRET` — HMAC secret for server session cookies
- `GITHUB_TOKEN` — Optional server-only GitHub PAT to raise public API rate limits
- `GITHUB_API_URL` — Defaults to `https://api.github.com`
- `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL` — Optional OpenAI-compatible JSON LLM provider (defaults to `mock` deterministic fallback)
- `ENABLE_LIVE_GITHUB` (`true` / `false`)
- `ENABLE_AI_ENRICHMENT` (`true` / `false`)
- `ENABLE_PERSISTENCE` (`true` / `false`)

---

## Layered Architecture

```text
Next.js App Router UI (no authoritative scoring or localStorage)
  → API Route Handlers (Auth, Rate Limit, Zod Validation, Envelope)
    → Application Services (Use-case orchestration & idempotency)
      → Pure Deterministic Domain Engines (evidence, confidence, matching, graph, roadmap, twin, progress)
        → Repository / Store Layer + Bounded External Adapters (GitHub, Resume, AI Orchestrator)
          → PostgreSQL + RLS (or Local Server Mode)
```

---

## Evidence Tiers & Scoring Formulas

| Tier | Meaning | Cap |
|---|---|---:|
| `T0_MISSING` | No signal observed | 0% |
| `T1_SELF_REPORTED` | Resume / checklist claim only | 25% |
| `T2_DIAGNOSTIC` | Rubric-graded scenario/debugging check | 55% |
| `T3_ARTIFACT` | Qualifying non-fork public GitHub repository | 80% |

- **T1:** `S_T1 = 20` when claimed, else `0`.
- **T2:** `r = passed / total`. If `r >= 0.5`, `round(25 + 30 * r)`, else `round(20 * r)`, capped at `55`. Diagnostics never create T3.
- **T3:** `S_repo = 35 + README(10) + tests/config(10) + deployedUrl(12) + 13 * decay`, plus `+8` when `>= 2` qualifying non-fork repos, capped at `80`.
  - Recency decay: `1.0` (`<= 90d`), `0.7` (`<= 180d`), `0.4` (`<= 365d`), `0.2` (`> 365d`).
- **Final Skill Confidence:** `C_s = max(S_T1, S_T2, S_T3)`.
- **Unverified Claim Flag:** `isClaimedUnverified = hasT1 && !hasT2 && !hasT3`.
- **Role Readiness:** `R = 100 * sum(weight * min(1, confidence / targetConfidence)) / sum(weight)`.
  - `R_verified`: same formula with T1-only treated as `0`.
  - `claimInflationGap = R - R_verified`.
- **Adaptive Roadmap:** `effectiveWeeklyHours = weeklyHours * 0.80`. Every week satisfies `allocatedHours <= availableBudgetHours`.

---

## Demo Walkthrough

1. Click **Explore Live Demo (Aarav Mehta)** on `/`.
2. Inspect `/dashboard` and `/passport`:
   - **React** and **JavaScript** are `T3 Artifact-Backed` with exact repository URLs (`aarav-demo/react-analytics-ui`, `aarav-demo/js-study-planner`).
   - **Docker** is `T1 Claimed-Only` (capped at 25%, `20%`) because `aarav-demo/docker-microservices-starter` is a **fork** and is deterministically excluded.
   - **Claim Inflation Gap** is visibly highlighted.
3. Visit `/graph` to inspect **Satisfied**, **Ready Next (Outer Fringe)**, **Blocked**, and **Claimed-Only** nodes, or toggle the **Accessible Table**.
4. Visit `/roadmap` to see the 10h/wk → **8.0h effective weekly budget** sprint schedule and test dragging the weekly hours slider.
5. Visit `/twin` to simulate upgrading Docker/TypeScript without mutating persisted state.
6. Visit `/proof-lab` to pass the Docker diagnostic (transitions Docker to `T2 Diagnostic`, max 55%) or audit `https://github.com/aarav-demo/docker-api-proof` (transitions Docker to `T3 Artifact-Backed`).

---

## Security & Known Limitations

- **Public-Only GitHub Scope:** Private repositories, offline work, coursework, NDA projects, and non-code skills are not visible. Absence of evidence never implies lack of ability.
- **No Code Execution:** Submitted repositories and diagnostic answers are treated as untrusted data and are never executed.
- **SSRF Guard:** Project audits accept only canonical `https://github.com/{owner}/{repo}` URLs.
- **No Hiring Predictions:** Readiness metrics measure technical evidence alignment only, never hiring probability, salaries, or guaranteed dates.
- **Local Server Mode:** In-memory server storage is used when Supabase env vars are not configured; data resets when the server restarts.
