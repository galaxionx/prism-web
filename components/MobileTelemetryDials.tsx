"use client";

import type { ReactNode } from "react";

export type DialTone =
  | "emerald"
  | "amber"
  | "orange"
  | "rose"
  | "indigo"
  | "sky"
  | "fuchsia";

const TONE_MAP: Record<
  DialTone,
  { stroke: string; text: string; pill: string; bgGlow: string }
> = {
  emerald: {
    stroke: "#34d399",
    text: "text-emerald-300",
    pill: "text-emerald-300/90",
    bgGlow: "rgba(52, 211, 153, 0.35)",
  },
  amber: {
    stroke: "#fbbf24",
    text: "text-amber-300",
    pill: "text-amber-300/90",
    bgGlow: "rgba(251, 191, 36, 0.38)",
  },
  orange: {
    stroke: "#fb923c",
    text: "text-orange-300",
    pill: "text-orange-300/90",
    bgGlow: "rgba(251, 146, 60, 0.4)",
  },
  rose: {
    stroke: "#fb7185",
    text: "text-rose-300",
    pill: "text-rose-300/90",
    bgGlow: "rgba(251, 113, 133, 0.42)",
  },
  indigo: {
    stroke: "#818cf8",
    text: "text-indigo-300",
    pill: "text-indigo-300/90",
    bgGlow: "rgba(129, 140, 248, 0.38)",
  },
  sky: {
    stroke: "#38bdf8",
    text: "text-sky-300",
    pill: "text-sky-300/90",
    bgGlow: "rgba(56, 189, 248, 0.36)",
  },
  fuchsia: {
    stroke: "#e879f9",
    text: "text-fuchsia-300",
    pill: "text-fuchsia-300/90",
    bgGlow: "rgba(232, 121, 249, 0.4)",
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function polarToXY(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToXY(cx, cy, r, startDeg);
  const p2 = polarToXY(cx, cy, r, endDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
}

export interface SemiArcDialProps {
  value: number;
  min?: number;
  max?: number;
  threshold?: number;
  secondaryThreshold?: number;
  thresholdLabel?: string;
  tone?: DialTone;
  size?: "compact" | "hero";
  sweepDeg?: 180 | 200 | 220;
  centerValue: string;
  centerUnit?: string;
  subBadge?: string;
  ariaLabel?: string;
}

/**
 * Clean semicircular cockpit telemetry dial with animated arc fill,
 * subtle storm threshold tick mark, and crisp tabular readout.
 */
export function SemiArcDial({
  value,
  min = 0,
  max = 100,
  threshold,
  secondaryThreshold,
  thresholdLabel,
  tone = "emerald",
  size = "compact",
  sweepDeg = 200,
  centerValue,
  centerUnit,
  subBadge,
  ariaLabel,
}: SemiArcDialProps) {
  const safeSpan = Math.max(1e-6, max - min);
  const pct = clamp((value - min) / safeSpan, 0, 1);
  const visualPct = Math.max(pct, 0.025);

  const isHero = size === "hero";
  const vbW = isHero ? 160 : 112;
  const vbH = sweepDeg > 190 ? (isHero ? 114 : 84) : isHero ? 100 : 74;
  const cx = vbW / 2;
  const cy = isHero ? 76 : 56;
  const r = isHero ? 56 : 39;
  const trackW = isHero ? 8 : 6.5;

  const startDeg = -90 - sweepDeg / 2;
  const endDeg = -90 + sweepDeg / 2;
  const valDeg = startDeg + sweepDeg * visualPct;

  const palette = TONE_MAP[tone];
  const bgArc = describeArc(cx, cy, r, startDeg, endDeg);
  const valArc = describeArc(cx, cy, r, startDeg, valDeg);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const deg = startDeg + sweepDeg * t;
    const pOut = polarToXY(cx, cy, r + trackW * 0.65 + 2, deg);
    const pIn = polarToXY(cx, cy, r + trackW * 0.65 + 4.5, deg);
    return { pOut, pIn, key: t };
  });

  const renderThresholdTick = (
    threshVal: number | undefined,
    tickColor: string
  ) => {
    if (threshVal == null) return null;
    const tp = clamp((threshVal - min) / safeSpan, 0.03, 0.97);
    const deg = startDeg + sweepDeg * tp;
    const p1 = polarToXY(cx, cy, r - trackW * 0.85, deg);
    const p2 = polarToXY(cx, cy, r + trackW * 0.85, deg);
    return (
      <line
        x1={p1.x.toFixed(2)}
        y1={p1.y.toFixed(2)}
        x2={p2.x.toFixed(2)}
        y2={p2.y.toFixed(2)}
        stroke={tickColor}
        strokeWidth={isHero ? 2 : 1.7}
        strokeLinecap="round"
      />
    );
  };

  const endDot = polarToXY(cx, cy, r, valDeg);

  return (
    <div
      className="flex flex-col items-center justify-center select-none"
      aria-label={ariaLabel}
    >
      <div
        className={`relative flex items-center justify-center ${
          isHero ? "w-[152px]" : "w-[100px]"
        }`}
      >
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-hidden={ariaLabel ? undefined : true}
        >
          {/* Outer subtle scale notch marks */}
          {ticks.map((tk) => (
            <line
              key={tk.key}
              x1={tk.pOut.x.toFixed(2)}
              y1={tk.pOut.y.toFixed(2)}
              x2={tk.pIn.x.toFixed(2)}
              y2={tk.pIn.y.toFixed(2)}
              stroke="rgba(148, 163, 184, 0.25)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          ))}

          {/* Track Background */}
          <path
            d={bgArc}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth={trackW}
            strokeLinecap="round"
          />

          {/* Soft Under-Glow */}
          <path
            d={valArc}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={trackW * 1.9}
            strokeLinecap="round"
            opacity="0.2"
          />

          {/* Primary Value Arc */}
          <path
            d={valArc}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={trackW}
            strokeLinecap="round"
          />

          {/* Primary Storm Gate & Optional Secondary Threshold Tick */}
          {renderThresholdTick(threshold, "rgba(255, 255, 255, 0.78)")}
          {renderThresholdTick(secondaryThreshold, "rgba(251, 113, 133, 0.85)")}

          {/* Glowing Needle Tip */}
          <circle
            cx={endDot.x.toFixed(2)}
            cy={endDot.y.toFixed(2)}
            r={isHero ? 4 : 3}
            fill="#ffffff"
            stroke={palette.stroke}
            strokeWidth="2"
          />
        </svg>

        {/* Centered Tabular Value Inside Dial */}
        <div
          className={`pointer-events-none absolute inset-x-0 flex flex-col items-center text-center tabular-nums ${
            isHero ? "bottom-3" : "bottom-2"
          }`}
        >
          <span
            className={`leading-none font-bold tracking-tight text-white ${
              isHero ? "text-2xl" : "text-base"
            }`}
          >
            {centerValue}
          </span>
          {centerUnit && (
            <span
              className={`mt-0.5 font-mono leading-none text-slate-400 uppercase ${
                isHero ? "text-[10px]" : "text-[8.5px]"
              }`}
            >
              {centerUnit}
            </span>
          )}
        </div>
      </div>

      {(subBadge || thresholdLabel) && (
        <div className="mt-0.5 flex items-center gap-1.5 text-center">
          {subBadge && (
            <span
              className={`font-medium ${
                isHero ? "text-xs" : "text-[10.5px]"
              } ${palette.pill}`}
            >
              {subBadge}
            </span>
          )}
          {thresholdLabel && (
            <span className="font-mono text-[9px] text-slate-500">
              {thresholdLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export { SemiArcDial as TelemetryArcDial };

export interface BipolarBzBarProps {
  bz: number;
  compact?: boolean;
}

/**
 * Center-zero IMF Bz directional scale showing whether Earth's shield
 * is deflected safely North (+nT) or coupled open South (-nT).
 */
export function BipolarBzBar({ bz, compact = true }: BipolarBzBarProps) {
  // Left side = +15 nT North (shielded), center = 0, right side = -20 nT South (storm gate)
  const clamped = clamp(bz, -20, 15);
  const posRatio =
    clamped >= 0
      ? 0.5 - (clamped / 15) * 0.46
      : 0.5 + (Math.abs(clamped) / 20) * 0.46;
  const markerPct = clamp(posRatio * 100, 4, 96);

  const isSouth = bz < 0;
  const fillLeftPct = isSouth ? 50 : markerPct;
  const fillWidthPct = Math.abs(markerPct - 50);

  const barTone =
    bz <= -8
      ? "bg-rose-400"
      : bz < 0
        ? "bg-amber-400"
        : "bg-emerald-400";

  const posture =
    bz <= -10
      ? "Storm Gate Open"
      : bz <= -3
        ? "Coupling South"
        : bz < 0
          ? "Mildly South"
          : "Shielded North";

  return (
    <div className="w-full space-y-1">
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800/95">
        {/* Zero Center Reference Tick */}
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 z-10 w-px -translate-x-1/2 bg-white/40"
        />
        {/* Active Polarity Fill */}
        <div
          className={`absolute inset-y-0 rounded-full transition-all duration-500 ${barTone}`}
          style={{
            left: `${fillLeftPct}%`,
            width: `${Math.max(2, fillWidthPct)}%`,
          }}
        />
        {/* Glowing Tip Dot */}
        <span
          aria-hidden="true"
          className={`absolute top-1/2 z-20 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white shadow ${barTone}`}
          style={{ left: `${markerPct}%` }}
        />
      </div>

      {compact ? (
        <div className="text-[9px] font-medium text-slate-400">{posture}</div>
      ) : (
        <div className="flex items-center justify-between text-[9px] text-slate-400">
          <span className="text-emerald-300/80">North · Shielded</span>
          <span className="font-medium text-slate-200">{posture}</span>
          <span className="text-rose-300/80">South · Gate</span>
        </div>
      )}
    </div>
  );
}

export interface LinearRangeBarProps {
  value: number;
  min?: number;
  max?: number;
  threshold?: number;
  tone?: DialTone;
  leftLabel?: string;
  midLabel?: string;
  rightLabel?: string;
  caption?: ReactNode;
}

/**
 * Compact horizontal scale bar with threshold marker for speed, flare risk,
 * and CME impact probabilities.
 */
export function LinearRangeBar({
  value,
  min = 0,
  max = 100,
  threshold,
  tone = "sky",
  leftLabel,
  midLabel,
  rightLabel,
  caption,
}: LinearRangeBarProps) {
  const span = Math.max(1e-6, max - min);
  const pct = clamp(((value - min) / span) * 100, 3, 100);
  const threshPct =
    threshold != null ? clamp(((threshold - min) / span) * 100, 5, 95) : null;

  const fillBg: Record<DialTone, string> = {
    emerald: "bg-emerald-400",
    amber: "bg-amber-400",
    orange: "bg-orange-400",
    rose: "bg-rose-400",
    indigo: "bg-indigo-400",
    sky: "bg-sky-400",
    fuchsia: "bg-fuchsia-400",
  };

  return (
    <div className="w-full space-y-1">
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800/95">
        <div
          className={`h-full rounded-full transition-all duration-500 ${fillBg[tone]}`}
          style={{ width: `${pct}%` }}
        />
        {threshPct != null && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 w-px bg-white/55"
            style={{ left: `${threshPct}%` }}
          />
        )}
      </div>

      {(leftLabel || midLabel || rightLabel || caption) && (
        <div className="flex items-center justify-between text-[9px] text-slate-500">
          <span>{leftLabel}</span>
          <span>{caption || midLabel}</span>
          <span>{rightLabel}</span>
        </div>
      )}
    </div>
  );
}
