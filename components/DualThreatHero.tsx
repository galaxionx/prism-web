"use client";

import {
  ShieldCheck,
  ShieldAlert,
  Flame,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";
import { AlertData, ForecastData, FlareData } from "@/types";

interface DualThreatHeroProps {
  alertData: AlertData | null;
  forecast: ForecastData | null;
  flare: FlareData | null;
}

function ArcGauge({
  ratio,
  valueText,
  subText,
  strokeColor,
  markerRatio,
  ticks = 9,
  activePulse = false,
}: {
  ratio: number;
  valueText: string;
  subText: string;
  strokeColor: string;
  markerRatio?: number;
  ticks?: number;
  activePulse?: boolean;
}) {
  const clamped = Math.min(1, Math.max(0, ratio));
  const r = 46;
  const cx = 60;
  const cy = 58;
  const semiCircumference = Math.PI * r;
  const dashOffset = semiCircumference * (1 - clamped);

  const tipAngle = Math.PI * (1 - clamped);
  const tipX = cx + r * Math.cos(tipAngle);
  const tipY = cy - r * Math.sin(tipAngle);

  let markerX = 0;
  let markerY = 0;
  if (markerRatio != null) {
    const angle = Math.PI * (1 - Math.min(1, Math.max(0, markerRatio)));
    markerX = cx + r * Math.cos(angle);
    markerY = cy - r * Math.sin(angle);
  }

  const tickMarks = Array.from({ length: ticks + 1 }, (_, i) => {
    const t = i / ticks;
    const angle = Math.PI * (1 - t);
    const rInner = r - 7;
    const rOuter = r - 4.5;
    return {
      x1: cx + rInner * Math.cos(angle),
      y1: cy - rInner * Math.sin(angle),
      x2: cx + rOuter * Math.cos(angle),
      y2: cy - rOuter * Math.sin(angle),
    };
  });

  return (
    <div className="relative flex w-[144px] shrink-0 flex-col items-center">
      <svg viewBox="0 0 120 74" className="w-full overflow-visible">
        {/* Calibrated radial ticks */}
        {tickMarks.map((tick, idx) => (
          <line
            key={idx}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke="rgba(148, 163, 184, 0.28)"
            strokeWidth={idx % 3 === 0 ? "1.2" : "0.7"}
            strokeLinecap="round"
          />
        ))}

        {/* Track */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Active arc */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={semiCircumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: "stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)",
            filter: `drop-shadow(0 0 10px ${strokeColor}80)`,
          }}
        />

        {/* Alert gate marker */}
        {markerRatio != null && (
          <circle
            cx={markerX}
            cy={markerY}
            r="3.2"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
        )}

        {/* Glowing tip indicator */}
        {clamped > 0.01 && (
          <g>
            {activePulse && (
              <circle
                cx={tipX}
                cy={tipY}
                r="6"
                fill={strokeColor}
                opacity="0.3"
                className="animate-pulse"
              />
            )}
            <circle
              cx={tipX}
              cy={tipY}
              r="3"
              fill="#ffffff"
              stroke={strokeColor}
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      <div className="-mt-7 text-center">
        <div className="text-xl font-bold tracking-tight text-white tabular-nums">
          {valueText}
        </div>
        <div className="text-[9px] font-semibold tracking-widest text-slate-400">
          {subText}
        </div>
      </div>
    </div>
  );
}

function getNoaaGScale(kp: number) {
  if (kp >= 9) return { code: "G5", label: "EXTREME" };
  if (kp >= 8) return { code: "G4", label: "SEVERE" };
  if (kp >= 7) return { code: "G3", label: "STRONG" };
  if (kp >= 6) return { code: "G2", label: "MODERATE" };
  if (kp >= 5) return { code: "G1", label: "MINOR STORM" };
  if (kp >= 4) return { code: "G0+", label: "ACTIVE" };
  return { code: "G0", label: "QUIET" };
}

function getGeoTheme(level: string) {
  switch (level.toUpperCase()) {
    case "SEVERE":
      return {
        aura: "from-rose-500/20 via-rose-500/5 to-transparent",
        badge: "border-rose-500/45 bg-rose-500/15 text-rose-300",
        bar: "bg-rose-400",
        stroke: "#f43f5e",
        icon: ShieldAlert,
      };
    case "WARNING":
      return {
        aura: "from-orange-500/20 via-orange-500/5 to-transparent",
        badge: "border-orange-500/45 bg-orange-500/15 text-orange-300",
        bar: "bg-orange-400",
        stroke: "#fb923c",
        icon: ShieldAlert,
      };
    case "WATCH":
      return {
        aura: "from-amber-400/18 via-amber-400/5 to-transparent",
        badge: "border-amber-500/45 bg-amber-500/15 text-amber-300",
        bar: "bg-amber-400",
        stroke: "#fbbf24",
        icon: Activity,
      };
    default:
      return {
        aura: "from-emerald-400/14 via-emerald-400/3 to-transparent",
        badge: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
        bar: "bg-emerald-400",
        stroke: "#34d399",
        icon: ShieldCheck,
      };
  }
}

function formatHorizon(tag: string | undefined, isStormActive: boolean): string {
  if (!isStormActive) return "NOMINAL";
  if (!tag) return "MONITORING";
  const upper = tag.toUpperCase();
  if (upper.includes("SHORT")) return "IMMEDIATE (0–3H)";
  if (upper.includes("MEDIUM")) return "UPCOMING (3–6H)";
  if (upper.includes("LONG")) return "FUTURE (6H+)";
  return upper.replace(/_/g, " ");
}

function getFlareTheme(prob: number, threshold: number) {
  if (prob >= threshold) {
    return {
      aura: "from-rose-500/20 via-rose-500/5 to-transparent",
      badge: "border-rose-500/45 bg-rose-500/15 text-rose-300",
      stroke: "#f43f5e",
      rScale: "R1–R3 WATCH",
    };
  }
  if (prob >= 0.25) {
    return {
      aura: "from-amber-400/18 via-amber-400/5 to-transparent",
      badge: "border-amber-500/45 bg-amber-500/15 text-amber-300",
      stroke: "#fbbf24",
      rScale: "ACTIVE WATCH",
    };
  }
  return {
    aura: "from-sky-400/14 via-sky-400/3 to-transparent",
    badge: "border-sky-500/35 bg-sky-500/10 text-sky-300",
    stroke: "#38bdf8",
    rScale: "R0 NOMINAL",
  };
}

export default function DualThreatHero({
  alertData,
  forecast,
  flare,
}: DualThreatHeroProps) {
  const fusedLevel = String(alertData?.storm_alert_fused || "LOW").toUpperCase();
  const isStormActive = fusedLevel !== "LOW" && fusedLevel !== "NONE";
  const kp3 = forecast?.kp_3h ?? 0;
  const kp6 = forecast?.kp_6h ?? 0;
  const peakKp = Math.max(kp3, kp6);
  const kpTrend = kp6 - kp3;
  const gScale = getNoaaGScale(peakKp);
  const geoTheme = getGeoTheme(fusedLevel);
  const GeoIcon = geoTheme.icon;

  const tag3h = alertData?.alert_lead_category_3h ?? alertData?.lead_category_3h;
  const tag6h = alertData?.lead_category_6h;

  const flareProb = flare?.flare_probability ?? 0;
  const cnnProb = flare?.cnn_vision_probability ?? 0;
  const highTh = flare?.high_threshold ?? 0.55;
  const flareTheme = getFlareTheme(flareProb, highTh);
  const cleanRiskText = (flare?.risk_level || "QUIET (Nominal Background)").replace(
    "Backgrounnd",
    "Background"
  );
  const calibrationDelta = (flareProb - cnnProb) * 100;

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* LEFT: GEOMAGNETIC STORM ENGINE (TCN) */}
      <div className="ops-panel overflow-hidden rounded-2xl p-5 lg:col-span-6">
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${geoTheme.aura}`}
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2.5">
              <div className={`rounded-lg border p-2 ${geoTheme.badge}`}>
                <GeoIcon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400">
                  GEOMAGNETIC ENGINE · TCN
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold tracking-wide text-white">
                    {fusedLevel}
                  </h2>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${geoTheme.badge}`}
                  >
                    NOAA {gScale.code} · {gScale.label}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                {
                  label: "+3H KP TARGET",
                  value: kp3,
                  horizon: formatHorizon(tag3h, isStormActive),
                },
                {
                  label: "+6H KP TARGET",
                  value: kp6,
                  horizon: formatHorizon(tag6h, isStormActive),
                },
              ].map((item) => {
                const fillPct = Math.min(100, (item.value / 9) * 100);
                return (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-800/80 bg-slate-950/65 px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between text-[9px] tracking-widest text-slate-400">
                      <span>{item.label}</span>
                      <span className="text-slate-500">{item.horizon}</span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl font-bold text-white tabular-nums">
                          {item.value.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-500">/ 9</span>
                      </div>
                      <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                        {getNoaaGScale(item.value).code}
                      </span>
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${geoTheme.bar}`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <ArcGauge
            ratio={peakKp / 9}
            valueText={peakKp.toFixed(2)}
            subText="PEAK KP"
            strokeColor={geoTheme.stroke}
            markerRatio={5 / 9}
            ticks={9}
            activePulse={isStormActive || peakKp >= 5}
          />
        </div>

        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3 text-[10px] tracking-wider text-slate-500">
          <span>G1 STORM GATE: KP ≥ 5.0 (WHITE DOT)</span>
          <span className="inline-flex items-center gap-1 text-slate-400 tabular-nums">
            {kpTrend > 0.2 ? (
              <>
                <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" />
                INTENSIFYING (+{kpTrend.toFixed(2)} Kp)
              </>
            ) : kpTrend < -0.2 ? (
              <>
                <ArrowDownRight className="h-3.5 w-3.5 text-emerald-400" />
                SUBSIDING ({kpTrend.toFixed(2)} Kp)
              </>
            ) : (
              <>
                <Minus className="h-3.5 w-3.5 text-slate-500" />
                STEADY HORIZON
              </>
            )}
          </span>
        </div>
      </div>

      {/* RIGHT: SOLAR FLARE ENGINE (v2.5 HYBRID CALIBRATED) */}
      <div className="ops-panel overflow-hidden rounded-2xl p-5 lg:col-span-6">
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${flareTheme.aura}`}
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2.5">
              <div className={`rounded-lg border p-2 ${flareTheme.badge}`}>
                <Flame className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400">
                  SOLAR FLARE ENGINE · SDO + GOES v2.5
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold tracking-wide text-white">
                    {cleanRiskText}
                  </h2>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${flareTheme.badge}`}
                  >
                    {flareTheme.rScale}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/65 px-3 py-2.5">
                <p className="text-[9px] tracking-widest text-slate-400">CNN RAW</p>
                <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
                  {(cnnProb * 100).toFixed(1)}%
                </p>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-700"
                    style={{ width: `${Math.min(100, cnnProb * 100)}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950/65 px-3 py-2.5">
                <p className="text-[9px] tracking-widest text-slate-400">GOES 24H</p>
                <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
                  {flare?.mx_flares_24h ?? 0}{" "}
                  <span className="text-[10px] font-normal text-slate-500">M/X</span>
                </p>
                <p className="mt-1 text-[9px] text-slate-500">
                  {(flare?.mx_flares_24h ?? 0) > 0 ? "ACTIVE DISK" : "QUIET"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950/65 px-3 py-2.5">
                <p className="text-[9px] tracking-widest text-slate-400">GOES 72H</p>
                <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
                  {flare?.mx_flares_72h ?? 0}{" "}
                  <span className="text-[10px] font-normal text-slate-500">M/X</span>
                </p>
                <p className="mt-1 text-[9px] text-slate-500">
                  CAL{" "}
                  <span className="text-slate-300 tabular-nums">
                    {calibrationDelta >= 0 ? "+" : ""}
                    {calibrationDelta.toFixed(1)}%
                  </span>
                </p>
              </div>
            </div>
          </div>

          <ArcGauge
            ratio={flareProb}
            valueText={`${(flareProb * 100).toFixed(1)}%`}
            subText="24H M/X RISK"
            strokeColor={flareTheme.stroke}
            markerRatio={highTh}
            ticks={10}
            activePulse={flareProb >= 0.25}
          />
        </div>

        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3 text-[10px] tracking-wider text-slate-500">
          <span>TSS ALERT GATE: {(highTh * 100).toFixed(0)}% (WHITE DOT)</span>
          <span>GOES FEED: {flare?.goes_feed_status || "OK"}</span>
        </div>
      </div>
    </section>
  );
}
