'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { ROLE_CATALOG } from '@/data/roles';
import { usePassport } from '@/lib/hooks/usePassport';
import { Download, RotateCcw, Trash2, Users } from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const { data, persistenceMode, loading, refresh } = usePassport();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (loading || !data) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm font-mono text-slate-400">
          Loading settings...
        </div>
      </AppShell>
    );
  }

  async function handleRoleChange(targetRoleId: string) {
    await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: data!.profile.displayName,
        targetRoleId,
      }),
    });
    setMsg('Target role updated and roadmap recalculated.');
    await refresh();
  }

  async function handleSwitchAccount(mode: 'demo' | 'secondary_demo' | 'reset_demo') {
    await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    });
    await refresh();
    setMsg(`Switched session (${mode}).`);
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    const res = await fetch('/api/profile', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: true }),
    });
    if (res.ok) {
      router.push('/');
    }
  }

  async function handleExport() {
    const res = await fetch('/api/export');
    const json = await res.json();
    if (!res.ok) return;
    const blob = new Blob([JSON.stringify(json.data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'proofpath-passport.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell
      profileName={data.profile.displayName}
      targetRoleTitle={data.selectedRoleMatch.title}
      persistenceMode={persistenceMode}
    >
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Settings & Account Controls</h1>
          <p className="text-sm text-slate-400">
            Manage profile preferences, session isolation, passport export, and account deletion.
          </p>
        </div>

        {msg && (
          <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs text-sky-200">
            {msg}
          </div>
        )}

        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white">Profile & Role Preference</h2>
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div>
              <div className="text-slate-400">Display Name</div>
              <div className="font-medium text-white mt-0.5">{data.profile.displayName}</div>
            </div>
            <div>
              <div className="text-slate-400">Persistence Mode</div>
              <div className="font-mono text-lime-400 mt-0.5">
                {persistenceMode === 'supabase' ? 'Supabase PostgreSQL (RLS)' : 'Local Server Mode (In-Memory)'}
              </div>
            </div>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="text-slate-400">Target Role</span>
            <select
              value={data.profile.targetRoleId}
              onChange={(e) => handleRoleChange(e.target.value)}
              className="w-full sm:w-72 rounded-lg border border-slate-700 bg-[#080c14] px-3 py-2 text-sm text-white"
            >
              {ROLE_CATALOG.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white">Demo & Session Controls</h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => handleSwitchAccount('reset_demo')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080c14] px-3.5 py-2 text-xs text-slate-200 hover:border-lime-400"
            >
              <RotateCcw className="h-3.5 w-3.5 text-lime-400" />
              <span>Reset Aarav Demo</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchAccount('secondary_demo')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080c14] px-3.5 py-2 text-xs text-slate-200 hover:border-sky-400"
            >
              <Users className="h-3.5 w-3.5 text-sky-400" />
              <span>Switch to Maya (Isolated User B)</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080c14] px-3.5 py-2 text-xs text-slate-200 hover:border-lime-400"
            >
              <Download className="h-3.5 w-3.5 text-lime-400" />
              <span>Export Passport JSON</span>
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-red-500/30 bg-red-500/5 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-red-300">Danger Zone — Delete Profile</h2>
          <p className="text-xs text-slate-400">
            Permanently deletes your active profile, evidence records, roadmaps, and progress events.
          </p>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={confirmDelete}
              onChange={(e) => setConfirmDelete(e.target.checked)}
              className="accent-red-500"
            />
            <span>I confirm I want to permanently delete this profile.</span>
          </label>
          <button
            type="button"
            disabled={!confirmDelete}
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-400 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Active Profile</span>
          </button>
        </section>
      </div>
    </AppShell>
  );
}
