'use client';

import { CheckCircle2, Info, X } from 'lucide-react';

export function Toast({
  message,
  tone = 'success',
  onClose,
}: {
  message: string | null;
  tone?: 'success' | 'info' | 'error';
  onClose: () => void;
}) {
  if (!message) return null;

  const styles =
    tone === 'error'
      ? 'border-red-500/50 bg-red-950/90 text-red-200'
      : tone === 'info'
      ? 'border-sky-500/50 bg-sky-950/90 text-sky-200'
      : 'border-lime-400/50 bg-[#0e1523]/95 text-lime-200';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-xl backdrop-blur ${styles}`}
    >
      {tone === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-lime-400" />
      ) : (
        <Info className="h-4 w-4 shrink-0 text-sky-400" />
      )}
      <span>{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="ml-1 rounded p-0.5 opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
