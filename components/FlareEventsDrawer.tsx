"use client";

import { useState } from "react";
import { Flame, BarChart2, ShieldCheck } from "lucide-react";
import { FlareDetailsData } from "@/types";
import { SolarFlareIcon } from "@/components/SpaceIcons";

interface FlareEventsDrawerProps {
  details: FlareDetailsData | null;
}

const FEATURE_LABELS: Record<string, string> = {
  cnn_logit: "Vision Logit",
  euv_p99: "EUV 193Å 99th Pct",
  euv_p995: "EUV 193Å 99.5th Pct",
  euv_bright_area: "EUV Bright Region Area",
  bz_sum_log: "Unsigned Flux Total",
  bz_p995: "Peak Unsigned |Bz|",
  bz_strong_area: "Strong Flux Area",
  pil_sum_log: "PIL Shear Integral",
  pil_max: "Peak PIL Shear",
  pil_p998: "PIL 99.8th Pct",
  pil_clean_p995: "Flux-Gated PIL 99.5th Pct",
  pil_core_area: "Flux-Gated PIL Core Area",
  pil_strong_area: "High Shear Area",
  mx_cnt_6h: "GOES 6h M/X Count",
  mx_cnt_12h: "GOES 12h M/X Count",
  mx_cnt_24h: "GOES 24h M/X Count",
  mx_cnt_72h: "GOES 72h M/X Count",
  mx_cnt_168h: "GOES 7d M/X Count",
  c_cnt_24h: "GOES 24h C-Class Count",
  x_cnt_24h: "GOES 24h X-Class",
  x_cnt_72h: "GOES 72h X-Class",
  mx_decay_6h: "6h Flare Recency Decay",
  mx_decay_18h: "18h Flare Recency Decay",
  mx_decay_48h: "48h Flare Recency Decay",
  cmx_en_6h: "6h X-Ray Flare Energy",
  cmx_en_24h: "24h X-Ray Flare Energy",
  cmx_en_72h: "72h X-Ray Flare Energy",
  cmx_en_accel: "Flare Energy Acceleration",
  decay_recency: "Flare Recency Decay",
  max_score_24h: "24h Max Flare Score",
  srs_n_regions: "SRS Active Region Count",
  srs_area_log: "SRS Total Spot Area (log)",
  srs_max_area_log: "SRS Largest Region Area",
  srs_spots_log: "SRS Sunspot Count (log)",
  srs_max_mcintosh: "SRS Max McIntosh Rank",
  srs_n_beta_gamma: "SRS Beta-Gamma Regions",
  srs_n_delta: "SRS Delta Regions",
  srs_n_bgd: "SRS Beta-Gamma-Delta Count",
  srs_max_mag_rank: "SRS Peak Magnetic Class",
  srs_ew_area_asym: "SRS E/W Area Asymmetry",
  carr27_area_log: "27d Carrington Spot Area",
  carr27_mx_72h: "27d Carrington M/X Rate",
  xrsb_bg_6h: "XRS-B 6h Background Floor",
  xrsb_bg_24h: "XRS-B 24h Background Floor",
  xrsb_bg_72h: "XRS-B 72h Background Floor",
  xrsb_max_6h: "XRS-B 6h Peak Flux",
  xrsb_max_24h: "XRS-B 24h Peak Flux",
  xrsb_max_72h: "XRS-B 72h Peak Flux",
  xrsb_spike_6h: "XRS-B 6h Spike Above Base",
  xrsb_spike_24h: "XRS-B 24h Spike Above Base",
  xrsa_max_6h: "XRS-A 6h Hard Peak",
  xrsa_max_24h: "XRS-A 24h Hard Peak",
  hard_med_6h: "XRS Hardness Ratio (6h)",
  hard_p90_6h: "XRS Hardness 90th Pct (6h)",
  hard_p90_24h: "XRS Hardness 90th Pct (24h)",
  hard_slope_24h: "XRS Hardness Trend (24h)",
};

function formatRelativeHours(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const hrs = Math.max(0, Math.round((Date.now() - ts) / 3600_000));
  if (hrs < 1) return "Under 1h ago";
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function FlareEventsDrawer({ details }: FlareEventsDrawerProps) {
  const [tab, setTab] = useState<"events" | "explain">("events");

  const events = details?.recent_events ?? [];
  const holdout = details?.holdout_metrics;
  const tssVal = holdout?.tss_best ?? holdout?.tss;
  const contributions = Object.entries(details?.contributions ?? {})
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 6);

  const maxAbsContrib = Math.max(
    0.1,
    ...contributions.map(([, val]) => Math.abs(val))
  );

  return (
    <div className="ops-panel ops-panel-3d flex h-full flex-col rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/12 text-amber-300">
            <SolarFlareIcon className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
              Flare Intelligence &amp; Events
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              7 day GOES M/X catalog and Flare v4.0.1 calibration
            </p>
          </div>
        </div>

        <div className="ops-inset flex gap-0.5 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setTab("events")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
              tab === "events"
                ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Flame className="h-3 w-3" />
            <span>GOES Log ({events.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("explain")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
              tab === "explain"
                ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <BarChart2 className="h-3 w-3" />
            <span>Model Drivers</span>
          </button>
        </div>
      </div>

      {holdout && (holdout.roc_auc != null || tssVal != null || holdout.pr_auc != null) && (
        <div className="mt-3.5 flex flex-wrap gap-2 text-[11px] tabular-nums">
          {holdout.roc_auc != null && (
            <span className="ops-inset rounded-md px-2.5 py-1 text-slate-400">
              Holdout ROC AUC{" "}
              <strong className="ml-1 text-sky-300">
                {holdout.roc_auc.toFixed(3)}
              </strong>
            </span>
          )}
          {tssVal != null && (
            <span className="ops-inset rounded-md px-2.5 py-1 text-slate-400">
              Skill TSS{" "}
              <strong className="ml-1 text-emerald-300">
                {tssVal.toFixed(3)}
              </strong>
            </span>
          )}
          {holdout.pr_auc != null && (
            <span className="ops-inset rounded-md px-2.5 py-1 text-slate-400">
              PR AUC{" "}
              <strong className="ml-1 text-amber-300">
                {holdout.pr_auc.toFixed(3)}
              </strong>
            </span>
          )}
        </div>
      )}

      <div className="mt-4 flex-1">
        {tab === "events" ? (
          events.length === 0 ? (
            <div className="ops-inset flex h-[210px] flex-col items-center justify-center rounded-xl p-6 text-center">
              <ShieldCheck className="mb-2 h-7 w-7 text-emerald-400/80" />
              <p className="text-xs font-medium text-slate-200">
                No M or X Class Solar Flares in Past 7 Days
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                GOES X-ray background remains below M1.0 threshold
              </p>
            </div>
          ) : (
            <div className="max-h-[245px] space-y-2 overflow-y-auto pr-1">
              {events.map((ev, idx) => (
                <div
                  key={`${ev.begin_time}-${idx}`}
                  className="ops-inset flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        ev.is_x
                          ? "border-rose-500/45 bg-rose-500/15 text-rose-300"
                          : "border-amber-500/45 bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {ev.class_type}
                    </span>
                    <div>
                      <div className="font-medium text-slate-200 tabular-nums">
                        {new Date(ev.begin_time).toISOString().slice(0, 16).replace("T", " ")}Z
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {formatRelativeHours(ev.begin_time)}
                      </div>
                    </div>
                  </div>

                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    Score {ev.score.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )
        ) : contributions.length === 0 ? (
          <div className="ops-inset flex h-[210px] items-center justify-center rounded-xl text-xs text-slate-500">
            Run Sync to compute feature logit contributions.
          </div>
        ) : (
          <div className="space-y-2.5">
            {contributions.map(([key, val]) => {
              const pct = Math.min(100, (Math.abs(val) / maxAbsContrib) * 100);
              const positive = val >= 0;
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300">
                      {FEATURE_LABELS[key] || key}
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        positive ? "text-amber-300" : "text-sky-300"
                      }`}
                    >
                      {positive ? "+" : ""}
                      {val.toFixed(3)}
                    </span>
                  </div>
                  <div className="ops-inset h-1.5 w-full overflow-hidden rounded-full">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        positive
                          ? "bg-gradient-to-r from-amber-500 to-rose-400"
                          : "bg-gradient-to-r from-sky-500 to-emerald-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
