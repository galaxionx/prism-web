"use client";

import { Activity, Compass, Timer, Zap, Shield } from "lucide-react";
import { AlertData, CmeForecastResponse, FlareData, ForecastData, SepData, TelemetryData } from "@/types";
import { getPeakPredictedKp, resolveKpVersionLabel } from "@/lib/api";

interface MissionPulseBarProps {
  alertData: AlertData | null;
  telemetry: TelemetryData | null;
  forecast: ForecastData | null;
  flare: FlareData | null;
  sep?: SepData | null;
  cme?: CmeForecastResponse | null;
  kpModelVersion?: string | null;
}

export default function MissionPulseBar({
  alertData,
  telemetry,
  forecast,
  flare,
  sep,
  cme,
  kpModelVersion,
}: MissionPulseBarProps) {
  const speed = telemetry?.flow_speed;
  const bz = telemetry?.bz_gse;
  const peakKp = getPeakPredictedKp(forecast).value;
  const kpVersionLabel = resolveKpVersionLabel(kpModelVersion, forecast);
  const flareProb = flare?.flare_probability ?? 0;
  const sepLevel = String(sep?.alert_level || "LOW").toUpperCase();
  const cmeLevel = String(cme?.alert_level || "LOW").toUpperCase();

  const l1LeadMinutes =
    speed && speed > 0 ? Math.round(1_500_000 / speed / 60) : null;

  const southwardBz = bz != null && bz < 0 ? Math.abs(bz) : 0;
  const couplingIndex =
    speed != null ? Math.round((speed * southwardBz) / 100) : null;

  const fusedLevel = String(alertData?.storm_alert_fused || "LOW").toUpperCase();
  const isElevated =
    fusedLevel !== "LOW" ||
    peakKp >= 5 ||
    flareProb >= (flare?.high_threshold ?? 0.5) ||
    sepLevel !== "LOW" ||
    cmeLevel !== "LOW";

  const posture =
    fusedLevel === "SEVERE" ||
    peakKp >= 7 ||
    flareProb >= 0.7 ||
    sepLevel === "SEVERE" ||
    cmeLevel === "SEVERE"
      ? {
          label: "Elevated Threat Posture",
          badge: "border-rose-500/40 bg-rose-500/12 text-rose-200",
          dot: "bg-rose-400",
        }
      : isElevated
      ? {
          label: "Active Watch Posture",
          badge: "border-amber-500/40 bg-amber-500/12 text-amber-200",
          dot: "bg-amber-400",
        }
      : {
          label: "Nominal Ops Posture",
          badge: "border-emerald-500/35 bg-emerald-500/10 text-emerald-200",
          dot: "bg-emerald-400",
        };

  const couplingLabel =
    bz == null
      ? "Awaiting"
      : bz <= -8
      ? "Strong Reconnection"
      : bz <= -2
      ? "Southward Coupling"
      : bz < 0
      ? "Weak Southward"
      : "Northward Shield";

  const couplingColor =
    bz == null
      ? "text-slate-400"
      : bz <= -8
      ? "text-rose-300"
      : bz <= -2
      ? "text-amber-300"
      : bz < 0
      ? "text-sky-300"
      : "text-emerald-300";

  return (
    <div className="ops-panel overflow-hidden rounded-xl px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-[10px] font-semibold tracking-wide ${posture.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${posture.dot}`} />
            {posture.label}
          </span>

          <div className="hidden items-center gap-1.5 text-slate-400 sm:inline-flex">
            <Shield className="h-3.5 w-3.5 text-sky-400" />
            <span>Peak Forecast</span>
            <strong className="text-slate-100 tabular-nums">
              Kp {peakKp.toFixed(2)}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 tabular-nums">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Timer className="h-3.5 w-3.5 text-cyan-400" />
            <span>L1 Transit</span>
            <strong className="text-slate-100">
              {l1LeadMinutes != null ? `${l1LeadMinutes} min` : "Pending"}
            </strong>
          </div>

          <div className="flex items-center gap-1.5 text-slate-400">
            <Compass className="h-3.5 w-3.5 text-emerald-400" />
            <span>Magnetosphere</span>
            <strong className={couplingColor}>{couplingLabel}</strong>
          </div>

          <div className="flex items-center gap-1.5 text-slate-400">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span>Coupling Proxy</span>
            <strong className="text-slate-100">
              {couplingIndex != null ? `${couplingIndex} u` : "Pending"}
            </strong>
          </div>

          <div className="hidden items-center gap-1.5 text-slate-400 lg:flex">
            <Activity className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
            <span>Engines</span>
            <strong className="whitespace-nowrap text-slate-200">
              {kpVersionLabel} · Flare v4.0.1 · SEP v1.2 · CME v1.2
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
