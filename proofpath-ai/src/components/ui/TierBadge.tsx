'use client';

import { EvidenceTier } from '@/lib/types/domain';

const TIER_STYLES: Record<
  EvidenceTier,
  { label: string; capText: string; classes: string }
> = {
  T0_MISSING: {
    label: 'T0 Missing',
    capText: '0%',
    classes: 'border-slate-700 bg-slate-900/80 text-slate-300',
  },
  T1_SELF_REPORTED: {
    label: 'T1 Claimed-Only',
    capText: 'capped at 25%',
    classes: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
  T2_DIAGNOSTIC: {
    label: 'T2 Diagnostic',
    capText: 'capped at 55%',
    classes: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  T3_ARTIFACT: {
    label: 'T3 Artifact-Backed',
    capText: 'capped at 80%',
    classes: 'border-lime-400/50 bg-lime-400/10 text-lime-300',
  },
};

export function TierBadge({
  tier,
  confidence,
  showCap = false,
}: {
  tier: EvidenceTier;
  confidence?: number;
  showCap?: boolean;
}) {
  const style = TIER_STYLES[tier];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-mono font-medium tracking-tight ${style.classes}`}
    >
      <span>{style.label}</span>
      <span aria-hidden="true" className="opacity-50">·</span>
      <span>
        {confidence !== undefined
          ? showCap
            ? `${confidence}% (${style.capText})`
            : `${confidence}%`
          : style.capText}
      </span>
    </span>
  );
}
