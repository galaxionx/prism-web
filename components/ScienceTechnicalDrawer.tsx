"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export type DrawerTab = "engines" | "flare_physics";

export interface LiveFlareDetails {
  timestamp?: string;
  flare_probability?: number;
  x_prob_24h?: number;
  risk_level?: string;
  xrs_background_class?: string;
  srs_max_mag_class?: string;
  bz_p995?: number;
  pil_core_area?: number;
  pil_clean_p995?: number;
  physics?: {
    bz_p995?: number;
    euv_p995?: number;
    pil_core_area?: number;
    pil_clean_p995?: number;
    pil_max?: number;
    pil_sum_log?: number;
  };
  persistence?: {
    mx_cnt_24h?: number;
    mx_cnt_72h?: number;
    decay_recency?: number;
  };
}

interface ScienceTechnicalDrawerProps {
  open: boolean;
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  liveDetails: LiveFlareDetails | null;
}

const FOUR_ENGINE_SPECS = [
  {
    name: "Kp v2.1 · Geomagnetic Storm Ensemble",
    horizon: "+3h & +6h Horizons",
    metric: "0.624 Kp MAE · Conformal P10–P90",
    detail:
      "Regime-stacked TCN-BiGRU + LightGBM ensemble trained on 26 OMNI plasma/IMF features (24-step hourly lookback) with conformal Q10/Q90 uncertainty ribbons.",
  },
  {
    name: "Flare v4.0.1 · GOES-XRS + SDO Hybrid",
    horizon: "24h M+ & X-Class",
    metric: "0.8436 M+ ROC-AUC · 0.9406 PR-AUC",
    detail:
      "Pairs monotonic GOES XRS soft/hard X-ray persistence features and SRS active-region tables with flux-gated SDO Vision v3 magnetic shear descriptors.",
  },
  {
    name: "SEP v1.2 · Solar Energetic Protons",
    horizon: "+6h & +24h S1+ (≥10 MeV)",
    metric: "0.9838 (+6h) / 0.9249 (+24h) AUC",
    detail:
      "Zero-Keras LightGBM engine modeling >=10 MeV proton intensity excess, GOES X-ray fluence ramps, and western solar limb Parker Spiral magnetic connectivity.",
  },
  {
    name: "CME v1.2 · ElEvo-DBM + ML Hybrid",
    horizon: "24–72h Arrival & Storm Kp",
    metric: "0.9742 Impact AUC · 10.74h ETA / 1.41 Kp MAE",
    detail:
      "634 KB zero-Keras analytical Drag-Based Model (ElEvo-DBM) blended with 5 LightGBM heads and 27-day Carrington wind memory; beats NASA WSA-ENLIL baselines (10.90h ETA, 1.62 Kp) on blind 2024–2026 holdouts.",
  },
];

const ARCHITECTURE_ROWS = [
  {
    key: "Split-Compute Edge",
    val: "<150 MB FastAPI",
    note: "Render API runs zero-TF with CME v1.2 & SEP v1.2 scoring in-process",
  },
  {
    key: "Heavy Deep-Learning Worker",
    val: "7 GB GitHub CI",
    note: "Executes Keras/SDO Vision models & publishes verified JSON snapshots",
  },
  {
    key: "Lookback & Backfill",
    val: "24h Seq / 168h Bridge",
    note: "NOAA RTSW L1 active monitor (SOLAR1) + 7d ACE/OMNI cold-start backfill",
  },
  {
    key: "Deployment Cost",
    val: "$0 / month",
    note: "Vercel Web + Render Free API-Only + GitHub Actions artifact pipeline",
  },
];

const FLARE_SIGNAL_WEIGHTS = [
  {
    name: "GOES XRS Persistence & Hardness",
    role: "6h–72h background flux slope, soft/hard ratio & recent M/X flare decay",
  },
  {
    name: "bz_p995 · Peak Unsigned |Bz|",
    role: "99.5th percentile photospheric magnetic flux concentration across active regions",
  },
  {
    name: "pil_core_area · Neutral-Line Core",
    role: "Fraction of solar disk hosting intense flux-gated polarity inversion shear",
  },
  {
    name: "pil_clean_p995 · Clean Shear Crest",
    role: "Flux-gated peak polarity inversion gradient (eliminates legacy pil_max saturation)",
  },
  {
    name: "SRS Mount Wilson Class",
    role: "NOAA Solar Region Summary magnetic complexity (Beta, Beta-Gamma, Delta)",
  },
];

export default function ScienceTechnicalDrawer({
  open,
  activeTab,
  onTabChange,
  onClose,
  liveDetails,
}: ScienceTechnicalDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const liveBz = liveDetails?.physics?.bz_p995 ?? liveDetails?.bz_p995;
  const livePilCore =
    liveDetails?.physics?.pil_core_area ??
    liveDetails?.pil_core_area ??
    liveDetails?.physics?.pil_max;
  const livePilClean =
    liveDetails?.physics?.pil_clean_p995 ??
    liveDetails?.pil_clean_p995 ??
    liveDetails?.physics?.pil_sum_log;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="PRISM AI Architecture and Benchmarks"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col border-l border-slate-800 bg-[#050914] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <p className="text-[11px] font-medium text-sky-300">
              Engineering Deep-Dive (Optional)
            </p>
            <h3 className="text-base font-bold text-white">
              AI Architecture &amp; 2024–2026 Holdout Benchmarks
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close architecture drawer"
            className="cursor-pointer rounded-lg border border-slate-700/80 bg-slate-900/90 p-1.5 text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-slate-800/80 bg-[#03060e] px-6 py-3">
          <button
            type="button"
            onClick={() => onTabChange("engines")}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "engines"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            4-Engine Suite &amp; Benchmarks
          </button>
          <button
            type="button"
            onClick={() => onTabChange("flare_physics")}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "flare_physics"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Flare v4.0.1 Solar Physics
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {activeTab === "engines" ? (
            <>
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Live Production Models &amp; Blind Holdout Skill
                </h4>
                <div className="space-y-2.5">
                  {FOUR_ENGINE_SPECS.map((eng) => (
                    <div
                      key={eng.name}
                      className="rounded-xl border border-slate-800 bg-[#03060e] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">
                          {eng.name}
                        </span>
                        <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                          {eng.horizon}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
                        {eng.metric}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                        {eng.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Split-Compute Runtime Topology
                </h4>
                <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#03060e]">
                  {ARCHITECTURE_ROWS.map((row) => (
                    <div
                      key={row.key}
                      className="flex items-start justify-between gap-4 px-4 py-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {row.key}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {row.note}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-emerald-300 tabular-nums">
                        {row.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <h4 className="font-semibold uppercase tracking-wider text-slate-400">
                    Flare v4.0.1 Inputs &amp; SDO Vision Signals
                  </h4>
                  <span className="font-mono text-[11px] text-amber-300">
                    0.8436 M+ AUC · 0.9406 PR-AUC
                  </span>
                </div>

                <div className="space-y-2.5">
                  {FLARE_SIGNAL_WEIGHTS.map((item) => (
                    <div
                      key={item.name}
                      className="rounded-xl border border-slate-800/80 bg-[#03060e] px-3.5 py-2.5"
                    >
                      <div className="text-xs font-semibold text-white">
                        {item.name}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                        {item.role}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-800 bg-[#03060e] p-4">
                <h4 className="text-xs font-semibold text-white">
                  Solar Disk Preprocessing &amp; Calibration
                </h4>
                <p className="text-xs leading-relaxed text-slate-400">
                  512×512 SDO inputs are circularly masked to clean photospheric coordinates, flux-gated to isolate genuine active-region neutral lines (<code className="text-slate-200">pil_core_area</code> &amp; <code className="text-slate-200">pil_clean_p995</code>), and stacked into <code className="text-slate-200">256×256×3</code> tensors alongside GOES-XRS monotonic calibration.
                </p>
              </div>

              {liveDetails && (
                <div className="space-y-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <h4 className="text-xs font-semibold text-emerald-300">
                    Live Backend Snapshot (/api/flare/details)
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs tabular-nums sm:grid-cols-3">
                    <div>
                      <div className="text-[11px] text-slate-400">24h M+ / X</div>
                      <div className="font-semibold text-white">
                        {liveDetails.flare_probability != null
                          ? `${(liveDetails.flare_probability * 100).toFixed(1)}%`
                          : "—"}
                        {liveDetails.x_prob_24h != null
                          ? ` / ${(liveDetails.x_prob_24h * 100).toFixed(1)}%`
                          : ""}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">GOES Bg / Mag</div>
                      <div className="font-mono text-white">
                        {liveDetails.xrs_background_class || "—"} ·{" "}
                        {liveDetails.srs_max_mag_class || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">bz_p995</div>
                      <div className="font-mono text-white">
                        {liveBz != null ? liveBz.toFixed(4) : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">pil_core_area</div>
                      <div className="font-mono text-white">
                        {livePilCore != null ? `${(livePilCore * 100).toFixed(2)}%` : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">pil_clean_p995</div>
                      <div className="font-mono text-white">
                        {livePilClean != null ? livePilClean.toFixed(3) : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">72h M/X Flares</div>
                      <div className="font-mono text-white">
                        {liveDetails.persistence?.mx_cnt_72h ?? "0"}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
