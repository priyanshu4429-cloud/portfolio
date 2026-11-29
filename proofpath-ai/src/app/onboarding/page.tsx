'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { LimitationsBanner } from '@/components/ui/LimitationsBanner';
import { ROLE_CATALOG } from '@/data/roles';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';

export default function OnboardingPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [educationLevel, setEducationLevel] = useState('B.Tech Computer Science');
  const [fieldOfStudy, setFieldOfStudy] = useState('Computer Science & Engineering');
  const [interestsText, setInterestsText] = useState('Full-Stack Web, AI Engineering');
  const [targetRoleId, setTargetRoleId] = useState('fullstack_ai_engineer');
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [resumeText, setResumeText] = useState('');
  const [githubUsername, setGithubUsername] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg('Creating student session...');

    try {
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'new_student', displayName }),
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
          displayName,
          educationLevel,
          fieldOfStudy,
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
            'Idempotency-Key': `onboard-resume-${Date.now()}`,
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
        const ghRes = await fetch('/api/github/analyze', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': `onboard-gh-${Date.now()}`,
          },
          body: JSON.stringify({ username: githubUsername.trim() }),
        });
        const ghJson = await ghRes.json();
        if (!ghRes.ok) {
          setStatusMsg(
            `Profile saved. GitHub notice: ${ghJson.error?.message || 'Unavailable'}`
          );
        }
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
        <div>
          <h1 className="text-2xl font-bold text-white">Student Onboarding</h1>
          <p className="text-sm text-slate-400 mt-1">
            Establish your career goal, weekly time budget, and initial claims/evidence.
          </p>
        </div>

        <LimitationsBanner compact />

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-800 bg-[#0e1523] p-6 space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs">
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

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-200">Interests (comma-separated)</span>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-200">Target Role</span>
              <select
                value={targetRoleId}
                onChange={(e) => setTargetRoleId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
              >
                {ROLE_CATALOG.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-slate-200">
                Weekly Study Hours ({weeklyHours}h raw → {(weeklyHours * 0.8).toFixed(1)}h effective)
              </span>
              <input
                type="range"
                min={1}
                max={40}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full accent-lime-400 mt-2"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-200">
              Optional Public GitHub Username (non-fork repos scanned server-side)
            </span>
            <input
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="e.g. priyanshu4429-cloud or aarav-demo"
              className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-slate-200">
              Optional Resume Text (creates T1 Self-Reported claims capped at 25%)
            </span>
            <textarea
              rows={4}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste skills and project bullets (e.g. JavaScript, React, Docker, PostgreSQL)..."
              className="w-full rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-lime-400 focus:outline-none"
            />
          </label>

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

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !displayName.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-lime-300 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Building Passport...</span>
                </>
              ) : (
                <>
                  <span>Complete Onboarding</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
