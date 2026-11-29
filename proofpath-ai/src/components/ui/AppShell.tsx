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
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Menu,
  X,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

const CORE_NAV = [
  { href: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { href: '/passport', label: 'Skill Passport', shortLabel: 'Passport', icon: ShieldCheck },
  { href: '/graph', label: 'Skill Graph', shortLabel: 'Graph', icon: GitBranch },
  { href: '/roadmap', label: 'Roadmap', shortLabel: 'Roadmap', icon: MapIcon },
];

const INTEL_NAV = [
  { href: '/twin', label: 'Career Twin', shortLabel: 'Twin', icon: SlidersHorizontal },
  { href: '/proof-lab', label: 'Proof Lab', shortLabel: 'Proof', icon: FlaskConical },
];

const WORKSPACE_NAV = [
  { href: '/onboarding', label: 'Onboarding', shortLabel: 'Setup', icon: Compass },
  { href: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_BAR_ITEMS = [...CORE_NAV, INTEL_NAV[0]];

export function AppShell({
  children,
  profileName,
  targetRoleTitle,
  weeklyHours,
  persistenceMode,
}: {
  children: React.ReactNode;
  profileName?: string;
  targetRoleTitle?: string;
  weeklyHours?: number;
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

  function renderNavGroup(title: string, items: typeof CORE_NAV) {
    return (
      <div className="space-y-1">
        <div className="px-3 pt-2 pb-1 font-mono text-[10px] uppercase tracking-widest text-slate-500">
          {title}
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 ${active
                ? 'bg-lime-400/10 text-lime-300 border border-lime-400/30 shadow-sm'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-lime-400' : ''}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#080c14] text-[#f1f5f9]">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#0b101b]/95 backdrop-blur px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 rounded"
        >
          <Activity className="h-5 w-5 text-lime-400" />
          <span className="font-mono text-sm font-bold tracking-wider text-white">
            PROOFPATH<span className="text-lime-400">.AI</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle compact />
          <span className="rounded-md border border-slate-700 bg-[#0e1523] px-2 py-0.5 font-mono text-[10px] text-slate-300">
            {persistenceMode === 'supabase' ? 'Supabase' : 'Local Mode'}
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Sidebar (Desktop + Mobile Drawer) */}
      <aside
        className={`${mobileOpen ? 'fixed inset-x-0 top-[53px] bottom-14 block' : 'hidden'
          } lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#0b101b] z-30`}
      >
        <div className="hidden lg:flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 rounded"
          >
            <Activity className="h-5 w-5 text-lime-400" />
            <span className="font-mono text-sm font-bold tracking-wider text-white">
              PROOFPATH<span className="text-lime-400">.AI</span>
            </span>
          </Link>
        </div>

        <div className="px-3 pt-4 pb-1">
          <Link
            href="/proof-lab"
            onClick={() => setMobileOpen(false)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-lime-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Verify Skill Proof</span>
          </Link>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex-1 space-y-3 px-3 py-2 overflow-y-auto"
        >
          {renderNavGroup('Core', CORE_NAV)}
          {renderNavGroup('Intelligence', INTEL_NAV)}
          {renderNavGroup('Workspace', WORKSPACE_NAV)}
        </nav>

        <div className="border-t border-slate-800/80 p-4 space-y-2.5 text-xs">
          {profileName && (
            <div className="rounded-xl border border-slate-800 bg-[#0e1523] p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 uppercase tracking-wider text-[10px] font-mono">
                  Profile
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${persistenceMode === 'supabase'
                    ? 'bg-lime-400/15 text-lime-300'
                    : 'bg-slate-800 text-slate-300'
                    }`}
                >
                  {persistenceMode === 'supabase' ? 'Supabase' : 'Local Mode'}
                </span>
              </div>
              <div className="font-semibold text-slate-100 truncate">{profileName}</div>
              {targetRoleTitle && (
                <div className="text-lime-400 font-mono text-[11px] truncate">
                  {targetRoleTitle}
                </div>
              )}
              {weeklyHours !== undefined && (
                <div className="text-slate-300 font-mono text-[10px]">
                  {weeklyHours}h/wk stated · {(weeklyHours * 0.8).toFixed(1)}h effective
                </div>
              )}
              {persistenceMode !== 'supabase' && (
                <div className="text-[10px] text-slate-400 pt-1 leading-snug">
                  Local mode — progress resets when the server restarts.
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <ThemeToggle />
          </div>

          <button
            type="button"
            onClick={handleResetDemo}
            disabled={resetting}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 hover:border-lime-400/50 hover:text-lime-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{resetting ? 'Resetting...' : 'Reset Demo Persona'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 min-w-0 pb-20 lg:pb-8">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 animate-fade-in">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t border-slate-800 bg-[#0b101b]/95 backdrop-blur"
      >
        {MOBILE_BAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium border-t-2 transition-colors ${active
                ? 'border-lime-400 text-lime-400 bg-lime-400/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
