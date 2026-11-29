'use client';

export function LoadingState({ label = 'Loading evidence intelligence...' }: { label?: string }) {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label={label}>
      <div className="space-y-2 border-b border-slate-800/80 pb-4">
        <div className="h-7 w-64 rounded-lg bg-slate-800/80" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-800/60" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-28 rounded-2xl bg-[#0e1523] border border-slate-800/80" />
        <div className="h-28 rounded-2xl bg-[#0e1523] border border-slate-800/80" />
        <div className="h-28 rounded-2xl bg-[#0e1523] border border-slate-800/80" />
      </div>
      <div className="h-56 rounded-2xl bg-[#0e1523] border border-slate-800/80" />
      <p className="text-center text-xs font-mono text-slate-500">{label}</p>
    </div>
  );
}
