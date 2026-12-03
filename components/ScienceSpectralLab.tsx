"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Sun } from "lucide-react";
import { API_BASE } from "@/lib/siteConfig";
import type { LiveFlareDetails } from "@/components/ScienceTechnicalDrawer";
import type { SdoLayer } from "@/types";

interface ChannelStory {
  id: SdoLayer;
  tabLabel: string;
  headline: string;
  commentary: string;
  signalNote: string;
}

const CHANNELS: ChannelStory[] = [
  {
    id: "aia_193",
    tabLabel: "193Å Corona",
    headline: "1.2-Million-Kelvin Solar Corona",
    commentary:
      "Extreme-ultraviolet light traces superheated plasma arches above active sunspot groups, exposing dark coronal holes that funnel fast solar wind streams toward Earth.",
    signalNote:
      "Captures magnetic heating buildup inside coronal loops ahead of impulsive X-ray emission.",
  },
  {
    id: "hmi_mag",
    tabLabel: "HMI Magnetogram",
    headline: "Photospheric Magnetic Field Polarity",
    commentary:
      "Helioseismic and Magnetic Imager maps positive and negative magnetic poles across the solar surface. Dense clusters of mixed polarity store the free magnetic energy required for major flares.",
    signalNote:
      "Derives peak unsigned flux (bz_p995) and Mount Wilson active-region complexity.",
  },
  {
    id: "physics_rgb",
    tabLabel: "AI Physics Tensor",
    headline: "Unified 3-Channel Solar Disk Tensor",
    commentary:
      "Aligns coronal brightness, magnetic field magnitude, and flux-gated neutral-line shear into a circularly masked 256×256 input inspected alongside continuous GOES XRS measurements.",
    signalNote:
      "Measures sheared polarity inversion boundaries (pil_core_area & pil_clean_p995) without limb artifacts.",
  },
];

const FLARE_DRIVERS = [
  {
    num: "01",
    title: "Polarity Inversion Shear",
    detail:
      "When opposite magnetic poles press tightly together inside delta sunspots, distorted field lines store energy capable of rapid reconnection.",
  },
  {
    num: "02",
    title: "GOES X-Ray Persistence",
    detail:
      "Active regions already sustaining elevated soft and hard background flux over 6–72 hours remain statistically prone to follow-on M- and X-class eruptions.",
  },
  {
    num: "03",
    title: "Peak Magnetic Concentration",
    detail:
      "Concentrated surface field strength separates minor quiet-Sun brightening from major active regions capable of R2–R5 radio blackouts.",
  },
];

interface ScienceSpectralLabProps {
  onOpenDrawerExternal: () => void;
}

export default function ScienceSpectralLab({
  onOpenDrawerExternal,
}: ScienceSpectralLabProps) {
  const [selectedLayer, setSelectedLayer] = useState<SdoLayer>("aia_193");
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [liveDetails, setLiveDetails] = useState<LiveFlareDetails | null>(null);
  const [apiReachable, setApiReachable] = useState<boolean>(false);
  const [cacheBust, setCacheBust] = useState<number>(1);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    async function fetchDetails() {
      try {
        const res = await fetch(`${API_BASE}/api/flare/details`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as LiveFlareDetails;
        if (!mounted) return;
        setLiveDetails(json);
        setApiReachable(true);
      } catch {
        if (!mounted) return;
        setApiReachable(false);
      }
    }

    fetchDetails();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  const current =
    CHANNELS.find((ch) => ch.id === selectedLayer) ?? CHANNELS[0];
  const imgUrl = `${API_BASE}/api/sdo/${current.id}?v=${cacheBust}`;
  const hasError = Boolean(imgErrors[current.id]);

  const livePilCore =
    liveDetails?.physics?.pil_core_area ??
    liveDetails?.pil_core_area ??
    liveDetails?.physics?.pil_max;

  const mxPct =
    liveDetails?.flare_probability != null
      ? `${(liveDetails.flare_probability * 100).toFixed(1)}%`
      : "—";
  const xPct =
    liveDetails?.x_prob_24h != null
      ? `${(liveDetails.x_prob_24h * 100).toFixed(1)}%`
      : "—";

  const telemetryRows = [
    {
      label: "GOES XRS",
      value: liveDetails?.xrs_background_class || "Standby",
    },
    {
      label: "Magnetic Class",
      value: liveDetails?.srs_max_mag_class || "Standby",
    },
    {
      label: "PIL Core Area",
      value: livePilCore != null ? `${(livePilCore * 100).toFixed(2)}%` : "—",
    },
    {
      label: "M+ / X-Class 24h",
      value: `${mxPct} / ${xPct}`,
    },
  ];

  return (
    <section
      id="solar-vision"
      className="scroll-mt-24 border-t border-white/10 py-20 sm:py-24"
    >
      {/* Clean Header */}
      <div className="flex flex-col justify-between gap-4 pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400 uppercase">
            NASA SDO · Flare v4.0.1
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Live Solar Observatory
          </h2>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <span className={apiReachable ? "text-emerald-300" : "text-slate-500"}>
            {apiReachable ? "Live SDO Feed" : "Offline Standby"}
          </span>
          <span className="text-slate-600">·</span>
          <button
            type="button"
            onClick={onOpenDrawerExternal}
            className="cursor-pointer text-sky-300 transition hover:text-sky-200"
          >
            Inspect Full Model Specs →
          </button>
        </div>
      </div>

      {/* Open Obsidian Asymmetric Body */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left 5 Cols: Bare Solar Disk + Underline Wavelength Tabs + Optical Reticle */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-4 border-b border-white/10">
            <div
              className="flex items-center gap-6"
              role="tablist"
              aria-label="Solar observation wavelengths"
            >
              {CHANNELS.map((ch) => {
                const active = ch.id === current.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedLayer(ch.id)}
                    className={`cursor-pointer border-b-2 py-2.5 text-xs font-medium transition ${
                      active
                        ? "border-amber-400 text-white"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {ch.tabLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Reload solar image"
              onClick={() => {
                setImgErrors({});
                setCacheBust((n) => n + 1);
              }}
              className="cursor-pointer p-1.5 text-slate-500 transition hover:text-white"
              title="Refresh SDO frame"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative mx-auto flex aspect-square w-full max-w-[440px] items-center justify-center overflow-hidden bg-[#05070B]">
            {!hasError ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgUrl}
                  alt={`NASA SDO ${current.tabLabel} full solar disk`}
                  onError={() =>
                    setImgErrors((prev) => ({ ...prev, [current.id]: true }))
                  }
                  className="h-full w-full object-contain p-5"
                />
                {/* Optical Edge Vignette + Precision Heliographic Reticle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_58%,#05070B_92%)]"
                />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 200 200"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <circle
                    cx="100"
                    cy="100"
                    r="86"
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="0.6"
                    strokeDasharray="2 4"
                  />
                  {/* Cardinal limb ticks */}
                  <line x1="100" y1="6" x2="100" y2="16" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                  <line x1="100" y1="184" x2="100" y2="194" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                  <line x1="6" y1="100" x2="16" y2="100" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                  <line x1="184" y1="100" x2="194" y2="100" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                  <text x="100" y="13" textAnchor="middle" fill="rgba(148,163,184,0.65)" fontSize="5" fontFamily="monospace">
                    N
                  </text>
                  <text x="100" y="191" textAnchor="middle" fill="rgba(148,163,184,0.65)" fontSize="5" fontFamily="monospace">
                    S
                  </text>
                </svg>
              </>
            ) : (
              <div className="flex flex-col items-center px-6 text-center">
                <Sun className="h-8 w-8 text-amber-300/75" />
                <div className="mt-3 text-sm font-medium text-white">
                  {current.tabLabel}
                </div>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Connect to the PRISM FastAPI service to inspect live NASA SDO solar disk frames.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right 7 Cols: Open Editorial Commentary & Hairline Telemetry Ledger */}
        <div className="space-y-8 lg:col-span-7">
          <div className="space-y-2.5">
            <h3 className="text-xl font-semibold tracking-tight text-white">
              {current.headline}
            </h3>
            <p className="text-sm leading-relaxed text-slate-300">
              {current.commentary}
            </p>
            <p className="font-mono text-xs text-sky-300/90">
              {current.signalNote}
            </p>
          </div>

          {/* Hairline Live Telemetry Strip */}
          <div className="grid grid-cols-2 divide-y divide-white/10 border-y border-white/10 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {telemetryRows.map((item) => (
              <div key={item.label} className="px-4 py-4 first:pl-0">
                <div className="font-mono text-[10px] tracking-wider text-slate-500 uppercase">
                  {item.label}
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-white tabular-nums">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Physical Flare Drivers Ledger */}
          <div>
            <h4 className="mb-3 font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">
              Physical Flare Drivers
            </h4>
            <div className="divide-y divide-white/10 border-y border-white/10">
              {FLARE_DRIVERS.map((drv) => (
                <div
                  key={drv.num}
                  className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <div className="flex w-48 shrink-0 items-baseline gap-3">
                    <span className="font-mono text-xs text-amber-300 tabular-nums">
                      {drv.num}
                    </span>
                    <span className="text-xs font-semibold text-white">
                      {drv.title}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {drv.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
