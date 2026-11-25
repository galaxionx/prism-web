"use client";

import { Activity, Compass, Timer, Zap, Shield } from "lucide-react";
import { AlertData, FlareData, ForecastData, TelemetryData } from "@/types";

interface MissionPulseBarProps {
  alertData: AlertData | null;
  telemetry: TelemetryData | null;
  forecast: ForecastData | null;
  flare: FlareData | null;
}

export default function MissionPulseBar({
  alertData,
  telemetry,
  forecast,
  flare,
}: MissionPulseBarProps) {
  const speed = telemetry?.flow_speed;
  const bz = telemetry?.bz_gse;
  const peakKp = Math.max(forecast?.kp_3h ?? 0, forecast?.kp_6h ?? 0);
  const flareProb = flare?.flare_probability ?? 0;

  // L1 Lagrange point sits ~1.5 million km sunward of Earth
  const l1LeadMinutes =
    speed && speed > 0 ? Math.round(1_500_000 / speed / 60) : null;

  // Simplified southward solar wind coupling proxy: V * max(0, -Bz)
  const southwardBz = bz != null && bz < 0 ? Math.abs(bz) : 0;
  const couplingIndex =
    speed != null ? Math.round((speed * southwardBz) / 100) : null;

  const fusedLevel = String(alertData?.storm_alert_fused || "LOW").toUpperCase();
  const isElevated =
    fusedLevel !== "LOW" || peakKp >= 5 || flareProb >= (flare?.high_threshold ?? 0.55);

  const posture =
    fusedLevel === "SEVERE" || peakKp >= 7 || flareProb >= 0.7
      ? {
          label: "ELEVATED THREAT POSTURE",
          badge: "border-rose-500/40 bg-rose-500/12 text-rose-200",
          dot: "bg-rose-400",
        }
      : isElevated
      ? {
          label: "ACTIVE WATCH POSTURE",
          badge: "border-amber-500/40 bg-amber-500/12 text-amber-200",
          dot: "bg-amber-400",
        }
      : {
          label: "NOMINAL OPS POSTURE",
          badge: "border-emerald-500/35 bg-emerald-500/10 text-emerald-200",
          dot: "bg-emerald-400",
        };

  const couplingLabel =
    bz == null
      ? "AWAITING"
      : bz <= -8
      ? "STRONG RECONNECTION"
      : bz <= -2
      ? "SOUTHWARD COUPLING"
      : bz < 0
      ? "WEAK SOUTHWARD"
      : "NORTHWARD SHIELD";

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
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-[10px] font-semibold tracking-wider ${posture.badge}`}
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
            <span>L1 → Earth Lead</span>
            <strong className="text-slate-100">
              {l1LeadMinutes != null ? `~${l1LeadMinutes} min` : "—"}
            </strong>
          </div>

          <div className="flex items-center gap-1.5 text-slate-400">
            <Compass className="h-3.5 w-3.5 text-emerald-400" />
            <span>Coupling</span>
            <strong className={couplingColor}>{couplingLabel}</strong>
          </div>

          <div className="flex items-center gap-1.5 text-slate-400">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span>V·Bs Proxy</span>
            <strong className="text-slate-100">
              {couplingIndex != null ? `${couplingIndex} u` : "—"}
            </strong>
          </div>

          <div className="hidden items-center gap-1.5 text-slate-400 md:flex">
            <Activity className="h-3.5 w-3.5 text-indigo-400" />
            <span>Models</span>
            <strong className="text-slate-200">
              TCN + {flare?.model_version || "v2.5"}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
