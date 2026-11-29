'use client';

export function CoverageGauge({
  verifiedPct,
  claimGapPct,
  totalPct,
  label = 'Technical Alignment',
}: {
  verifiedPct: number;
  claimGapPct: number;
  totalPct: number;
  label?: string;
}) {
  const segments = 24;
  const verifiedSegs = Math.round((verifiedPct / 100) * segments);
  const gapSegs = Math.round(((verifiedPct + claimGapPct) / 100) * segments);

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="relative w-48 h-28 flex items-end justify-center">
        <svg
          viewBox="0 0 200 115"
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={`${label}: ${totalPct}% total (${verifiedPct}% verified, ${claimGapPct}% claimed-only)`}
        >
          {Array.from({ length: segments }).map((_, i) => {
            const angleDeg = -180 + (i / (segments - 1)) * 180;
            const rad = (angleDeg * Math.PI) / 180;
            const rInner = 68;
            const rOuter = 86;
            const cx = 100;
            const cy = 100;
            const x1 = cx + rInner * Math.cos(rad);
            const y1 = cy + rInner * Math.sin(rad);
            const x2 = cx + rOuter * Math.cos(rad);
            const y2 = cy + rOuter * Math.sin(rad);

            let stroke = '#1e293b';
            if (i < verifiedSegs) {
              stroke = '#a3e635';
            } else if (i < gapSegs) {
              stroke = '#fbbf24';
            }

            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={stroke}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div className="absolute bottom-1 text-center">
          <div className="text-3xl font-bold font-mono tabular-nums text-white leading-none">
            {totalPct}%
          </div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mt-1">
            {label}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400 mt-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-lime-400" />
          Verified {verifiedPct}%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          Claimed +{claimGapPct}%
        </span>
      </div>
    </div>
  );
}
