"use client";

import { ShieldCheck, ShieldAlert, Flame, Activity } from "lucide-react";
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
}: {
  ratio: number;
  valueText: string;
  subText: string;
  strokeColor: string;
  markerRatio?: number;
}) {
  const clamped = Math.min(1, Math.max(0, ratio));
  const r = 46;
  const cx = 60;
  const cy = 58;
  const semiCircumference = Math.PI * r;
  const dashOffset = semiCircumference * (1 - clamped);

  let markerX = 0;
  let markerY = 0;
  if (markerRatio != null) {
    const angle = Math.PI * (1 - Math.min(1, Math.max(0, markerRatio)));
    markerX = cx + r * Math.cos(angle);
    markerY = cy - r * Math.sin(angle);
  }

  return (
    <div className="relative flex w-[132px] shrink-0 flex-col items-center">
      <svg viewBox="0 0 120 72" className="w-full overflow-visible">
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
            filter: `drop-shadow(0 0 8px ${strokeColor}66)`,
          }}
        />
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
        aura: "from-rose-500/15 via-transparent to-transparent",
        badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
        stroke: "#f43f5e",
        icon: ShieldAlert,
      };
    case "WARNING":
      return {
        aura: "from-orange-500/15 via-transparent to-transparent",
        badge: "border-orange-500/40 bg-orange-500/15 text-orange-300",
        stroke: "#fb923c",
        icon: ShieldAlert,
      };
    case "WATCH":
      return {
        aura: "from-amber-400/15 via-transparent to-transparent",
        badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
        stroke: "#fbbf24",
        icon: Activity,
      };
    default:
      return {
        aura: "from-emerald-400/12 via-transparent to-transparent",
        badge: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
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
      aura: "from-rose-500/15 via-transparent to-transparent",
      badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
      stroke: "#f43f5e",
      rScale: "R1–R3 WATCH",
    };
  }
  if (prob >= 0.25) {
    return {
      aura: "from-amber-400/15 via-transparent to-transparent",
      badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
      stroke: "#fbbf24",
      rScale: "ACTIVE WATCH",
    };
  }
  return {
    aura: "from-sky-400/12 via-transparent to-transparent",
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
                <div className="mt-0.5 flex items-center gap-2">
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
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between text-[9px] tracking-widest text-slate-400">
                    <span>{item.label}</span>
                    <span className="text-slate-500">{item.horizon}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-xl font-bold text-white tabular-nums">
                      {item.value.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500">/ 9</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <ArcGauge
            ratio={peakKp / 9}
            valueText={peakKp.toFixed(2)}
            subText="PEAK KP"
            strokeColor={geoTheme.stroke}
            markerRatio={5 / 9}
          />
        </div>

        <div className="relative mt-4 flex items-center justify-between border-t border-slate-800/70 pt-3 text-[10px] tracking-wider text-slate-500">
          <span>G1 STORM GATE: KP ≥ 5.0 (WHITE DOT)</span>
          <span>1-MIN RTSW SOLAR WIND</span>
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
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2.5">
                <p className="text-[9px] tracking-widest text-slate-400">CNN RAW</p>
                <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
                  {(cnnProb * 100).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2.5">
                <p className="text-[9px] tracking-widest text-slate-400">GOES 24H</p>
                <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
                  {flare?.mx_flares_24h ?? 0}{" "}
                  <span className="text-[10px] font-normal text-slate-500">M/X</span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2.5">
                <p className="text-[9px] tracking-widest text-slate-400">GOES 72H</p>
                <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
                  {flare?.mx_flares_72h ?? 0}{" "}
                  <span className="text-[10px] font-normal text-slate-500">M/X</span>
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
          />
        </div>

        <div className="relative mt-4 flex items-center justify-between border-t border-slate-800/70 pt-3 text-[10px] tracking-wider text-slate-500">
          <span>TSS ALERT GATE: {(highTh * 100).toFixed(0)}% (WHITE DOT)</span>
          <span>GOES FEED: {flare?.goes_feed_status || "OK"}</span>
        </div>
      </div>
    </section>
  );
}