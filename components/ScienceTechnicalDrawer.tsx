"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

type DrawerTab = "engines" | "flare_physics";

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
  onClose: () => void;
  liveDetails: LiveFlareDetails | null;
  kpVersionLabel?: string;
}

const FOUR_ENGINE_SPECS = [
  {
    code: "ENGINE 01 · GEOMAGNETIC",
    name: "Kp v3.2 · Geomagnetic Storm Ensemble",
    horizon: "1h Hp60, 3h and 6h Kp Horizons",
    metric:
      "+1h Hp60 MAE 0.517 (G1 AUC 0.975, TSS 0.848) · +3h Kp MAE 0.598 (G1 AUC 0.958) · +6h Kp MAE 0.734 (G1 AUC 0.921, G2/G3 AUC 0.928/0.924)",
    detail:
      "52 L1 physics + 3D IMF DM + BMR ODEs + 8 sharp pre-L1 CME features · Causal TCN-Attention Ordinal CRPS + Tail-Sharp LightGBM + Pure-NumPy Ridge fallback.",
  },
  {
    code: "ENGINE 02 · FLARE RADIATION",
    name: "Flare v4.0.1 · GOES-XRS + SDO Hybrid",
    horizon: "24h M+ and X-Class",
    metric: "0.8436 M+ ROC-AUC · 0.9406 PR-AUC",
    detail:
      "Pairs monotonic GOES XRS soft and hard X-ray flux persistence and SRS active-region tables with flux-gated SDO Vision v3 photospheric shear descriptors.",
  },
  {
    code: "ENGINE 03 · PROTON STORM",
    name: "SEP v1.2 · Solar Energetic Protons",
    horizon: "6h and 24h S1+ (≥10 MeV)",
    metric: "0.9838 (6h) · 0.9249 (24h) AUC",
    detail:
      "Zero-Keras LightGBM model tracking ≥10 MeV proton flux excess, GOES X-ray fluence slopes, and western limb Parker Spiral magnetic connectivity.",
  },
  {
    code: "ENGINE 04 · HELIOSPHERIC CME",
    name: "CME v1.2 · ElEvo-DBM + ML Hybrid",
    horizon: "24 to 72h Arrival and Peak Kp",
    metric: "0.9742 Impact AUC · 10.74h ETA · 1.41 Kp MAE",
    detail:
      "634 KB zero-Keras analytical Drag-Based Model (ElEvo-DBM) blended with 5 LightGBM heads and 27-day Carrington wind memory; outperforms NASA WSA-ENLIL baselines (10.90h ETA, 1.62 Kp) on blind 2024–2026 holdouts.",
  },
];

const ARCHITECTURE_ROWS = [
  {
    key: "Edge API Runtime",
    val: "Under 150 MB FastAPI",
    note: "Render API executes zero-Keras CME v1.2 and SEP v1.2 scoring in-process",
  },
  {
    key: "Deep-Learning Worker",
    val: "7 GB GitHub CI",
    note: "Runs TensorFlow and Keras SDO computer vision and publishes verified JSON outputs",
  },
  {
    key: "Sequence Backfill",
    val: "24h Seq · 168h Bridge",
    note: "NOAA RTSW L1 active monitor (SOLAR1) with 7-day ACE and OMNI cold-start backfill",
  },
  {
    key: "Production Footprint",
    val: "$0 monthly",
    note: "Zero-cost split-compute across Vercel frontend, Render API service, and scheduled GitHub Actions",
  },
];

const FLARE_SIGNAL_WEIGHTS = [
  {
    name: "GOES XRS Persistence & Hardness",
    role: "6h to 72h background flux slope, soft and hard energy ratio, plus M and X flare decay recency",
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
    role: "Flux-gated peak polarity inversion gradient eliminating background saturation",
  },
  {
    name: "SRS Mount Wilson Class",
    role: "NOAA Solar Region Summary magnetic topology (Beta, Beta-Gamma, Beta-Gamma-Delta)",
  },
];

export default function ScienceTechnicalDrawer({
  open,
  onClose,
  liveDetails,
  kpVersionLabel = "Kp v3.2",
}: ScienceTechnicalDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>("engines");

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
      className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="PRISM AI Architecture and Benchmarks"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col border-l border-white/[0.08] bg-[#0B0D11] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">
              Engineering Reference
            </p>
            <h3 className="mt-1 text-base font-semibold tracking-tight text-white">
              PRISM 4-Engine Architecture &amp; Holdout Benchmarks
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close architecture drawer"
            className="cursor-pointer border border-white/[0.08] bg-[#111318] p-2 text-slate-400 transition-all duration-200 hover:border-white/[0.16] hover:bg-white/[0.08] hover:text-white active:scale-[0.97]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Underline Switcher */}
        <div className="flex items-center gap-6 border-b border-white/10 px-6">
          <button
            type="button"
            onClick={() => setActiveTab("engines")}
            className={`cursor-pointer border-b-2 py-3 text-xs font-medium transition ${
              activeTab === "engines"
                ? "border-amber-400 text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            4-Engine Suite &amp; Benchmarks
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("flare_physics")}
            className={`cursor-pointer border-b-2 py-3 text-xs font-medium transition ${
              activeTab === "flare_physics"
                ? "border-amber-400 text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Flare v4.0.1 Solar Physics
          </button>
        </div>

        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          {activeTab === "engines" ? (
            <>
              <div>
                <h4 className="mb-3 font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">
                  Production Models · Blind 2024–2026 Holdout Metrics
                </h4>
                <div className="divide-y divide-white/10 border-y border-white/10">
                  {FOUR_ENGINE_SPECS.map((eng) => (
                    <div key={eng.name} className="py-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-mono text-[10px] tracking-wider text-slate-500">
                          {eng.code}
                        </span>
                        <span className="font-mono text-[11px] text-sky-300">
                          {eng.horizon}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-white">
                        {eng.code.includes("ENGINE 01")
                          ? `${kpVersionLabel} · Geomagnetic Storm Ensemble`
                          : eng.name}
                      </div>
                      <div className="mt-1 font-mono text-xs text-amber-300 tabular-nums">
                        {eng.metric}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                        {eng.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-3 font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">
                  Split-Compute Runtime Topology
                </h4>
                <div className="divide-y divide-white/10 border-y border-white/10">
                  {ARCHITECTURE_ROWS.map((row) => (
                    <div
                      key={row.key}
                      className="flex items-start justify-between gap-4 py-3.5"
                    >
                      <div>
                        <div className="text-xs font-medium text-white">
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
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">
                    Flare v4.0.1 Inputs &amp; Vision Signals
                  </h4>
                  <span className="font-mono text-[11px] text-amber-300">
                    0.8436 M+ AUC · 0.9406 PR-AUC
                  </span>
                </div>

                <div className="divide-y divide-white/10 border-y border-white/10">
                  {FLARE_SIGNAL_WEIGHTS.map((item) => (
                    <div key={item.name} className="py-3.5">
                      <div className="text-xs font-medium text-white">
                        {item.name}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        {item.role}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-white/10 pt-5">
                <h4 className="text-xs font-semibold text-white">
                  Solar Disk Preprocessing &amp; Calibration
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  512×512 SDO inputs are circularly masked to photospheric bounds, flux-gated to isolate genuine active-region neutral lines (<code className="text-slate-200">pil_core_area</code> and <code className="text-slate-200">pil_clean_p995</code>), and stacked into <code className="text-slate-200">256×256×3</code> tensors alongside GOES-XRS monotonic calibration.
                </p>
              </div>

              {liveDetails && (
                <div className="border-t border-white/10 pt-5">
                  <h4 className="font-mono text-[10px] tracking-[0.18em] text-emerald-300 uppercase">
                    Live Flare Telemetry Snapshot
                  </h4>
                  <div className="mt-3 grid grid-cols-2 gap-4 text-xs tabular-nums sm:grid-cols-3">
                    <div>
                      <div className="text-[11px] text-slate-400">24h M+ Risk</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {liveDetails.flare_probability != null
                          ? `${(liveDetails.flare_probability * 100).toFixed(1)}%`
                          : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">24h X-Class Risk</div>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {liveDetails.x_prob_24h != null
                          ? `${(liveDetails.x_prob_24h * 100).toFixed(1)}%`
                          : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">GOES &amp; Mag Class</div>
                      <div className="mt-0.5 font-mono text-white">
                        {liveDetails.xrs_background_class || "—"} ·{" "}
                        {liveDetails.srs_max_mag_class || "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">bz_p995</div>
                      <div className="mt-0.5 font-mono text-white">
                        {liveBz != null ? liveBz.toFixed(4) : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">pil_core_area</div>
                      <div className="mt-0.5 font-mono text-white">
                        {livePilCore != null ? `${(livePilCore * 100).toFixed(2)}%` : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">pil_clean_p995</div>
                      <div className="mt-0.5 font-mono text-white">
                        {livePilClean != null ? livePilClean.toFixed(3) : "—"}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">72h M+ Flares</div>
                      <div className="mt-0.5 font-mono text-white">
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
