"use client";

interface TelemetryChartProps {
  primarySeries: number[];
  primaryLabel: string;
  primaryColor?: string;
  secondarySeries: number[];
  secondaryLabel: string;
  secondaryColor?: string;
  barsSeries?: number[];
  barsLabel?: string;
  dark?: boolean;
}

export default function TelemetryChart({
  primarySeries,
  primaryLabel,
  primaryColor = "#38bdf8",
  secondarySeries,
  secondaryLabel,
  secondaryColor = "#f59e0b",
  barsSeries = [],
  barsLabel = "Preemptions",
  dark = true,
}: TelemetryChartProps) {
  const W = 560;
  const H = 92;
  const padY = 10;

  const maxPrimary = Math.max(20, ...primarySeries);
  const maxSecondary = Math.max(2, ...secondarySeries);
  const maxBars = Math.max(1, ...barsSeries);

  const toLine = (series: number[], maxVal: number) =>
    series
      .map((v, i) => {
        const x = (i / Math.max(1, series.length - 1)) * W;
        const y = H - padY - (v / maxVal) * (H - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <div
      className={`rounded-xl border p-4 space-y-2.5 ${
        dark ? "bg-[#0d1526] border-slate-800 text-slate-200" : "bg-white border-slate-200 text-slate-800"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 inline-block rounded" style={{ backgroundColor: primaryColor }} />
            <span className={dark ? "text-slate-300" : "text-slate-600"}>{primaryLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 inline-block rounded" style={{ backgroundColor: secondaryColor }} />
            <span className={dark ? "text-slate-300" : "text-slate-600"}>{secondaryLabel}</span>
          </span>
          {barsLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 inline-block rounded-xs bg-rose-500" />
              <span className={dark ? "text-slate-300" : "text-slate-600"}>{barsLabel}</span>
            </span>
          )}
        </div>
        <span className="text-slate-500">last 60 ticks</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24 overflow-visible" role="img" aria-label="Live telemetry time-series chart">
        {/* Subtle horizontal guide lines */}
        {[0.25, 0.5, 0.75, 1].map((frac) => (
          <line
            key={frac}
            x1="0"
            y1={padY + (1 - frac) * (H - padY * 2)}
            x2={W}
            y2={padY + (1 - frac) * (H - padY * 2)}
            stroke={dark ? "#1e293b" : "#e2e8f0"}
            strokeWidth="1"
          />
        ))}

        {/* Failure / preemption bars */}
        {barsSeries.map((v, i) => {
          if (v <= 0) return null;
          const barW = Math.max(4, W / Math.max(12, barsSeries.length) - 2);
          const x = (i / Math.max(1, barsSeries.length - 1)) * W - barW / 2;
          const barH = Math.max(6, (v / maxBars) * (H - padY * 2));
          return (
            <rect
              key={i}
              x={Math.max(0, x)}
              y={H - padY - barH}
              width={barW}
              height={barH}
              rx={2}
              fill="rgba(244, 63, 94, 0.65)"
            />
          );
        })}

        {/* Secondary series */}
        {secondarySeries.length > 1 && (
          <polyline
            fill="none"
            stroke={secondaryColor}
            strokeWidth="1.8"
            strokeLinejoin="round"
            points={toLine(secondarySeries, maxSecondary)}
          />
        )}

        {/* Primary series */}
        {primarySeries.length > 1 && (
          <polyline
            fill="none"
            stroke={primaryColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
            points={toLine(primarySeries, maxPrimary)}
          />
        )}
      </svg>
    </div>
  );
}
