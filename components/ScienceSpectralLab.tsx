"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, RefreshCw, Sun } from "lucide-react";
import { API_BASE } from "@/lib/siteConfig";
import type { LiveFlareDetails } from "@/components/ScienceTechnicalDrawer";
import type { SdoLayer } from "@/types";

interface ChannelStory {
  id: SdoLayer;
  tabLabel: string;
  headline: string;
  whatYouSee: string;
  aiFocus: string;
}

const CHANNELS: ChannelStory[] = [
  {
    id: "aia_193",
    tabLabel: "193Å Corona",
    headline: "1.2-Million-Kelvin Solar Corona",
    whatYouSee:
      "Bright glowing white patches highlight hot magnetic active regions where explosive flares build up. Dark shadows across the disk are coronal holes—open magnetic valleys blowing high-speed solar wind streams toward Earth.",
    aiFocus:
      "Pairs outer coronal brightening with GOES soft X-ray persistence before flare onset.",
  },
  {
    id: "hmi_mag",
    tabLabel: "Magnetic Field",
    headline: "Photospheric Magnetic Polarity",
    whatYouSee:
      "Bright white and dark black islands show opposite north and south magnetic poles pushing against each other on the Sun's surface. Where opposite polarities crowd tightly together, magnetic tension stores the fuel for eruptions.",
    aiFocus:
      "Measures concentrated surface flux and NOAA active-region magnetic classifications.",
  },
  {
    id: "physics_rgb",
    tabLabel: "AI Physics Composite",
    headline: "Three-Channel Vision Disk Input",
    whatYouSee:
      "Blends extreme-ultraviolet corona glow, surface magnetic field strength, and magnetic shear boundary ridges into one circularly masked false-color portrait—highlighting the exact fault lines most likely to snap.",
    aiFocus:
      "Isolates flux-gated polarity shear zones across sunspots for the Flare v4.0.1 vision head.",
  },
];

const FLARE_SIGNPOSTS = [
  {
    num: "01",
    title: "Pressed Opposite Poles",
    detail:
      "Where white and black magnetic regions border tightly along a shear ridge, field lines twist until they snap and release X-rays.",
  },
  {
    num: "02",
    title: "Rising X-Ray Baseline",
    detail:
      "Elevated background X-ray brightness over 6 to 72 hours reveals restless sunspot groups likely to erupt repeatedly.",
  },
  {
    num: "03",
    title: "Dark Coronal Holes",
    detail:
      "Cooler dark cavities on the 193Å disk funnel fast 600 to 800 km per second solar wind streams across space two to four days later.",
  },
];

interface ScienceSpectralLabProps {
  onOpenDrawerExternal: () => void;
}

export default function ScienceSpectralLab({
  onOpenDrawerExternal,
}: ScienceSpectralLabProps) {
  const [selectedLayer, setSelectedLayer] = useState<SdoLayer>("aia_193");
  const [showSignpostsMobile, setShowSignpostsMobile] = useState(false);
  const [cacheBust, setCacheBust] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [liveDetails, setLiveDetails] = useState<LiveFlareDetails | null>(null);
  const [apiReachable, setApiReachable] = useState(false);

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

  const splitReadouts = [
    {
      label: "GOES X-Ray Floor",
      value: liveDetails?.xrs_background_class || "Standby",
    },
    {
      label: "Magnetic Class",
      value: liveDetails?.srs_max_mag_class || "Standby",
    },
    {
      label: "Active Shear Area",
      value: livePilCore != null ? `${(livePilCore * 100).toFixed(2)}%` : "—",
    },
    {
      label: "24h M+ Flare Risk",
      value: mxPct,
    },
    {
      label: "24h X-Class Risk",
      value: xPct,
    },
  ];

  return (
    <section
      id="solar-vision"
      className="relative scroll-mt-24 border-t border-white/[0.08] bg-[#050608]"
    >
      {/* Subtle radial corona glow tucked softly behind the SDO disk column */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_42%_52%_at_24%_54%,rgba(245,158,11,0.09),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[1320px] px-4 py-14 md:px-8 md:py-20 lg:py-24">
        {/* Open Header (Zero Outer Box) */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] tracking-[0.2em] text-amber-300/90 uppercase">
              NASA SDO · Flare v4.0.1
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Live Solar Observatory
            </h2>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                apiReachable ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
              }`}
            />
            <span className={apiReachable ? "text-emerald-300" : "text-slate-400"}>
              {apiReachable ? "Live SDO Feed" : "Offline Standby"}
            </span>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left 5 Cols: Real NASA SDO Image Against Deep Obsidian with Optical Calibration Ticks */}
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <div
                className="flex flex-wrap items-center gap-3 md:gap-5"
                role="tablist"
                aria-label="Solar observation wavelengths"
              >
                {CHANNELS.map((ch) => {
                  const active = ch.id === current.id;
                  const shortMobile =
                    ch.id === "physics_rgb" ? "AI Physics" : ch.tabLabel;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedLayer(ch.id)}
                      className={`cursor-pointer border-b-2 pb-1.5 text-xs font-medium transition ${
                        active
                          ? "border-amber-400 text-white"
                          : "border-transparent text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <span className="md:hidden">{shortMobile}</span>
                      <span className="hidden md:inline">{ch.tabLabel}</span>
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
                className="cursor-pointer rounded-lg border border-white/10 bg-white/[0.03] p-2 text-slate-400 transition hover:border-white/25 hover:text-white"
                title="Refresh SDO frame"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#050608]">
              {/* Subtle Optical Corner Calibration Ticks */}
              <span aria-hidden="true" className="pointer-events-none absolute top-2 left-2 h-4 w-4 border-t border-l border-white/25" />
              <span aria-hidden="true" className="pointer-events-none absolute top-2 right-2 h-4 w-4 border-t border-r border-white/25" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b border-l border-white/25" />
              <span aria-hidden="true" className="pointer-events-none absolute right-2 bottom-2 h-4 w-4 border-r border-b border-white/25" />

              {!hasError ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgUrl}
                    alt={`NASA SDO ${current.tabLabel} full solar disk`}
                    onError={() =>
                      setImgErrors((prev) => ({ ...prev, [current.id]: true }))
                    }
                    className="h-full w-full object-contain p-7"
                  />
                  {/* Radial edge vignette feathering disk cleanly into obsidian background */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_58%,#050608_95%)]"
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
                    <line x1="100" y1="2" x2="100" y2="8" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                    <line x1="100" y1="192" x2="100" y2="198" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                    <line x1="2" y1="100" x2="8" y2="100" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                    <line x1="192" y1="100" x2="198" y2="100" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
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
                  <Sun className="h-8 w-8 text-amber-300/80" />
                  <div className="mt-3 text-sm font-medium text-white">
                    {current.tabLabel}
                  </div>
                  <p className="mt-1 max-w-xs text-xs text-slate-400">
                    Connect to the PRISM FastAPI server to inspect live NASA SDO frames.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right 7 Cols: What You Are Looking At + Clean Split Readouts + Single Benchmarks Trigger */}
          <div className="space-y-6 md:space-y-7 lg:col-span-7">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] tracking-[0.16em] text-slate-400 uppercase">
                  What You Are Looking At
                </p>
                <span className="rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200 tabular-nums md:hidden">
                  Active Shear {livePilCore != null ? `${(livePilCore * 100).toFixed(2)}%` : "—"}
                </span>
              </div>
              <h3 className="text-xl font-bold text-white sm:text-2xl">
                {current.headline}
              </h3>
              <p className="text-sm leading-relaxed text-slate-200">
                {current.whatYouSee}
              </p>
              <p className="font-mono text-xs text-sky-300/90">
                {current.aiFocus}
              </p>
            </div>

            {/* Symmetrical 2x2 Readouts on Mobile (< 768px) */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 md:hidden">
              {[
                splitReadouts[0],
                splitReadouts[1],
                splitReadouts[3],
                splitReadouts[4],
              ].map((item) => (
                <div key={item.label} className="bg-[#0B0D11] p-3.5">
                  <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    {item.label}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>

            {/* 5 Clean Architectural Metric Readouts (Frozen on Desktop) */}
            <div className="hidden grid-cols-5 divide-x divide-white/10 border-y border-white/10 md:grid">
              {splitReadouts.map((item) => (
                <div key={item.label} className="px-3 py-3.5 first:pl-0 last:pr-0">
                  <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    {item.label}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums sm:text-base">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Accordion Driver Signposts on Mobile (< 768px) */}
            <div className="border-y border-white/10 md:hidden">
              <button
                type="button"
                aria-expanded={showSignpostsMobile}
                onClick={() => setShowSignpostsMobile((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between py-3.5 text-left text-xs font-semibold text-white transition-colors active:opacity-80"
              >
                <span>What the AI Looks For</span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                    showSignpostsMobile ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                className="prism-accordion"
                data-open={showSignpostsMobile}
                aria-hidden={!showSignpostsMobile}
              >
                <div>
                  <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
                    {FLARE_SIGNPOSTS.map((drv) => (
                      <div key={drv.num} className="space-y-1 py-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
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

            {/* Visual Signposts List (Frozen on Desktop) */}
            <div className="hidden divide-y divide-white/10 border-b border-white/10 md:block">
              {FLARE_SIGNPOSTS.map((drv) => (
                <div
                  key={drv.num}
                  className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-5"
                >
                  <div className="flex w-48 shrink-0 items-baseline gap-2.5">
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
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

            {/* Sole Link to Open ScienceTechnicalDrawer on the Entire Page */}
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenDrawerExternal}
                className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs font-semibold text-sky-300 transition hover:text-white"
              >
                <span>Inspect Full Model Benchmarks</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
