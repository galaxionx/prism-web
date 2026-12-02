"use client";

import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { AlertData, ForecastData, FlareData, SepData, TelemetryData } from "@/types";
import {
  GeomagneticShieldIcon,
  RadiationParticleIcon,
  SolarFlareIcon,
} from "@/components/SpaceIcons";
import Magnetosphere3D from "@/components/Magnetosphere3D";

interface DualThreatHeroProps {
  alertData: AlertData | null;
  forecast: ForecastData | null;
  flare: FlareData | null;
  sep?: SepData | null;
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

function getFlareTheme(prob: number, xProb: number, threshold: number) {
  if (prob >= threshold || xProb >= 0.15) {
    return {
      aura: "from-rose-500/20 via-rose-500/5 to-transparent",
      badge: "border-rose-500/45 bg-rose-500/15 text-rose-300",
      stroke: "#f43f5e",
      rScale: xProb >= 0.15 ? "R3+ Severe" : "R1-R2 Alert",
    };
  }
  if (prob >= 0.25 || xProb >= 0.05) {
    return {
      aura: "from-amber-400/18 via-amber-400/5 to-transparent",
      badge: "border-amber-500/45 bg-amber-500/15 text-amber-300",
      stroke: "#fbbf24",
      rScale: "R1 Watch",
    };
  }
  return {
    aura: "from-sky-400/14 via-sky-400/3 to-transparent",
    badge: "border-sky-500/35 bg-sky-500/10 text-sky-300",
    stroke: "#38bdf8",
    rScale: "R0 Nominal",
  };
}

function getNoaaSScaleLabel(scale: string): string {
  switch (scale.toUpperCase()) {
    case "S5":
      return "Extreme";
    case "S4":
      return "Severe";
    case "S3":
      return "Strong";
    case "S2":
      return "Moderate";
    case "S1":
      return "Minor Storm";
    default:
      return "Quiet";
  }
}

function getSepPosture(level: string, currScale: string, predScale: string): string {
  const upper = level.toUpperCase();
  if (upper === "SEVERE" || currScale === "S3" || currScale === "S4" || currScale === "S5") {
    return "Severe solar proton storm hazard";
  }
  if (upper === "WARNING" || currScale === "S1" || currScale === "S2") {
    return "Elevated >=10 MeV proton flux active";
  }
  if (upper === "WATCH" || predScale !== "S0") {
    return "Pre-storm proton & West-limb watch";
  }
  return "Background radiation nominal";
}

function formatParkerLink(conn: number): string {
  if (conn >= 0.7) return "Direct West";
  if (conn >= 0.35) return "Moderate";
  return "Weak";
}

function pfuToLogPct(pfu: number): number {
  const clamped = Math.min(10_000, Math.max(0.1, pfu));
  return ((Math.log10(clamped) + 1) / 5) * 100;
}

function formatPfuValue(pfu: number): string {
  if (pfu >= 100) return pfu.toFixed(0);
  if (pfu >= 10) return pfu.toFixed(1);
  return pfu.toFixed(2);
}

function getSepTheme(level: string, scale: string) {
  const upper = level.toUpperCase();
  const sNum = Number(scale.replace(/[^0-9]/g, "")) || 0;
  if (upper === "SEVERE" || sNum >= 3) {
    return {
      aura: "from-rose-500/20 via-rose-500/5 to-transparent",
      badge: "border-rose-500/45 bg-rose-500/15 text-rose-300",
      bar: "bg-rose-400",
      stroke: "#f43f5e",
    };
  }
  if (upper === "WARNING" || sNum === 2) {
    return {
      aura: "from-orange-500/20 via-orange-500/5 to-transparent",
      badge: "border-orange-500/45 bg-orange-500/15 text-orange-300",
      bar: "bg-orange-400",
      stroke: "#fb923c",
    };
  }
  if (upper === "WATCH" || sNum === 1) {
    return {
      aura: "from-amber-400/18 via-amber-400/5 to-transparent",
      badge: "border-amber-500/45 bg-amber-500/15 text-amber-300",
      bar: "bg-amber-400",
      stroke: "#fbbf24",
    };
  }
  return {
    aura: "from-indigo-400/14 via-indigo-400/3 to-transparent",
    badge: "border-indigo-400/35 bg-indigo-500/10 text-indigo-300",
    bar: "bg-indigo-400",
    stroke: "#818cf8",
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
  sep,
  telemetry,
}: DualThreatHeroProps) {
  const fusedLevel = String(alertData?.storm_alert_fused || "LOW").toUpperCase();
  const isStormActive = fusedLevel !== "LOW" && fusedLevel !== "NONE";
  const kp3 = forecast?.kp_3h ?? 0;
  const kp6 = forecast?.kp_6h ?? 0;
  const kp3Q10 = forecast?.kp_3h_q10;
  const kp3Q90 = forecast?.kp_3h_q90;
  const kp6Q10 = forecast?.kp_6h_q10;
  const kp6Q90 = forecast?.kp_6h_q90;
  const peakKp = Math.max(kp3, kp6);
  const kpTrend = kp6 - kp3;
  const gScale = getNoaaGScale(peakKp);
  const geoTheme = getGeoTheme(fusedLevel);

  const tag3h = alertData?.alert_lead_category_3h ?? alertData?.lead_category_3h;
  const tag6h = alertData?.lead_category_6h;

  const flareProb = flare?.flare_probability ?? 0;
  const xProb = flare?.x_prob_24h ?? 0;
  const cnnProb = flare?.cnn_vision_probability ?? 0;
  const highTh = flare?.high_threshold ?? 0.5;
  const flareTheme = getFlareTheme(flareProb, xProb, highTh);
  const riskDisplay = parseRiskDisplay(flare?.risk_level);
  const xrsBg = flare?.xrs_background_class || "B1.0";
  const xrsHardness = flare?.xrs_hardness_ratio;
  const srsClass = flare?.srs_max_mag_class || "Quiet";

  const sepLevel = String(sep?.alert_level || "LOW").toUpperCase();
  const sepCurrScale = sep?.current_s_scale || "S0";
  const sepPredScale = sep?.predicted_s_scale_24h || "S0";
  const sepTheme = getSepTheme(sepLevel, sepPredScale);
  const sepPosture = getSepPosture(sepLevel, sepCurrScale, sepPredScale);
  const p10Curr = sep?.p10_current_pfu ?? 0;
  const s1Prob6h = sep?.s1_prob_6h ?? 0;
  const s1Prob24h = sep?.s1_prob_24h ?? 0;
  const peakPfu24h = sep?.predicted_peak_pfu_24h ?? 0.25;
  const parkerWest = sep?.parker_west_conn ?? 0;
  const westDisplay = Math.max(0, parkerWest);
  const p10Excess = sep?.p10_excess_14d ?? 0;
  const liveLogPct = pfuToLogPct(p10Curr);
  const peakLogPct = pfuToLogPct(peakPfu24h);
  const bridgeLeftPct = Math.min(liveLogPct, peakLogPct);
  const bridgeWidthPct = Math.max(0, Math.abs(peakLogPct - liveLogPct));
  const linkLabel = formatParkerLink(westDisplay);
  const sepMeterNote =
    p10Curr >= 10
      ? `Active ${sepCurrScale} storm · 24h peak ${sepPredScale} forecast`
      : peakPfu24h >= 10
      ? `Forecasting ${sepPredScale}+ threshold crossing (>10 pfu)`
      : sepLevel === "WATCH"
      ? "Elevated trend below S1 (10 pfu) storm gate"
      : "Below S1 (10 pfu) storm threshold";

  return (
    <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
      {/* LEFT: GEOMAGNETIC STORM ENGINE (NOAA G-SCALE) */}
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
              <span className="rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
                Kp v2.1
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
              q10: kp3Q10,
              q90: kp3Q90,
              horizon: formatHorizon(tag3h, isStormActive),
            },
            {
              label: "+6H KP TARGET",
              value: kp6,
              q10: kp6Q10,
              q90: kp6Q90,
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
                {item.q10 != null && item.q90 != null && (
                  <p className="mt-0.5 text-[9px] text-slate-400 tabular-nums">
                    P10–90 {item.q10.toFixed(2)}–{item.q90.toFixed(2)}
                  </p>
                )}
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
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
          <span>Storm Gate Kp 5.0 · Conformal P10–90</span>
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

      {/* RIGHT: SOLAR FLARE ENGINE (NOAA R-SCALE) */}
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
              <span className="rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
                Flare v4.0.1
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
            subText="24H M+ RISK"
            strokeColor={flareTheme.stroke}
            markerRatio={highTh}
            ticks={10}
            activePulse={flareProb >= 0.25 || xProb >= 0.05}
          />
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-2">
          <div className="ops-inset rounded-xl px-3 py-2.5">
            <p className="text-[9px] tracking-wider text-slate-400">X-CLASS 24H</p>
            <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
              {(xProb * 100).toFixed(2)}%
            </p>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-rose-400 transition-all duration-700"
                style={{ width: `${Math.min(100, (xProb / 0.25) * 100)}%` }}
              />
            </div>
            <p className="mt-1 text-[9px] text-slate-500 tabular-nums">
              Vision {(cnnProb * 100).toFixed(0)}%
            </p>
          </div>

          <div className="ops-inset rounded-xl px-3 py-2.5">
            <p className="text-[9px] tracking-wider text-slate-400">GOES XRS</p>
            <p className="mt-1 text-base font-bold text-slate-100 tabular-nums">
              {xrsBg}
            </p>
            <p className="mt-1.5 text-[9px] text-slate-500 tabular-nums">
              {xrsHardness != null ? `Hard ${xrsHardness.toFixed(2)}` : "1.0x Base"}
            </p>
          </div>

          <div className="ops-inset rounded-xl px-3 py-2.5">
            <p className="text-[9px] tracking-wider text-slate-400">SRS &amp; M/X</p>
            <p className="mt-1 truncate text-sm font-bold text-slate-100">
              {srsClass}
            </p>
            <p className="mt-1.5 text-[9px] text-slate-500 tabular-nums">
              {flare?.mx_flares_24h ?? 0}/{flare?.mx_flares_72h ?? 0} M/X (24/72h)
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex items-center justify-between border-t border-slate-800/70 pt-2.5 text-[10px] text-slate-500">
          <span>M+ Gate {(highTh * 100).toFixed(0)}% · X Gate 15%</span>
          <span>GOES Feed {flare?.goes_feed_status || "OK"}</span>
        </div>
      </div>

      {/* BOTTOM TRI-THREAT SPAN: SOLAR ENERGETIC PARTICLE ENGINE (NOAA S-SCALE) */}
      <div className="ops-panel ops-panel-3d relative overflow-hidden rounded-2xl p-5 md:col-span-2 xl:col-span-12">
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${sepTheme.aura}`}
        />

        <div className="relative grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
          {/* ZONE 1: STATUS + HERO ARC GAUGE */}
          <div className="flex items-start justify-between gap-3 lg:col-span-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className={`rounded-lg border p-1.5 ${sepTheme.badge}`}>
                  <RadiationParticleIcon className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold tracking-wide text-slate-300">
                  Radiation Storm Engine
                </span>
                <span className="rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-300">
                  SEP v1.2
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold tracking-wide text-white">
                  {sepLevel}
                </h2>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${sepTheme.badge}`}
                >
                  NOAA {sepCurrScale} {getNoaaSScaleLabel(sepCurrScale)}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-400">{sepPosture}</p>
            </div>

            <ArcGauge
              ratio={s1Prob24h}
              valueText={`${(s1Prob24h * 100).toFixed(s1Prob24h < 0.01 ? 2 : 1)}%`}
              subText="24H S1+ RISK"
              strokeColor={sepTheme.stroke}
              markerRatio={0.35}
              ticks={10}
              activePulse={sepLevel !== "LOW" || s1Prob24h >= 0.12}
            />
          </div>

          {/* ZONE 2: UNIFIED LOGARITHMIC S-SCALE PROTON METER (0.1 TO 10,000 PFU) */}
          <div className="ops-inset rounded-xl px-4 py-3 lg:col-span-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: sepTheme.stroke,
                    boxShadow: `0 0 8px ${sepTheme.stroke}`,
                  }}
                />
                <span className="text-slate-400">Live &ge;10 MeV:</span>
                <strong className="text-white">
                  {formatPfuValue(p10Curr)} pfu
                </strong>
              </span>

              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-2.5 w-0.5 rounded-full bg-sky-300" />
                <span className="text-slate-400">24h Peak Est:</span>
                <strong className="text-sky-200">
                  {formatPfuValue(peakPfu24h)} pfu · {sepPredScale}
                </strong>
              </span>
            </div>

            {/* 5-decade log bar (0.1 .. 10,000 pfu) */}
            <div className="relative mt-3 pt-1">
              <div className="relative h-2.5 w-full rounded-full bg-slate-800/95 ring-1 ring-slate-700/50">
                {/* S1/S2/S3 internal threshold ticks (40%, 60%, 80%) */}
                {[40, 60, 80].map((pct) => (
                  <span
                    key={pct}
                    className="pointer-events-none absolute top-0 bottom-0 z-10 w-px bg-slate-500/45"
                    style={{ left: `${pct}%` }}
                  />
                ))}

                {/* Current flux fill */}
                <div
                  className={`absolute top-0 bottom-0 left-0 rounded-full transition-all duration-700 ${sepTheme.bar}`}
                  style={{ width: `${Math.max(1.5, liveLogPct)}%` }}
                />

                {/* Expected excursion bridge between Live and 24h Peak */}
                {bridgeWidthPct > 0.5 && (
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-sky-400/28 transition-all duration-700"
                    style={{
                      left: `${bridgeLeftPct}%`,
                      width: `${bridgeWidthPct}%`,
                    }}
                  />
                )}

                {/* Secondary tick/marker for predicted 24h peak */}
                <span
                  className="pointer-events-none absolute top-1/2 z-20 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-200 shadow-[0_0_8px_rgba(125,211,252,0.85)] transition-all duration-700"
                  style={{ left: `${peakLogPct}%` }}
                  title={`24h Peak Est: ${formatPfuValue(peakPfu24h)} pfu (${sepPredScale})`}
                />

                {/* Glowing indicator for live >=10 MeV flux */}
                <span
                  className="pointer-events-none absolute top-1/2 z-30 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-all duration-700"
                  style={{
                    left: `${liveLogPct}%`,
                    backgroundColor: sepTheme.stroke,
                    boxShadow: `0 0 10px ${sepTheme.stroke}`,
                  }}
                  title={`Live >=10 MeV: ${formatPfuValue(p10Curr)} pfu (${sepCurrScale})`}
                />
              </div>

              <div className="relative mt-2 h-3.5 text-[9px] font-medium text-slate-500 tabular-nums">
                <span className="absolute left-0">0.1</span>
                <span className="absolute left-[40%] -translate-x-1/2 text-slate-400">
                  S1 (10)
                </span>
                <span className="absolute left-[60%] -translate-x-1/2">
                  S2 (100)
                </span>
                <span className="absolute left-[80%] -translate-x-1/2">
                  S3 (1k)
                </span>
                <span className="absolute right-0">S4 (10k)</span>
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
              <span>{sepMeterNote}</span>
              <span className="hidden text-slate-500 sm:inline">Log pfu scale</span>
            </div>
          </div>

          {/* ZONE 3: TWO COMPACT SECONDARY INSET TILES */}
          <div className="grid grid-cols-2 gap-2.5 lg:col-span-4">
            <div className="ops-inset flex flex-col justify-between rounded-xl px-3.5 py-2.5">
              <div>
                <p className="text-[9px] tracking-wider text-slate-400">
                  6H ONSET RISK
                </p>
                <p className="mt-1 text-lg font-bold text-white tabular-nums">
                  {(s1Prob6h * 100).toFixed(s1Prob6h < 0.01 ? 2 : 1)}%
                </p>
              </div>
              <div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-700"
                    style={{ width: `${Math.min(100, s1Prob6h * 100)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[9px] text-slate-500">
                  Near-term S1+ nowcast
                </p>
              </div>
            </div>

            <div className="ops-inset flex flex-col justify-between rounded-xl px-3.5 py-2.5">
              <div>
                <p className="text-[9px] tracking-wider text-slate-400">
                  SUN-EARTH LINK
                </p>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="truncate text-base font-bold text-slate-100">
                    {linkLabel}
                  </span>
                  <span className="text-xs font-semibold text-slate-300 tabular-nums">
                    {(westDisplay * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
              <div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${sepTheme.bar}`}
                    style={{ width: `${Math.min(100, Math.max(4, westDisplay * 100))}%` }}
                  />
                </div>
                <p className="mt-1.5 truncate text-[9px] text-slate-500 tabular-nums">
                  {parkerWest < 0 ? "East-biased" : "Parker Spiral"} · 14d Excess{" "}
                  {p10Excess >= 0 ? "+" : ""}
                  {p10Excess.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
