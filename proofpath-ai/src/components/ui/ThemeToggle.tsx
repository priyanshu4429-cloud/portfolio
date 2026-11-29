'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.classList.contains('light') ? 'light' : 'dark';
  });

  useEffect(() => {
    const saved = window.localStorage.getItem('proofpath_theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.classList.toggle('light', saved === 'light');
      document.documentElement.classList.toggle('dark', saved === 'dark');
    }
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('light', next === 'light');
    document.documentElement.classList.toggle('dark', next === 'dark');
    window.localStorage.setItem('proofpath_theme', next);
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'dark' ? 'Day' : 'Night'} mode`}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0e1523] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-lime-400/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 ${
        compact ? '' : 'w-full justify-center'
      }`}
    >
      {theme === 'dark' ? (
        <>
          <Sun className="h-3.5 w-3.5 text-amber-300" />
          {!compact && <span>Day Mode</span>}
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-sky-500" />
          {!compact && <span>Night Mode</span>}
        </>
      )}
    </button>
  );
}
