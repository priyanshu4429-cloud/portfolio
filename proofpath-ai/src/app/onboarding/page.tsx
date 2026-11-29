'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { LimitationsBanner } from '@/components/ui/LimitationsBanner';
import { PageHeader } from '@/components/ui/PageHeader';
import { ROLE_CATALOG } from '@/data/roles';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Sparkles } from 'lucide-react';

const STEPS = ['Profile', 'Career DNA', 'Evidence', 'Time Budget'];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  const [displayName, setDisplayName] = useState('');
  const [educationLevel, setEducationLevel] = useState('B.Tech Computer Science');
  const [fieldOfStudy, setFieldOfStudy] = useState('Computer Science & Engineering');

  const [interestsText, setInterestsText] = useState('Full-Stack Web, AI Engineering');
  const [targetRoleId, setTargetRoleId] = useState('fullstack_ai_engineer');
  const [exploreMode, setExploreMode] = useState(false);

  const [resumeText, setResumeText] = useState('');
  const [githubUsername, setGithubUsername] = useState('');

  const [weeklyHours, setWeeklyHours] = useState(10);

  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function validateStep(): boolean {
    setErrorMsg(null);
    if (step === 0 && !displayName.trim()) {
      setErrorMsg('Please enter your display name to continue.');
      return false;
    }
    if (
      step === 2 &&
      githubUsername.trim() &&
      !/^[A-Za-z0-9-]{1,39}$/.test(githubUsername.trim())
    ) {
      setErrorMsg('GitHub username must be 1–39 alphanumeric characters or hyphens.');
      return false;
    }
    return true;
  }

  function handleNext() {
    if (!validateStep()) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  async function handleLaunchDemo() {
    setSubmitting(true);
    try {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'reset_demo' }),
      });
      router.push('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit() {
    if (!validateStep()) return;
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg('Creating student session...');

    try {
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'new_student', displayName: displayName.trim() }),
      });
      if (!sessionRes.ok) throw new Error('Failed to initialize session.');

      setStatusMsg('Saving profile & preferences...');
      const interests = interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const profRes = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          educationLevel: educationLevel.trim() || undefined,
          fieldOfStudy: fieldOfStudy.trim() || undefined,
          interests,
          targetRoleId,
          weeklyHours: Number(weeklyHours),
          githubUsername: githubUsername.trim() || undefined,
        }),
      });
      const profJson = await profRes.json();
      if (!profRes.ok) {
        throw new Error(profJson.error?.message || 'Failed to save profile.');
      }

      if (resumeText.trim().length >= 10) {
        setStatusMsg('Extracting resume claims (T1)...');
        const resRes = await fetch('/api/resume', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': `onboard-resume-${crypto.randomUUID()}`,
          },
          body: JSON.stringify({ resumeText }),
        });
        const resJson = await resRes.json();
        if (!resRes.ok) {
          throw new Error(resJson.error?.message || 'Resume processing failed.');
        }
      }

      if (githubUsername.trim()) {
        setStatusMsg('Scanning public non-fork GitHub repositories...');
        await fetch('/api/github/analyze', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': `onboard-gh-${crypto.randomUUID()}`,
          },
          body: JSON.stringify({ username: githubUsername.trim() }),
        });
      }

      router.push('/dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Onboarding failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        <PageHeader
          title="Student Onboarding"
          description="Configure your profile, career target, initial evidence, and realistic weekly study budget."
          actions={
            <button
              type="button"
              onClick={handleLaunchDemo}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-lime-400/40 bg-lime-400/10 px-3 py-1.5 text-xs font-medium text-lime-300 hover:bg-lime-400/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Use Demo Persona (Aarav)</span>
            </button>
          }
        />

        {/* Step Indicator */}
        <div className="grid grid-cols-4 gap-2" role="tablist" aria-label="Onboarding steps">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (idx <= step || validateStep()) setStep(idx);
              }}
              className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                idx === step
                  ? 'border-lime-400 bg-lime-400/10 text-lime-300'
                  : idx < step
                  ? 'border-slate-700 bg-[#0e1523] text-slate-200'
                  : 'border-slate-800 bg-[#080c14] text-slate-500'
              }`}
            >
              <div className="font-mono text-[10px]">STEP 0{idx + 1}</div>
              <div className="text-xs font-semibold truncate">{label}</div>
            </button>
          ))}
        </div>

        <LimitationsBanner compact />

        <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-6 space-y-5">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 1: Student Profile</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs sm:col-span-2">
                  <span className="font-medium text-slate-200">Display Name *</span>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-slate-200">Education Level</span>
                  <input
                    type="text"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-slate-200">Field of Study</span>
                  <input
                    type="text"
                    value={fieldOfStudy}
                    onChange={(e) => setFieldOfStudy(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 2: Career DNA</h2>
              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-200">Interests (comma-separated)</span>
                <input
                  type="text"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={exploreMode}
                  onChange={(e) => setExploreMode(e.target.checked)}
                  className="accent-lime-400"
                />
                <span>I am exploring multiple roles (compare all 3 paths in Career Twin)</span>
              </label>

              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-200">
                  {exploreMode ? 'Primary Starting Role' : 'Target Role'}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {ROLE_CATALOG.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setTargetRoleId(r.id)}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        targetRoleId === r.id
                          ? 'border-lime-400 bg-lime-400/10'
                          : 'border-slate-800 bg-[#080c14] hover:border-slate-600'
                      }`}
                    >
                      <div className="text-xs font-semibold text-white">{r.title}</div>
                      <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        {r.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-white">Step 3: Claims & Public Evidence</h2>
              <p className="text-xs text-slate-400">
                Resume text extracts <strong className="text-amber-300">T1 Self-Reported</strong> claims
                (capped at 25%). Public GitHub scans non-fork repositories for{' '}
                <strong className="text-lime-300">T3 Artifact-Backed</strong> evidence (capped at 80%).
              </p>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-200">Optional Public GitHub Username</span>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="e.g. priyanshu4429-cloud or aarav-demo"
                  className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-200">Optional Resume Text</span>
                <textarea
                  rows={4}
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste skills and project bullets (e.g. JavaScript, React, Docker, PostgreSQL)..."
                  className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
                />
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-white">
                Step 4: Weekly Time Budget & Review
              </h2>
              <div className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">Stated Weekly Study Hours</span>
                  <span className="font-mono text-lime-400 font-semibold">
                    {weeklyHours}h/wk → {(weeklyHours * 0.8).toFixed(1)}h effective
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={40}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full accent-lime-400"
                />
                <p className="text-xs text-slate-400">
                  We apply a 20% practice friction buffer (`weeklyHours × 0.80`) so your weekly
                  roadmap never over-schedules.
                </p>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-2 text-xs">
                <div className="font-mono text-[10px] uppercase text-slate-400">
                  Completion Summary
                </div>
                <div className="grid gap-2 sm:grid-cols-2 text-slate-300">
                  <div>Name: <strong className="text-white">{displayName || '—'}</strong></div>
                  <div>
                    Role:{' '}
                    <strong className="text-lime-400">
                      {ROLE_CATALOG.find((r) => r.id === targetRoleId)?.title}
                    </strong>
                  </div>
                  <div>GitHub: <strong className="text-white">{githubUsername || 'None provided'}</strong></div>
                  <div>Resume: <strong className="text-white">{resumeText.trim() ? `${resumeText.trim().length} chars` : 'None provided'}</strong></div>
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          {statusMsg && !errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <button
              type="button"
              disabled={step === 0 || submitting}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg bg-lime-400 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300"
              >
                <span>Next Step</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Building Passport...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
