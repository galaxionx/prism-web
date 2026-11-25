"use client";

import { useState } from "react";
import { Sun, Layers, Magnet, Maximize2, X, Crosshair } from "lucide-react";
import { FlareData, SdoLayer } from "@/types";
import { API_BASE } from "@/hooks/useSpaceWeatherData";

interface SolarObservatoryProps {
  flare: FlareData | null;
  imgVersion: number;
}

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
    sub: "Line-of-Sight Bz",
    desc: "Photospheric magnetic polarity (white positive / black negative flux).",
  },
  {
    id: "physics_rgb",
    label: "Physics RGB",
    sub: "v2.5 Tensor",
    desc: "R: EUV 193Å · G: Unsigned Flux |Bz| · B: Polarity Inversion Line (PIL) Shear.",
  },
];

export default function SolarObservatory({
  flare,
  imgVersion,
}: SolarObservatoryProps) {
  const [activeLayer, setActiveLayer] = useState<SdoLayer>("aia_193");
  const [imgError, setImgError] = useState<Record<string, boolean>>({});
  const [showReticle, setShowReticle] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const currentMeta = LAYERS.find((l) => l.id === activeLayer) || LAYERS[0];
  const imgUrl = `${API_BASE}/api/sdo/${activeLayer}?v=${imgVersion}`;

  const bzNorm = Math.min(100, Math.round((flare?.bz_p995 ?? 0) * 100));
  const pilNorm = Math.min(100, Math.round((flare?.pil_shear_max ?? 0) * 100));

  return (
    <>
      <div className="ops-panel flex h-full flex-col rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-amber-400" />
            <h3 className="text-xs font-semibold tracking-[0.14em] text-slate-200">
              SDO SOLAR OBSERVATORY
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowReticle((v) => !v)}
              className={`rounded-md border p-1.5 transition ${
                showReticle
                  ? "border-sky-400/40 bg-sky-500/15 text-sky-300"
                  : "border-slate-800 bg-slate-950/70 text-slate-500 hover:text-slate-300"
              }`}
              title="Toggle heliographic reticle"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="rounded-md border border-slate-800 bg-slate-950/70 p-1.5 text-slate-400 transition hover:border-slate-600 hover:text-white"
              title="Inspect full-resolution disk"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800/90 bg-slate-950/80 p-1">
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
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                }`}
              >
                <div className="text-[11px] font-semibold">{layer.label}</div>
                <div className="text-[9px] text-slate-400">{layer.sub}</div>
              </button>
            );
          })}
        </div>

        {/* Solar Disk Viewport */}
        <div
          onClick={() => !imgError[activeLayer] && setExpanded(true)}
          className="group relative mt-4 aspect-square w-full cursor-zoom-in overflow-hidden rounded-xl border border-slate-800 bg-black"
        >
          {!imgError[activeLayer] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imgUrl}
              alt={`Live SDO ${currentMeta.label}`}
              onError={() =>
                setImgError((prev) => ({ ...prev, [activeLayer]: true }))
              }
              className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
              <Sun className="mb-2 h-8 w-8 text-slate-700" />
              <p>Image not available yet.</p>
              <p className="mt-1 text-[11px] text-slate-600">
                Click SYNC to run live pipeline
              </p>
            </div>
          )}

          {showReticle && !imgError[activeLayer] && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            >
              <circle cx="50" cy="50" r="39" fill="none" stroke="#38bdf8" strokeWidth="0.35" strokeDasharray="2 2" />
              <line x1="50" y1="8" x2="50" y2="92" stroke="#38bdf8" strokeWidth="0.25" strokeDasharray="1.5 2.5" />
              <line x1="8" y1="50" x2="92" y2="50" stroke="#38bdf8" strokeWidth="0.25" strokeDasharray="1.5 2.5" />
            </svg>
          )}

          <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-black/70 px-2.5 py-1 text-[10px] font-medium tracking-wider text-slate-200 backdrop-blur-sm">
            <Layers className="h-3 w-3 text-sky-400" />
            {currentMeta.label} · LIVE
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
          {currentMeta.desc}
        </p>

        <div className="mt-auto space-y-2.5 border-t border-slate-800/80 pt-3.5">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-widest text-slate-400">
            <Magnet className="h-3.5 w-3.5 text-sky-400" />
            DISK MAGNETIC DIAGNOSTICS
          </div>

          <div>
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Unsigned Flux |Bz| (99.5th pct)</span>
              <span className="font-semibold text-slate-200 tabular-nums">{bzNorm}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-500"
                style={{ width: `${bzNorm}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Peak PIL Delta-Spot Shear</span>
              <span className="font-semibold text-slate-200 tabular-nums">{pilNorm}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-500"
                style={{ width: `${pilNorm}%` }}
              />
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
            className="ops-panel relative w-full max-w-2xl rounded-2xl p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-semibold tracking-[0.16em] text-white">
                  SDO FULL-DISK INSPECTOR · {currentMeta.label}
                </h4>
                <p className="text-[11px] text-slate-400">{currentMeta.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-slate-800 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgUrl}
                alt={`Full-res SDO ${currentMeta.label}`}
                className="h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}