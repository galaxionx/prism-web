"use client";

import { useState } from "react";
import {
  Sun,
  Layers,
  Magnet,
  Maximize2,
  X,
  Crosshair,
  ZoomIn,
  SlidersHorizontal,
  Columns2,
} from "lucide-react";
import { FlareData, SdoLayer } from "@/types";
import { API_BASE } from "@/hooks/useSpaceWeatherData";
import { SolarFlareIcon } from "@/components/SpaceIcons";

interface SolarObservatoryProps {
  flare: FlareData | null;
  imgVersion: number;
}

type FilterMode = "natural" | "contrast" | "corona";
type ZoomLevel = 1 | 1.5 | 2;

const LAYERS: {
  id: SdoLayer;
  label: string;
  sub: string;
  desc: string;
}[] = [
  {
    id: "aia_193",
    label: "AIA 193Å",
    sub: "Corona EUV",
    desc: "1.2M K plasma loops, coronal holes, and active-region flare brightening.",
  },
  {
    id: "hmi_mag",
    label: "HMI Mag",
    sub: "Line of Sight Bz",
    desc: "Photospheric magnetic polarity showing positive and negative flux regions.",
  },
  {
    id: "physics_rgb",
    label: "Physics RGB",
    sub: "v4.0.1 Tensor",
    desc: "Composite tensor combining EUV 193Å, unsigned flux density, and flux-gated PIL shear.",
  },
];

const FILTERS: { id: FilterMode; label: string; css: string }[] = [
  { id: "natural", label: "Natural", css: "" },
  {
    id: "contrast",
    label: "Contrast",
    css: "contrast-125 brightness-110 saturate-125",
  },
  {
    id: "corona",
    label: "Corona+",
    css: "contrast-150 brightness-125 hue-rotate-15",
  },
];

const ZOOMS: ZoomLevel[] = [1, 1.5, 2];

export default function SolarObservatory({
  flare,
  imgVersion,
}: SolarObservatoryProps) {
  const [activeLayer, setActiveLayer] = useState<SdoLayer>("aia_193");
  const [imgError, setImgError] = useState<Record<string, boolean>>({});
  const [showReticle, setShowReticle] = useState(true);
  const [filterMode, setFilterMode] = useState<FilterMode>("natural");
  const [zoom, setZoom] = useState<ZoomLevel>(1);
  const [expanded, setExpanded] = useState(false);
  const [splitCompare, setSplitCompare] = useState(false);
  const [compareLayer, setCompareLayer] = useState<SdoLayer>("hmi_mag");

  const currentMeta = LAYERS.find((l) => l.id === activeLayer) || LAYERS[0];
  const currentFilter =
    FILTERS.find((f) => f.id === filterMode) || FILTERS[0];
  const imgUrl = `${API_BASE}/api/sdo/${activeLayer}?v=${imgVersion}`;

  const bzNorm = Math.min(100, Math.round((flare?.bz_p995 ?? 0) * 100));
  const hasCoreArea = flare?.pil_core_area != null;
  const coreAreaPct = (flare?.pil_core_area ?? 0) * 100;
  const pilNorm = hasCoreArea
    ? Math.min(100, Math.round((coreAreaPct / 12.0) * 100))
    : Math.min(
        100,
        Math.round((flare?.pil_clean_p995 ?? flare?.pil_shear_max ?? 0) * 100)
      );
  const pilStatusLabel = pilNorm >= 70 ? "High Shear" : pilNorm >= 35 ? "Moderate" : "Nominal";

  const cycleZoom = () => {
    const idx = ZOOMS.indexOf(zoom);
    setZoom(ZOOMS[(idx + 1) % ZOOMS.length]);
  };

  const cycleFilter = () => {
    const idx = FILTERS.findIndex((f) => f.id === filterMode);
    setFilterMode(FILTERS[(idx + 1) % FILTERS.length].id);
  };

  return (
    <>
      <div className="ops-panel ops-panel-3d flex h-full flex-col rounded-2xl p-5">
        {/* Clean Uncrowded Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/12 text-amber-300">
              <SolarFlareIcon className="h-4 w-4" />
            </span>
            <h3 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
              SDO Observatory
            </h3>
          </div>

          <div className="ops-inset flex items-center gap-0.5 rounded-lg p-1">
            <button
              type="button"
              onClick={cycleFilter}
              className={`rounded-md p-1.5 transition ${
                filterMode !== "natural"
                  ? "bg-amber-500/20 text-amber-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title={`Optical Filter: ${currentFilter.label} (click to cycle)`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={cycleZoom}
              className={`rounded-md p-1.5 transition ${
                zoom > 1
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title={`Zoom: ${zoom}x (click to cycle)`}
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setShowReticle((v) => !v)}
              className={`rounded-md p-1.5 transition ${
                showReticle
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="Toggle heliographic reticle"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="rounded-md p-1.5 text-slate-400 transition hover:text-white"
              title="Inspect full resolution disk"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Layer Tabs */}
        <div className="ops-inset mt-3.5 grid grid-cols-3 gap-1 rounded-xl p-1">
          {LAYERS.map((layer) => {
            const active = layer.id === activeLayer;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => {
                  setActiveLayer(layer.id);
                  setImgError((prev) => ({ ...prev, [layer.id]: false }));
                }}
                className={`rounded-lg px-2 py-1.5 text-center transition ${
                  active
                    ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40"
                    : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-200"
                }`}
              >
                <div className="text-[11px] font-semibold">{layer.label}</div>
                <div className="text-[9px] text-slate-400">{layer.sub}</div>
              </button>
            );
          })}
        </div>

        {/* 3D Beveled Solar Disk Viewport */}
        <div
          onClick={() => !imgError[activeLayer] && setExpanded(true)}
          className="group relative mt-3.5 aspect-square w-full cursor-zoom-in overflow-hidden rounded-2xl border border-white/[0.08] bg-black shadow-[inset_0_0_40px_rgba(0,0,0,0.9),0_12px_28px_-14px_rgba(251,191,36,0.2)]"
        >
          {!imgError[activeLayer] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imgUrl}
              alt={`Live SDO ${currentMeta.label}`}
              onError={() =>
                setImgError((prev) => ({ ...prev, [activeLayer]: true }))
              }
              style={{ transform: `scale(${zoom})` }}
              className={`h-full w-full object-contain transition duration-500 ${currentFilter.css}`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
              <Sun className="mb-2 h-8 w-8 text-slate-700" />
              <p>Image not available yet.</p>
              <p className="mt-1 text-[11px] text-slate-600">
                Click Sync to run live pipeline
              </p>
            </div>
          )}

          {showReticle && !imgError[activeLayer] && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
            >
              <circle
                cx="50"
                cy="50"
                r="39"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="0.35"
                strokeDasharray="2 2"
              />
              <ellipse
                cx="50"
                cy="50"
                rx="39"
                ry="16"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="0.22"
                strokeDasharray="1.5 2.5"
              />
              <ellipse
                cx="50"
                cy="50"
                rx="16"
                ry="39"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="0.22"
                strokeDasharray="1.5 2.5"
              />
              <line
                x1="50"
                y1="8"
                x2="50"
                y2="92"
                stroke="#38bdf8"
                strokeWidth="0.25"
                strokeDasharray="1.5 2.5"
              />
              <line
                x1="8"
                y1="50"
                x2="92"
                y2="50"
                stroke="#38bdf8"
                strokeWidth="0.25"
                strokeDasharray="1.5 2.5"
              />
            </svg>
          )}

          <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-black/75 px-2.5 py-1 text-[10px] font-medium text-slate-200 backdrop-blur-sm">
            <Layers className="h-3 w-3 text-sky-400" />
            <span>{currentMeta.label}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </div>

          {(zoom > 1 || filterMode !== "natural") && (
            <div className="pointer-events-none absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
              {filterMode !== "natural" && (
                <span className="rounded-md border border-amber-400/30 bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-sm">
                  {currentFilter.label}
                </span>
              )}
              {zoom > 1 && (
                <span className="rounded-md border border-sky-400/30 bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-sky-300 tabular-nums backdrop-blur-sm">
                  {zoom}x
                </span>
              )}
            </div>
          )}
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
          {currentMeta.desc}
        </p>

        {/* Magnetic Diagnostics */}
        <div className="mt-auto space-y-2.5 border-t border-white/[0.07] pt-3.5">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            <span className="inline-flex items-center gap-1.5">
              <Magnet className="h-3.5 w-3.5 text-sky-400" />
              Disk Magnetic Diagnostics
            </span>
            <span className="text-[9px] text-slate-400">{pilStatusLabel}</span>
          </div>

          <div>
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Unsigned Flux |Bz|</span>
              <span className="font-semibold text-slate-200 tabular-nums">
                {bzNorm}%
              </span>
            </div>
            <div className="ops-inset mt-1 h-2 w-full overflow-hidden rounded-full">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-500"
                style={{ width: `${bzNorm}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">
                {hasCoreArea ? "Flux-Gated PIL Core Area" : "Peak PIL Shear"}
              </span>
              <span className="font-semibold text-slate-200 tabular-nums">
                {hasCoreArea ? `${coreAreaPct.toFixed(2)}% disk` : `${pilNorm}%`}
              </span>
            </div>
            <div className="ops-inset mt-1 h-2 w-full overflow-hidden rounded-full">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-500"
                style={{ width: `${pilNorm}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] tabular-nums">
            <div className="ops-inset flex items-center justify-between rounded-lg px-2.5 py-1.5">
              <span className="text-slate-400">GOES XRS</span>
              <strong className="text-slate-200">
                {flare?.xrs_background_class || "B1.0"}
              </strong>
            </div>
            <div className="ops-inset flex items-center justify-between rounded-lg px-2.5 py-1.5">
              <span className="text-slate-400">SRS Class</span>
              <strong className="truncate pl-1 text-slate-200">
                {flare?.srs_max_mag_class || "Quiet"}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Inspector */}
      {expanded && (
        <div
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`ops-panel relative w-full rounded-2xl p-4 transition-all ${
              splitCompare ? "max-w-5xl" : "max-w-2xl"
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-semibold tracking-wider text-white uppercase">
                  SDO Full Disk Inspector {currentMeta.label}
                </h4>
                <p className="text-[11px] text-slate-400">{currentMeta.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="rounded-lg border border-white/[0.12] bg-[#111318] p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="ops-inset flex gap-1 rounded-lg p-1">
                  {LAYERS.map((layer) => (
                    <button
                      key={layer.id}
                      type="button"
                      onClick={() => {
                        setActiveLayer(layer.id);
                        setImgError((prev) => ({ ...prev, [layer.id]: false }));
                      }}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                        activeLayer === layer.id
                          ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/40"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSplitCompare((v) => {
                      const next = !v;
                      if (next && compareLayer === activeLayer) {
                        const alt = LAYERS.find((l) => l.id !== activeLayer);
                        if (alt) setCompareLayer(alt.id);
                      }
                      return next;
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
                    splitCompare
                      ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                      : "border-white/[0.08] bg-[#111318] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  <span>Compare Split</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterMode(f.id)}
                    className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                      filterMode === f.id
                        ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                        : "border-white/[0.08] bg-[#111318] text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {splitCompare ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {[activeLayer, compareLayer].map((layerId, idx) => {
                  const meta = LAYERS.find((l) => l.id === layerId) || LAYERS[0];
                  return (
                    <div key={idx} className="space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-200">
                          {idx === 0 ? "Primary Channel" : "Comparison Channel"}
                        </span>
                        {idx === 1 ? (
                          <div className="ops-inset flex gap-1 rounded-md p-0.5">
                            {LAYERS.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setCompareLayer(opt.id)}
                                className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                                  compareLayer === opt.id
                                    ? "bg-white/[0.08] text-white"
                                    : "text-slate-400 hover:text-slate-200"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span className="text-sky-300">{meta.label}</span>
                        )}
                      </div>
                      <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-white/[0.08] bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`${API_BASE}/api/sdo/${layerId}?v=${imgVersion}`}
                          alt={`SDO ${meta.label}`}
                          style={{ transform: `scale(${zoom})` }}
                          className={`h-full w-full object-contain transition duration-300 ${currentFilter.css}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-white/[0.08] bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgUrl}
                  alt={`Full resolution SDO ${currentMeta.label}`}
                  style={{ transform: `scale(${zoom})` }}
                  className={`h-full w-full object-contain transition duration-300 ${currentFilter.css}`}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
