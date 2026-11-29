'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Activity,
  Compass,
  FlaskConical,
  GitBranch,
  LayoutDashboard,
  Map as MapIcon,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Menu,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/passport', label: 'Skill Passport', icon: ShieldCheck },
  { href: '/graph', label: 'Dependency Graph', icon: GitBranch },
  { href: '/roadmap', label: 'Adaptive Roadmap', icon: MapIcon },
  { href: '/twin', label: 'Career Twin', icon: SlidersHorizontal },
  { href: '/proof-lab', label: 'Proof Lab', icon: FlaskConical },
  { href: '/onboarding', label: 'Onboarding', icon: Compass },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  children,
  profileName,
  targetRoleTitle,
  persistenceMode,
}: {
  children: React.ReactNode;
  profileName?: string;
  targetRoleTitle?: string;
  persistenceMode?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleResetDemo() {
    setResetting(true);
    try {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'reset_demo' }),
      });
      router.refresh();
      window.location.reload();
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#080c14] text-[#e6edf7]">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between border-b border-slate-800/80 bg-[#0b101b] px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-lime-400" />
          <span className="font-mono text-sm font-bold tracking-wider text-white">
            PROOFPATH<span className="text-lime-400">.AI</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-md border border-slate-700 p-1.5 text-slate-300 hover:text-white"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'block' : 'hidden'
        } lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#0b101b] z-30`}
      >
        <div className="hidden lg:flex items-center gap-2.5 border-b border-slate-800/80 px-5 py-4">
          <Activity className="h-5 w-5 text-lime-400" />
          <Link
            href="/"
            className="font-mono text-sm font-bold tracking-wider text-white"
          >
            PROOFPATH<span className="text-lime-400">.AI</span>
          </Link>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex-1 space-y-1 px-3 py-4 overflow-y-auto"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-lime-400/10 text-lime-300 border border-lime-400/30'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 space-y-3 text-xs">
          {profileName && (
            <div className="rounded-lg border border-slate-800 bg-[#0e1523] p-3 space-y-1">
              <div className="text-slate-400 uppercase tracking-wider text-[10px] font-mono">
                Active Profile
              </div>
              <div className="font-semibold text-slate-100 truncate">
                {profileName}
              </div>
              {targetRoleTitle && (
                <div className="text-lime-400 font-mono text-[11px] truncate">
                  {targetRoleTitle}
                </div>
              )}
              <div className="text-[10px] text-slate-500 font-mono pt-1">
                Store:{' '}
                {persistenceMode === 'supabase'
                  ? 'Supabase PostgreSQL'
                  : 'Local Server Mode'}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleResetDemo}
            disabled={resetting}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 hover:border-lime-400/50 hover:text-lime-300 transition-colors disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{resetting ? 'Resetting...' : 'Reset Demo Persona'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 min-w-0">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
