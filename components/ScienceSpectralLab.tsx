"use client";

import { useEffect, useState } from "react";
import { Radio, RefreshCw, Sun } from "lucide-react";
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
      "Extreme-ultraviolet imagery captures superheated plasma loops arched above active sunspot groups while revealing dark coronal holes that release high-speed solar wind.",
    signalNote:
      "Supplies coronal heating context alongside GOES soft X-ray flux dynamics.",
  },
  {
    id: "hmi_mag",
    tabLabel: "HMI Magnetogram",
    headline: "Photospheric Magnetic Field Polarity",
    commentary:
      "Maps positive and negative magnetic poles across the solar surface. Tightly packed opposite polarities store free magnetic energy released during eruptive flares.",
    signalNote:
      "Extracts peak surface magnetic flux and Mount Wilson active-region classifications.",
  },
  {
    id: "physics_rgb",
    tabLabel: "AI Physics Tensor",
    headline: "Unified 3-Channel Solar Disk Tensor",
    commentary:
      "Combines coronal brightness, unsigned magnetic strength, and flux-gated polarity inversion shear into a circularly masked 256×256 input aligned with GOES XRS history.",
    signalNote:
      "Isolates polarity inversion shear boundaries across active sunspot groups.",
  },
];

const FLARE_DRIVERS = [
  {
    num: "01",
    title: "Polarity Inversion Shear",
    detail:
      "Pressed opposite magnetic poles inside delta sunspots store magnetic tension ready for sudden reconnection.",
  },
  {
    num: "02",
    title: "GOES X-Ray Persistence",
    detail:
      "Sustained soft and hard X-ray elevation over 6–72 hours signals active regions likely to trigger additional flares.",
  },
  {
    num: "03",
    title: "Peak Magnetic Concentration",
    detail:
      "Strong localized surface flux separates quiet-Sun brightening from active regions capable of R2–R5 radio blackouts.",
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
    <section id="solar-vision" className="scroll-mt-24 py-14 lg:py-16">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/60 p-6 backdrop-blur-md sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_55%_at_18%_45%,rgba(245,158,11,0.08),transparent_70%)]"
        />

        <div className="relative">
          {/* Observatory Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] tracking-[0.18em] text-amber-300/90 uppercase">
                NASA SDO · Flare v4.0.1
              </p>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                Live Solar Observatory
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-mono ${
                  apiReachable ? "text-emerald-300" : "text-slate-400"
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
                <span>{apiReachable ? "Live SDO Feed" : "Offline Standby"}</span>
              </span>
              <span className="text-slate-600">·</span>
              <button
                type="button"
                onClick={onOpenDrawerExternal}
                className="cursor-pointer font-mono text-sky-300 transition hover:text-sky-200"
              >
                Inspect Technical Architecture →
              </button>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left 5 Cols: SDO Solar Disk with Vignette + Optical Reticle */}
            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <div
                  className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-slate-950/80 p-1"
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
                        className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                          active
                            ? "bg-white/12 text-white shadow-sm"
                            : "text-slate-400 hover:text-slate-200"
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
                  className="cursor-pointer rounded-lg border border-white/10 bg-slate-950/80 p-2 text-slate-400 transition hover:border-white/25 hover:text-white"
                  title="Refresh SDO frame"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#04060B]">
                {!hasError ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`NASA SDO ${current.tabLabel} full solar disk`}
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [current.id]: true }))
                      }
                      className="h-full w-full object-contain p-3"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_58%,#04060B_95%)]"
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
                      <line x1="100" y1="6" x2="100" y2="15" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                      <line x1="100" y1="185" x2="100" y2="194" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                      <line x1="6" y1="100" x2="15" y2="100" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
                      <line x1="185" y1="100" x2="194" y2="100" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" />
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

            {/* Right 7 Cols: Editorial Commentary + Telemetry Strip + Drivers */}
            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white">
                  {current.headline}
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  {current.commentary}
                </p>
                <p className="font-mono text-xs text-sky-300/90">
                  {current.signalNote}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {telemetryRows.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-3"
                  >
                    <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                      {item.label}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10">
                {FLARE_DRIVERS.map((drv) => (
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
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
