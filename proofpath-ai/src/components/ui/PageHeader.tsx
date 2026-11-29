'use client';

import { RefreshCw } from 'lucide-react';

export function PageHeader({
  title,
  description,
  targetRoleTitle,
  weeklyHours,
  onRefresh,
  refreshLabel = 'Recalculate',
  refreshing = false,
  actions,
}: {
  title: string;
  description: string;
  targetRoleTitle?: string;
  weeklyHours?: number;
  onRefresh?: () => void;
  refreshLabel?: string;
  refreshing?: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1 min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
        <p className="text-sm text-slate-400">{description}</p>
        {(targetRoleTitle || weeklyHours !== undefined) && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-mono">
            {targetRoleTitle && (
              <span className="rounded border border-lime-400/30 bg-lime-400/10 px-2 py-0.5 text-lime-300">
                Role: {targetRoleTitle}
              </span>
            )}
            {weeklyHours !== undefined && (
              <span className="rounded border border-slate-700 bg-[#0e1523] px-2 py-0.5 text-slate-300">
                Budget: {weeklyHours}h/wk ({(weeklyHours * 0.8).toFixed(1)}h effective)
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0e1523] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-lime-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshLabel}</span>
          </button>
        )}
        {actions}
      </div>
    </div>
  );
}
