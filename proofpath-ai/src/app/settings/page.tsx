'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppShell } from '@/components/ui/AppShell';
import { LimitationsBanner } from '@/components/ui/LimitationsBanner';
import { PageHeader } from '@/components/ui/PageHeader';
import { Toast } from '@/components/ui/Toast';
import { ROLE_CATALOG } from '@/data/roles';
import { usePassport } from '@/lib/hooks/usePassport';
import { Download, RotateCcw, Trash2, Upload, Users } from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const { data, persistenceMode, loading, refresh } = usePassport();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [importedSummary, setImportedSummary] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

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
    setToastMsg('Target role updated and roadmap recalculated.');
    await refresh();
  }

  async function handleSwitchAccount(mode: 'demo' | 'secondary_demo' | 'reset_demo') {
    await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    });
    await refresh();
    setToastMsg(`Session switched (${mode}).`);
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
    setToastMsg('Exported JSON Skill Passport.');
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          exportVersion?: string;
          profile?: { displayName?: string };
          evidenceRecords?: unknown[];
        };
        if (!parsed.exportVersion || !parsed.profile?.displayName) {
          setImportedSummary('Invalid passport JSON format.');
          return;
        }
        setImportedSummary(
          `Validated Passport v${parsed.exportVersion} for "${parsed.profile.displayName}" (${parsed.evidenceRecords?.length ?? 0} evidence records). Read-only preview; authoritative scores remain server-computed.`
        );
      } catch {
        setImportedSummary('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  }

  return (
    <AppShell
      profileName={data.profile.displayName}
      targetRoleTitle={data.selectedRoleMatch.title}
      weeklyHours={data.profile.weeklyHours}
      persistenceMode={persistenceMode}
    >
      <div className="max-w-3xl space-y-6">
        <PageHeader
          title="Settings & Account Controls"
          description="Manage target role, persistence status, portable passport export/import, and session controls."
          targetRoleTitle={data.selectedRoleMatch.title}
          weeklyHours={data.profile.weeklyHours}
        />

        {/* Profile & Runtime Status */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white">Runtime & Connection Status</h2>
          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
              <div className="text-slate-400">Active Student</div>
              <div className="font-medium text-white mt-0.5">{data.profile.displayName}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
              <div className="text-slate-400">Persistence Store</div>
              <div className="font-mono text-lime-400 mt-0.5">
                {persistenceMode === 'supabase'
                  ? 'Supabase PostgreSQL (RLS)'
                  : 'Local mode — progress resets when the server restarts.'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
              <div className="text-slate-400">GitHub Integration</div>
              <div className="font-mono text-sky-400 mt-0.5">
                {data.githubConnection ? `Connected: @${data.githubConnection.username}` : 'Not synced yet'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
              <div className="text-slate-400">AI Orchestrator</div>
              <div className="font-mono text-slate-200 mt-0.5">
                Deterministic Template Fallback (Server-Gated)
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

        {/* Export / Import / Demo Controls */}
        <section className="rounded-xl border border-slate-800 bg-[#0e1523] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white">Passport Portability & Session Controls</h2>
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
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080c14] px-3.5 py-2 text-xs text-slate-200 hover:border-sky-400 cursor-pointer">
              <Upload className="h-3.5 w-3.5 text-sky-400" />
              <span>Inspect Passport JSON</span>
              <input type="file" accept=".json" onChange={handleImportFile} className="sr-only" />
            </label>
          </div>

          {importedSummary && (
            <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-3 text-xs text-sky-200">
              {importedSummary}
            </div>
          )}
        </section>

        <LimitationsBanner />

        {/* Danger Zone */}
        <section className="rounded-xl border border-red-500/30 bg-red-500/5 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-red-300">Danger Zone — Delete Active Profile</h2>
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
      <Toast message={toastMsg} onClose={() => setToastMsg(null)} />
    </AppShell>
  );
}
