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
  { stroke: string; text: string; pill: string; bgGlow: string; dotCls: string }
> = {
  emerald: {
    stroke: "#34d399",
    text: "text-emerald-300",
    pill: "text-emerald-300/90",
    bgGlow: "rgba(52, 211, 153, 0.28)",
    dotCls: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]",
  },
  amber: {
    stroke: "#fbbf24",
    text: "text-amber-300",
    pill: "text-amber-300/90",
    bgGlow: "rgba(251, 191, 36, 0.3)",
    dotCls: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]",
  },
  orange: {
    stroke: "#fb923c",
    text: "text-orange-300",
    pill: "text-orange-300/90",
    bgGlow: "rgba(251, 146, 60, 0.32)",
    dotCls: "bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.9)]",
  },
  rose: {
    stroke: "#fb7185",
    text: "text-rose-300",
    pill: "text-rose-300/90",
    bgGlow: "rgba(251, 113, 133, 0.35)",
    dotCls: "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]",
  },
  indigo: {
    stroke: "#818cf8",
    text: "text-indigo-300",
    pill: "text-indigo-300/90",
    bgGlow: "rgba(129, 140, 248, 0.3)",
    dotCls: "bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.9)]",
  },
  sky: {
    stroke: "#38bdf8",
    text: "text-sky-300",
    pill: "text-sky-300/90",
    bgGlow: "rgba(56, 189, 248, 0.3)",
    dotCls: "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]",
  },
  fuchsia: {
    stroke: "#e879f9",
    text: "text-fuchsia-300",
    pill: "text-fuchsia-300/90",
    bgGlow: "rgba(232, 121, 249, 0.32)",
    dotCls: "bg-fuchsia-400 shadow-[0_0_8px_rgba(232,121,249,0.9)]",
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valGuard(v)));
}

function valGuard(v: number): number {
  return Number.isFinite(v) ? v : 0;
}

function polarToXY(cx: number, cy: number, r: number, svgAngleDeg: number) {
  const rad = (svgAngleDeg * Math.PI) / 180;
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
  minLabel?: string;
  maxLabel?: string;
  gateLabel?: string;
  tone?: DialTone;
  size?: "compact" | "hero";
  centerValue: string;
  centerUnit?: string;
  subBadge?: string;
  ariaLabel?: string;
}

/**
 * Calibrated 230-degree semicircular cockpit dial (`-115°` to `+115°` around 12 o'clock)
 * with exact angular threshold ticks, endpoint scale marks, and pinpoint low-value dots.
 */
export function SemiArcDial({
  value,
  min = 0,
  max = 100,
  threshold,
  secondaryThreshold,
  thresholdLabel,
  minLabel,
  maxLabel,
  gateLabel,
  tone = "emerald",
  size = "compact",
  centerValue,
  centerUnit,
  subBadge,
  ariaLabel,
}: SemiArcDialProps) {
  const safeSpan = Math.max(1e-6, max - min);
  const valNorm = clamp((value - min) / safeSpan, 0, 1);

  // Exact geometry: viewBox 0 -4 144 112, cx=72, cy=68, r=48, 230° sweep (-205° to +25° in SVG)
  const vbW = 144;
  const vbH = 112;
  const cx = 72;
  const cy = 68;
  const r = 48;
  const strokeW = 5.5;

  const sweepTotal = 230;
  const svgStartDeg = -90 - 115; // -205°
  const svgEndDeg = -90 + 115; // +25°
  const valDeg = svgStartDeg + sweepTotal * valNorm;

  const palette = TONE_MAP[tone];
  const bgArc = describeArc(cx, cy, r, svgStartDeg, svgEndDeg);
  const showValueArc = valNorm >= 0.05;
  const valArc = showValueArc ? describeArc(cx, cy, r, svgStartDeg, valDeg) : "";
  const endDot = polarToXY(cx, cy, r, valDeg);

  const notches = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const deg = svgStartDeg + sweepTotal * t;
    return {
      key: t,
      pOut: polarToXY(cx, cy, r + 5.2, deg),
      pIn: polarToXY(cx, cy, r + 7.6, deg),
    };
  });

  const minPos = polarToXY(cx, cy, r, svgStartDeg);
  const maxPos = polarToXY(cx, cy, r, svgEndDeg);

  const gateNorm =
    threshold != null ? clamp((threshold - min) / safeSpan, 0.02, 0.98) : null;
  const gateDeg = gateNorm != null ? svgStartDeg + sweepTotal * gateNorm : null;
  const gateTextPos =
    gateDeg != null ? polarToXY(cx, cy, r + 13.5, gateDeg) : null;

  const renderGateTick = (gateVal: number | undefined, strokeColor: string) => {
    if (gateVal == null) return null;
    const gn = clamp((gateVal - min) / safeSpan, 0.02, 0.98);
    const deg = svgStartDeg + sweepTotal * gn;
    const p1 = polarToXY(cx, cy, r - 4.8, deg);
    const p2 = polarToXY(cx, cy, r + 4.8, deg);
    return (
      <line
        x1={p1.x.toFixed(2)}
        y1={p1.y.toFixed(2)}
        x2={p2.x.toFixed(2)}
        y2={p2.y.toFixed(2)}
        stroke={strokeColor}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    );
  };

  const isHero = size === "hero";

  return (
    <div
      className="flex flex-col items-center justify-center select-none"
      aria-label={ariaLabel}
    >
      <div
        className={`relative flex items-center justify-center ${
          isHero ? "w-[158px]" : "w-[124px]"
        }`}
      >
        <svg
          viewBox={`0 -4 ${vbW} ${vbH}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-hidden={ariaLabel ? undefined : true}
        >
          {notches.map((n) => (
            <line
              key={n.key}
              x1={n.pOut.x.toFixed(2)}
              y1={n.pOut.y.toFixed(2)}
              x2={n.pIn.x.toFixed(2)}
              y2={n.pIn.y.toFixed(2)}
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
          ))}

          {/* Full 230° Track */}
          <path
            d={bgArc}
            fill="none"
            stroke="rgba(255, 255, 255, 0.09)"
            strokeWidth={strokeW}
            strokeLinecap="round"
          />

          {/* Value Arc (only drawn when >= 5% to prevent stubby pill caps) */}
          {showValueArc && (
            <>
              <path
                d={valArc}
                fill="none"
                stroke={palette.stroke}
                strokeWidth={strokeW * 1.9}
                strokeLinecap="round"
                opacity="0.18"
              />
              <path
                d={valArc}
                fill="none"
                stroke={palette.stroke}
                strokeWidth={strokeW}
                strokeLinecap="round"
              />
            </>
          )}

          {/* Threshold Gate Ticks */}
          {renderGateTick(threshold, "rgba(255, 255, 255, 0.85)")}
          {renderGateTick(secondaryThreshold, "rgba(251, 113, 133, 0.85)")}

          {/* Explicit Threshold Label Outside Exact Tick Angle */}
          {gateLabel && gateTextPos && (
            <text
              x={gateTextPos.x.toFixed(1)}
              y={gateTextPos.y.toFixed(1)}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#cbd5e1"
              fontSize="8.5"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
              fontWeight="600"
            >
              {gateLabel}
            </text>
          )}

          {/* Endpoint Micro-Labels (offset outward/downward to clear low-value dot & arc tip) */}
          {minLabel && (
            <text
              x={(minPos.x - 4).toFixed(1)}
              y={(minPos.y + 16).toFixed(1)}
              textAnchor="middle"
              fill="#64748b"
              fontSize="8.5"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {minLabel}
            </text>
          )}
          {maxLabel && (
            <text
              x={(maxPos.x + 4).toFixed(1)}
              y={(maxPos.y + 16).toFixed(1)}
              textAnchor="middle"
              fill="#64748b"
              fontSize="8.5"
              fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            >
              {maxLabel}
            </text>
          )}

          {/* Pinpoint Dot Indicator (smaller, sharp needle tip) */}
          <circle
            cx={endDot.x.toFixed(2)}
            cy={endDot.y.toFixed(2)}
            r={showValueArc ? 2.6 : 3.6}
            fill="#ffffff"
            stroke={palette.stroke}
            strokeWidth={showValueArc ? 1.8 : 2}
          />
        </svg>

        {/* Centered Value Readout around cy+2 with generous inner arc clearance */}
        <div
          className="pointer-events-none absolute inset-x-0 flex flex-col items-center text-center tabular-nums"
          style={{ top: "51%", transform: "translateY(-38%)" }}
        >
          <span
            className={`leading-none font-semibold tracking-tight text-white ${
              isHero ? "text-[22px]" : "text-[18px]"
            }`}
          >
            {centerValue}
          </span>
          {centerUnit && (
            <span
              className={`mt-1 whitespace-nowrap font-mono leading-none text-slate-400 uppercase ${
                centerUnit.length > 10
                  ? "text-[7.2px] tracking-[0.04em]"
                  : "text-[8.5px]"
              }`}
            >
              {centerUnit}
            </span>
          )}
        </div>
      </div>

      {(subBadge || thresholdLabel) && (
        <div className="mt-0.5 flex flex-wrap items-center justify-center gap-1.5 text-center">
          {subBadge && (
            <span
              className={`font-medium ${
                isHero ? "text-xs" : "text-[11px]"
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

export interface GoesClassLadderProps {
  xrsClass: string;
  compact?: boolean;
}

const GOES_STEPS = ["A", "B", "C", "M", "X"] as const;

/**
 * 5-step GOES X-Ray irradiance class ladder (`A · B · C · M · X`).
 */
export function GoesClassLadder({
  xrsClass,
  compact = false,
}: GoesClassLadderProps) {
  const clean = String(xrsClass || "B1.0").trim().toUpperCase();
  const activeLetter = clean.charAt(0);

  return (
    <div className="grid w-full grid-cols-5 gap-1 text-center font-mono font-bold tabular-nums">
      {GOES_STEPS.map((cls) => {
        const isCurr = activeLetter === cls;
        const activeTone =
          cls === "X"
            ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/65"
            : cls === "M"
              ? "bg-orange-500/25 text-orange-200 ring-1 ring-orange-400/65"
              : "bg-amber-500/22 text-amber-200 ring-1 ring-amber-400/60";

        return (
          <div
            key={cls}
            className={`rounded-md transition ${
              compact ? "py-1 text-[9.5px]" : "py-1.5 text-[10.5px]"
            } ${isCurr ? activeTone : "bg-[#111318] text-slate-500"}`}
          >
            {isCurr ? clean : cls}
          </div>
        );
      })}
    </div>
  );
}

export interface ProtonLogMeterProps {
  currentPfu: number;
  peakPfu?: number;
  compact?: boolean;
}

function pfuToPct(pfu: number): number {
  const c = Math.min(10_000, Math.max(0.1, pfu));
  return ((Math.log10(c) + 1) / 5) * 100;
}

/**
 * 5-decade logarithmic GOES >=10 MeV proton meter (`0.1 -> 10k pfu`)
 * with S1 (10 pfu) threshold marker and 24h peak indicator.
 */
export function ProtonLogMeter({
  currentPfu,
  peakPfu,
  compact = false,
}: ProtonLogMeterProps) {
  const livePct = clamp(pfuToPct(currentPfu), 4, 98);
  const peakPct = peakPfu != null ? clamp(pfuToPct(peakPfu), 4, 98) : null;
  const s1Pct = 40; // Exact log10 decade: (log10(10) + 1) / 5 = 40%

  const barColor =
    currentPfu >= 100
      ? "bg-rose-400"
      : currentPfu >= 10
        ? "bg-amber-400"
        : "bg-indigo-400";

  return (
    <div className="w-full">
      <div
        className={`relative w-full rounded-full bg-[#1B1F27] ${
          compact ? "h-2" : "h-2.5"
        }`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-amber-400 to-rose-500 transition-all duration-500"
          style={{ width: `${livePct}%` }}
        />

        {/* Minor log10 Decade Ticks (1 = 20%, S2 = 60%, S3 = 80%) */}
        {[20, 60, 80].map((tickPct) => (
          <span
            key={tickPct}
            aria-hidden="true"
            style={{ left: `${tickPct}%` }}
            className="absolute top-0 bottom-0 w-px -translate-x-1/2 bg-white/22"
          />
        ))}

        {/* Exact S1 (10 pfu) Gate Marker at 40% */}
        <span
          aria-hidden="true"
          style={{ left: `${s1Pct}%` }}
          className="absolute -top-0.5 -bottom-0.5 w-0.5 -translate-x-1/2 rounded-full bg-white/85"
        />

        {/* Optional 24h Peak Marker (when higher than live) */}
        {peakPct != null && !compact && peakPct > livePct + 2 && (
          <span
            aria-hidden="true"
            style={{ left: `${peakPct}%` }}
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-indigo-200 bg-[#0B0D11]"
          />
        )}

        {/* Glowing Current Dot */}
        <span
          aria-hidden="true"
          style={{ left: `${livePct}%` }}
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${
            compact ? "h-2.5 w-2.5" : "h-3.5 w-3.5"
          } ${barColor}`}
        />
      </div>

      {/* Exact Coordinate-Aligned Logarithmic Scale Labels */}
      <div
        className={`relative mt-1.5 h-3.5 font-mono text-slate-500 tabular-nums ${
          compact ? "text-[8px]" : "text-[9.5px]"
        }`}
      >
        <span className="absolute left-0">0.1</span>
        <span style={{ left: "20%" }} className="absolute -translate-x-1/2">
          1
        </span>
        <span
          style={{ left: "40%" }}
          className="absolute -translate-x-1/2 font-semibold text-slate-200"
        >
          S1
        </span>
        <span style={{ left: "60%" }} className="absolute -translate-x-1/2">
          S2
        </span>
        <span style={{ left: "80%" }} className="absolute -translate-x-1/2">
          S3
        </span>
        <span className="absolute right-0">10k</span>
      </div>
    </div>
  );
}

export interface ConformalKpMeterProps {
  label: string;
  kp: number;
  q10?: number | null;
  q75?: number | null;
  q90?: number | null;
  gCode: string;
  isPeak?: boolean;
}

/**
 * Conformal Kp 0-9 horizon track displaying the shaded P10-P90 uncertainty
 * interval, optional Q75 elevated storm potential, and G1 (Kp 5) / G3 (Kp 7) markers.
 */
export function ConformalKpMeter({
  label,
  kp,
  q10,
  q75,
  q90,
  gCode,
  isPeak = false,
}: ConformalKpMeterProps) {
  const safeKp = clamp(kp, 0, 9);
  const lowKp = q10 != null ? clamp(q10, 0, safeKp) : Math.max(0, safeKp - 0.7);
  const highKp = q90 != null ? clamp(q90, safeKp, 9) : Math.min(9, safeKp + 0.8);
  const showQ75 =
    q75 != null &&
    Number.isFinite(q75) &&
    (safeKp >= 3.5 || q75 - safeKp >= 0.6);
  const safeQ75 = showQ75 ? clamp(q75 as number, safeKp, highKp) : null;

  const kpPct = (safeKp / 9) * 100;
  const q75Pct = safeQ75 != null ? (safeQ75 / 9) * 100 : null;
  const bandLeft = (lowKp / 9) * 100;
  const bandWidth = Math.max(4, ((highKp - lowKp) / 9) * 100);
  const g1Pct = (5 / 9) * 100; // 55.6%
  const g3Pct = (7 / 9) * 100; // 77.8%

  const toneCls =
    safeKp >= 7
      ? "text-rose-300 bg-rose-400"
      : safeKp >= 5
        ? "text-amber-300 bg-amber-400"
        : "text-emerald-300 bg-emerald-400";

  const [textCls, dotBg] = toneCls.split(" ");

  return (
    <div
      className={`ops-inset rounded-xl p-3 ${
        isPeak ? "ring-1 ring-emerald-400/35" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[10px] font-semibold text-slate-400 uppercase">
            {label}
          </span>
          {isPeak && (
            <span className="shrink-0 rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[8px] leading-none font-bold tracking-wider text-emerald-300 uppercase">
              PEAK
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
          <strong className="text-lg font-bold text-white">
            {safeKp.toFixed(2)}
          </strong>
          <span className={`text-[10px] font-bold ${textCls}`}>{gCode}</span>
        </div>
      </div>

      <div className="relative mt-2.5 h-2 w-full rounded-full bg-[#1B1F27]">
        {/* G1 (5) and G3 (7) Threshold Ticks */}
        <span
          aria-hidden="true"
          style={{ left: `${g1Pct}%` }}
          className="absolute -top-0.5 -bottom-0.5 w-px bg-amber-300/65"
        />
        <span
          aria-hidden="true"
          style={{ left: `${g3Pct}%` }}
          className="absolute -top-0.5 -bottom-0.5 w-px bg-rose-400/65"
        />

        {/* Conformal P10-P90 Shaded Band */}
        <div
          style={{ left: `${bandLeft}%`, width: `${bandWidth}%` }}
          className="absolute inset-y-0 rounded-full bg-white/25"
        />

        {/* Optional Q75 Elevated Storm Potential Marker */}
        {q75Pct != null && (
          <span
            aria-hidden="true"
            style={{ left: `${q75Pct}%` }}
            className="absolute -top-0.5 -bottom-0.5 w-[2px] -translate-x-1/2 rounded-full bg-sky-300/90"
          />
        )}

        {/* Point Forecast Dot */}
        <span
          aria-hidden="true"
          style={{ left: `${kpPct}%` }}
          className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${dotBg}`}
        />
      </div>

      {/* Exact Coordinate-Aligned Kp Tick Labels (0, G1 at 55.6%, G3 at 77.8%, 9) */}
      <div className="relative mt-1.5 h-3.5 font-mono text-[8.5px] text-slate-500 tabular-nums">
        <span className="absolute left-0">0</span>
        <span
          style={{ left: `${g1Pct}%` }}
          className="absolute -translate-x-1/2 font-semibold text-amber-300/85"
        >
          G1
        </span>
        <span
          style={{ left: `${g3Pct}%` }}
          className="absolute -translate-x-1/2 font-semibold text-rose-400/85"
        >
          G3
        </span>
        <span className="absolute right-0">9</span>
      </div>

      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 text-[9.5px] text-slate-400 tabular-nums">
        <span>
          P10–90{" "}
          {q10 != null && q90 != null
            ? `${q10.toFixed(2)}–${q90.toFixed(2)}`
            : "Calibrated"}
        </span>
        {safeQ75 != null && (
          <span className="font-mono text-sky-300/90">
            Q75 {safeQ75.toFixed(2)}
          </span>
        )}
      </div>
    </div>
  );
}

export interface ParkerSpiralArcBarProps {
  westConn: number;
  label: string;
}

/**
 * Compact visual Sun-to-Earth magnetic spiral connectivity indicator for SEP risk.
 */
export function ParkerSpiralArcBar({
  westConn,
  label,
}: ParkerSpiralArcBarProps) {
  const pct = Math.round(clamp(westConn, 0, 1) * 100);

  return (
    <div className="ops-inset rounded-xl p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">Parker Spiral West-Limb Link</span>
        <strong className="font-semibold text-sky-300 tabular-nums">
          {label} · {pct}%
        </strong>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <div className="flex flex-col items-center">
          <span className="h-3 w-3 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
          <span className="mt-1 font-mono text-[8.5px] text-slate-500">Sun</span>
        </div>

        <div className="flex-1 pb-3">
          <svg
            viewBox="0 0 220 26"
            className="h-6 w-full overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 2 18 Q 110 2, 218 14"
              fill="none"
              stroke="rgba(148, 163, 184, 0.22)"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <path
              d="M 2 18 Q 110 2, 218 14"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeDasharray="240"
              strokeDashoffset={240 * (1 - clamp(westConn, 0.06, 1))}
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="flex flex-col items-center">
          <span className="h-3 w-3 rounded-full border border-indigo-300 bg-sky-500/80 shadow-[0_0_8px_rgba(56,189,248,0.75)]" />
          <span className="mt-1 font-mono text-[8.5px] text-slate-500">
            Poles
          </span>
        </div>
      </div>
    </div>
  );
}

export interface CmeCorridorBarProps {
  active: boolean;
  impactProb: number;
  etaCountdown: string;
  etaUtc?: string;
  q10Utc?: string;
  q90Utc?: string;
}

/**
 * Visual Sun -> L1 -> Earth transit corridor bar replacing redundant CME dials.
 */
export function CmeCorridorBar({
  active,
  impactProb,
  etaCountdown,
  etaUtc,
  q10Utc,
  q90Utc,
}: CmeCorridorBarProps) {
  const fillPct = active ? clamp(impactProb * 100, 12, 95) : 0;
  const barCls =
    impactProb >= 0.7
      ? "bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.75)]"
      : "bg-orange-400 shadow-[0_0_10px_rgba(251,146,60,0.75)]";

  return (
    <div className="ops-inset mt-3 rounded-xl p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-300">
          {active ? "Active Sun-to-Earth Corridor" : "Transit Corridor Clear"}
        </span>
        <span
          className={`font-semibold tabular-nums ${
            active ? "text-cyan-300" : "text-emerald-300"
          }`}
        >
          {active ? `${etaCountdown} · ${etaUtc}` : "No Earth-Bound Shocks"}
        </span>
      </div>

      {/* Sun -> L1 -> Earth visual track */}
      <div className="mt-3 space-y-1.5">
        <div className="relative h-2 w-full rounded-full bg-[#1B1F27]">
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-0 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]"
          />

          <span
            aria-hidden="true"
            style={{ left: "78%" }}
            className={`absolute -top-0.5 -bottom-0.5 w-0.5 -translate-x-1/2 rounded-full ${
              active && impactProb >= 0.4 ? "bg-sky-300" : "bg-white/40"
            }`}
          />

          {active && (
            <div
              style={{ width: `${fillPct}%` }}
              className={`h-full rounded-full transition-all duration-500 ${barCls}`}
            />
          )}

          <span
            aria-hidden="true"
            className={`absolute top-1/2 right-0 h-2.5 w-2.5 -translate-y-1/2 rounded-full ${
              active
                ? "bg-orange-300 shadow-[0_0_8px_rgba(251,146,60,0.85)]"
                : "bg-emerald-400/80"
            }`}
          />
        </div>

        <div className="relative flex justify-between font-mono text-[9px] text-slate-500">
          <span>Sun Launch</span>
          <span style={{ left: "78%" }} className="absolute -translate-x-1/2">
            L1 Gate
          </span>
          <span>Earth</span>
        </div>
      </div>

      {active && q10Utc && q90Utc && (
        <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-[10px] text-slate-400 tabular-nums">
          <span>Earliest P10 {q10Utc}</span>
          <span>Latest P90 {q90Utc}</span>
        </div>
      )}
    </div>
  );
}

export interface BipolarBzBarProps {
  bz: number;
  compact?: boolean;
}

/**
 * Center-zero IMF Bz directional scale showing whether Earth's shield
 * is deflected safely North (+nT) or coupled open South (-nT).
 */
export function BipolarBzBar({ bz, compact = true }: BipolarBzBarProps) {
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
      <div className="flex items-center gap-1">
        <span className="font-mono text-[8px] font-semibold text-emerald-400/80">
          N
        </span>
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#1B1F27]">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-1/2 z-10 w-px -translate-x-1/2 bg-white/45"
          />
          <div
            className={`absolute inset-y-0 rounded-full transition-all duration-500 ${barTone}`}
            style={{
              left: `${fillLeftPct}%`,
              width: `${Math.max(2, fillWidthPct)}%`,
            }}
          />
          <span
            aria-hidden="true"
            className={`absolute top-1/2 z-20 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white shadow ${barTone}`}
            style={{ left: `${markerPct}%` }}
          />
        </div>
        <span className="font-mono text-[8px] font-semibold text-rose-400/80">
          S
        </span>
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
  gateLabel?: string;
  tone?: DialTone;
  leftLabel?: string;
  midLabel?: string;
  rightLabel?: string;
  caption?: ReactNode;
}

/**
 * Compact horizontal scale bar with coordinate-aligned threshold gate marker.
 */
export function LinearRangeBar({
  value,
  min = 0,
  max = 100,
  threshold,
  gateLabel,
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

  const hasExactGateLabel = Boolean(gateLabel && threshPct != null);

  return (
    <div className="w-full space-y-1">
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#1B1F27]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${fillBg[tone]}`}
          style={{ width: `${pct}%` }}
        />
        {threshPct != null && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 w-px -translate-x-1/2 bg-white/75"
            style={{ left: `${threshPct}%` }}
          />
        )}
      </div>

      {hasExactGateLabel ? (
        <div className="relative h-3.5 text-[9px] text-slate-500 tabular-nums">
          {leftLabel && <span className="absolute left-0">{leftLabel}</span>}
          <span
            style={{ left: `${threshPct}%` }}
            className="absolute -translate-x-1/2 font-mono font-semibold whitespace-nowrap text-slate-300"
          >
            {gateLabel}
          </span>
          {rightLabel && <span className="absolute right-0">{rightLabel}</span>}
        </div>
      ) : (
        (leftLabel || midLabel || rightLabel || caption) && (
          <div className="flex items-center justify-between text-[9px] text-slate-500">
            <span>{leftLabel}</span>
            <span>{caption || midLabel}</span>
            <span>{rightLabel}</span>
          </div>
        )
      )}
    </div>
  );
}
