'use client';

import { Info } from 'lucide-react';
import { LIMITATION_DISCLOSURE } from '@/data/skills';

export function LimitationsBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      aria-label="Evidence scope and limitations"
      className={`flex items-start gap-3 rounded-lg border border-slate-800 bg-[#0e1523]/90 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
      } text-slate-300`}
    >
      <Info className="h-4 w-4 shrink-0 text-sky-400 mt-0.5" />
      <div>
        <span className="font-semibold text-slate-100">Evidence Scope: </span>
        <span>{LIMITATION_DISCLOSURE}</span>
      </div>
    </div>
  );
}
