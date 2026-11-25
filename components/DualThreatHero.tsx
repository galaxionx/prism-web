"use client";

import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { AlertData, ForecastData, FlareData, TelemetryData } from "@/types";
import { GeomagneticShieldIcon, SolarFlareIcon } from "@/components/SpaceIcons";
import Magnetosphere3D from "@/components/Magnetosphere3D";

interface DualThreatHeroProps {
  alertData: AlertData | null;
  forecast: ForecastData | null;
  flare: FlareData | null;
  telemetry: TelemetryData | null;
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
  const r = 44;
  const cx = 60;
  const cy = 56;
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
    <div className="relative flex w-[124px] shrink-0 flex-col items-center">
      <svg viewBox="0 0 120 72" className="w-full overflow-visible">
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

        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="8"
          strokeLinecap="round"
        />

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

        {markerRatio != null && (
          <circle
            cx={markerX}
            cy={markerY}
            r="3"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
        )}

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
              r="2.8"
              fill="#ffffff"
              stroke={strokeColor}
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      <div className="-mt-7 text-center">
        <div className="text-lg font-bold tracking-tight text-white tabular-nums">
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
  if (kp >= 9) return { code: "G5", label: "Extreme" };
  if (kp >= 8) return { code: "G4", label: "Severe" };
  if (kp >= 7) return { code: "G3", label: "Strong" };
  if (kp >= 6) return { code: "G2", label: "Moderate" };
  if (kp >= 5) return { code: "G1", label: "Minor Storm" };
  if (kp >= 4) return { code: "G0+", label: "Active" };
  return { code: "G0", label: "Quiet" };
}

function getGeoTheme(level: string) {
  switch (level.toUpperCase()) {
    case "SEVERE":
      return {
        aura: "from-rose-500/20 via-rose-500/5 to-transparent",
        badge: "border-rose-500/45 bg-rose-500/15 text-rose-300",
        bar: "bg-rose-400",
        stroke: "#f43f5e",
      };
    case "WARNING":
      return {
        aura: "from-orange-500/20 via-orange-500/5 to-transparent",
        badge: "border-orange-500/45 bg-orange-500/15 text-orange-300",
        bar: "bg-orange-400",
        stroke: "#fb923c",
      };
    case "WATCH":
      return {
        aura: "from-amber-400/18 via-amber-400/5 to-transparent",
        badge: "border-amber-500/45 bg-amber-500/15 text-amber-300",
        bar: "bg-amber-400",
        stroke: "#fbbf24",
      };
    default:
      return {
        aura: "from-emerald-400/14 via-emerald-400/3 to-transparent",
        badge: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
        bar: "bg-emerald-400",
        stroke: "#34d399",
      };
  }
}

function formatHorizon(tag: string | undefined, isStormActive: boolean): string {
  if (!isStormActive) return "Nominal";
  if (!tag) return "Monitoring";
  const upper = tag.toUpperCase();
  if (upper.includes("SHORT")) return "0 to 3h";
  if (upper.includes("MEDIUM")) return "3 to 6h";
  if (upper.includes("LONG")) return "6h+";
  return upper.replace(/_/g, " ");
}

function getFlareTheme(prob: number, threshold: number) {
  if (prob >= threshold) {
    return {
      aura: "from-rose-500/20 via-rose-500/5 to-transparent",
      badge: "border-rose-500/45 bg-rose-500/15 text-rose-300",
      stroke: "#f43f5e",
      rScale: "R1 to R3 Watch",
    };
  }
  if (prob >= 0.25) {
    return {
      aura: "from-amber-400/18 via-amber-400/5 to-transparent",
      badge: "border-amber-500/45 bg-amber-500/15 text-amber-300",
      stroke: "#fbbf24",
      rScale: "Active Watch",
    };
  }
  return {
    aura: "from-sky-400/14 via-sky-400/3 to-transparent",
    badge: "border-sky-500/35 bg-sky-500/10 text-sky-300",
    stroke: "#38bdf8",
    rScale: "R0 Nominal",
  };
}

function parseRiskDisplay(raw: string | undefined): {
  headline: string;
  detail: string;
} {
  const cleaned = (raw || "QUIET (Nominal Background)").replace(
    "Backgrounnd",
    "Background"
  );
  const match = cleaned.match(/^([^(]+)\(([^)]+)\)$/);
  if (match) {
    return {
      headline: match[1].trim(),
      detail: match[2].trim(),
    };
  }
  return { headline: cleaned, detail: "Calibrated" };
}

export default function DualThreatHero({
  alertData,
  forecast,
  flare,
  telemetry,
}: DualThreatHeroProps) {
  const fusedLevel = String(alertData?.storm_alert_fused || "LOW").toUpperCase();
  const isStormActive = fusedLevel !== "LOW" && fusedLevel !== "NONE";
  const kp3 = forecast?.kp_3h ?? 0;
  const kp6 = forecast?.kp_6h ?? 0;
  const peakKp = Math.max(kp3, kp6);
  const kpTrend = kp6 - kp3;
  const gScale = getNoaaGScale(peakKp);
  const geoTheme = getGeoTheme(fusedLevel);

  const tag3h = alertData?.alert_lead_category_3h ?? alertData?.lead_category_3h;
  const tag6h = alertData?.lead_category_6h;

  const flareProb = flare?.flare_probability ?? 0;
  const cnnProb = flare?.cnn_vision_probability ?? 0;
  const highTh = flare?.high_threshold ?? 0.55;
  const flareTheme = getFlareTheme(flareProb, highTh);
  const riskDisplay = parseRiskDisplay(flare?.risk_level);
  const calibrationDelta = (flareProb - cnnProb) * 100;

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
      {/* LEFT: GEOMAGNETIC STORM ENGINE */}
      <div className="ops-panel ops-panel-3d flex flex-col justify-between overflow-hidden rounded-2xl p-5 xl:col-span-4">
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${geoTheme.aura}`}
        />

        <div className="relative flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className={`rounded-lg border p-1.5 ${geoTheme.badge}`}>
                <GeomagneticShieldIcon className="h-4 w-4" />
              </div>
              <span className="text-[11px] font-semibold tracking-wide text-slate-300">
                Geomagnetic Engine
              </span>
              <span className="rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 text-[9px] font-semibold text-slate-400">
                TCN
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold tracking-wide text-white">
                {fusedLevel}
              </h2>
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${geoTheme.badge}`}
              >
                NOAA {gScale.code} {gScale.label}
              </span>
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

        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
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
              <div key={item.label} className="ops-inset rounded-xl px-3 py-2.5">
                <div className="flex items-center justify-between text-[9px] tracking-wider text-slate-400">
                  <span>{item.label}</span>
                  <span className="text-slate-500">{item.horizon}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-lg font-bold text-white tabular-nums">
                    {item.value.toFixed(2)}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                    {getNoaaGScale(item.value).code}
                  </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${geoTheme.bar}`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative mt-4 flex items-center justify-between border-t border-slate-800/70 pt-2.5 text-[10px] text-slate-500">
          <span>Storm Gate Kp 5.0</span>
          <span className="inline-flex items-center gap-1 text-slate-400 tabular-nums">
            {kpTrend > 0.2 ? (
              <>
                <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" />
                Intensifying (+{kpTrend.toFixed(2)})
              </>
            ) : kpTrend < -0.2 ? (
              <>
                <ArrowDownRight className="h-3.5 w-3.5 text-emerald-400" />
                Subsiding ({kpTrend.toFixed(2)})
              </>
            ) : (
              <>
                <Minus className="h-3.5 w-3.5 text-slate-500" />
                Steady Horizon
              </>
            )}
          </span>
        </div>
      </div>

      {/* CENTER: REAL-TIME 3D MAGNETOSPHERE & SOLAR WIND VIEWPORT */}
      <div className="md:col-span-2 xl:col-span-4">
        <Magnetosphere3D
          kp={peakKp}
          flowSpeed={telemetry?.flow_speed ?? 380}
          bz={telemetry?.bz_gse ?? 0}
          pDyn={telemetry?.p_dyn ?? 1}
        />
      </div>

      {/* RIGHT: SOLAR FLARE ENGINE */}
      <div className="ops-panel ops-panel-3d flex flex-col justify-between overflow-hidden rounded-2xl p-5 xl:col-span-4">
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${flareTheme.aura}`}
        />

        <div className="relative flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className={`rounded-lg border p-1.5 ${flareTheme.badge}`}>
                <SolarFlareIcon className="h-4 w-4" />
              </div>
              <span className="text-[11px] font-semibold tracking-wide text-slate-300">
                Solar Flare Engine
              </span>
              <span className="rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 text-[9px] font-semibold text-slate-400">
                v2.5
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold tracking-wide text-white">
                {riskDisplay.headline}
              </h2>
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${flareTheme.badge}`}
              >
                {flareTheme.rScale}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">{riskDisplay.detail}</p>
          </div>

          <ArcGauge
            ratio={flareProb}
            valueText={`${(flareProb * 100).toFixed(1)}%`}
            subText="24H RISK"
            strokeColor={flareTheme.stroke}
            markerRatio={highTh}
            ticks={10}
            activePulse={flareProb >= 0.25}
          />
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-2">
          <div className="ops-inset rounded-xl px-3 py-2.5">
            <p className="text-[9px] tracking-wider text-slate-400">CNN RAW</p>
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

          <div className="ops-inset rounded-xl px-3 py-2.5">
            <p className="text-[9px] tracking-wider text-slate-400">GOES 24H</p>
            <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
              {flare?.mx_flares_24h ?? 0}{" "}
              <span className="text-[10px] font-normal text-slate-500">M/X</span>
            </p>
            <p className="mt-1 text-[9px] text-slate-500">
              {(flare?.mx_flares_24h ?? 0) > 0 ? "Active Disk" : "Quiet"}
            </p>
          </div>

          <div className="ops-inset rounded-xl px-3 py-2.5">
            <p className="text-[9px] tracking-wider text-slate-400">GOES 72H</p>
            <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
              {flare?.mx_flares_72h ?? 0}{" "}
              <span className="text-[10px] font-normal text-slate-500">M/X</span>
            </p>
            <p className="mt-1 text-[9px] text-slate-500 tabular-nums">
              Cal {calibrationDelta >= 0 ? "+" : ""}
              {calibrationDelta.toFixed(1)}%
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex items-center justify-between border-t border-slate-800/70 pt-2.5 text-[10px] text-slate-500">
          <span>Alert Gate {(highTh * 100).toFixed(0)}%</span>
          <span>GOES Feed {flare?.goes_feed_status || "OK"}</span>
        </div>
      </div>
    </section>
  );
}
