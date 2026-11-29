'use client';

import { EvidenceTier } from '@/lib/types/domain';

const TIER_STYLES: Record<
  EvidenceTier,
  { label: string; cap: string; classes: string }
> = {
  T0_MISSING: {
    label: 'T0 Missing',
    cap: '0%',
    classes: 'border-slate-700 bg-slate-900/70 text-slate-400',
  },
  T1_SELF_REPORTED: {
    label: 'T1 Claimed-Only',
    cap: 'Cap 25%',
    classes: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
  T2_DIAGNOSTIC: {
    label: 'T2 Diagnostic',
    cap: 'Cap 55%',
    classes: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  T3_ARTIFACT: {
    label: 'T3 Artifact-Backed',
    cap: 'Cap 80%',
    classes: 'border-lime-400/50 bg-lime-400/10 text-lime-300',
  },
};

export function TierBadge({
  tier,
  confidence,
}: {
  tier: EvidenceTier;
  confidence?: number;
}) {
  const style = TIER_STYLES[tier];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-mono font-medium tracking-tight ${style.classes}`}
    >
      <span>{style.label}</span>
      <span className="opacity-60">·</span>
      <span>{confidence !== undefined ? `${confidence}%` : style.cap}</span>
    </span>
  );
}
