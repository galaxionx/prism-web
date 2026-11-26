"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Radio,
  Layers,
  Activity,
  Sun,
  Globe,
  Orbit,
  Eye,
  EyeOff,
} from "lucide-react";
import { API_BASE } from "@/hooks/useSpaceWeatherData";
import { ForecastData, FlareData, TelemetryData } from "@/types";
import SpaceCosmosWebGL, {
  CosmosCameraPreset,
} from "@/components/SpaceCosmosWebGL";
import {
  GeomagneticShieldIcon,
  SolarFlareIcon,
  SolarWindIcon,
  ImfCompassIcon,
  MagneticFieldIcon,
  PressurePulseIcon,
} from "@/components/SpaceIcons";

interface LiveSnapshot {
  online: boolean;
  kpPeak: number | null;
  flowSpeed: number | null;
  bzGse: number | null;
  pDyn: number | null;
  flareProb: number | null;
}

const NOAA_G_SCALES = [
  { code: "G0", label: "Quiet", kpRange: "Kp 0 to 3", tone: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300" },
  { code: "G1", label: "Minor", kpRange: "Kp 5", tone: "border-sky-500/35 bg-sky-500/10 text-sky-300" },
  { code: "G2", label: "Moderate", kpRange: "Kp 6", tone: "border-amber-500/35 bg-amber-500/10 text-amber-300" },
  { code: "G3", label: "Strong", kpRange: "Kp 7", tone: "border-orange-500/35 bg-orange-500/10 text-orange-300" },
  { code: "G4", label: "Severe", kpRange: "Kp 8", tone: "border-rose-500/35 bg-rose-500/10 text-rose-300" },
  { code: "G5", label: "Extreme", kpRange: "Kp 9", tone: "border-fuchsia-500/35 bg-fuchsia-500/10 text-fuchsia-300" },
];

function getActiveGCode(kp: number | null) {
  if (kp == null) return "G0";
  if (kp >= 9) return "G5";
  if (kp >= 8) return "G4";
  if (kp >= 7) return "G3";
  if (kp >= 6) return "G2";
  if (kp >= 5) return "G1";
  return "G0";
}

export default function LandingPage() {
  const [snapshot, setSnapshot] = useState<LiveSnapshot>({
    online: false,
    kpPeak: null,
    flowSpeed: null,
    bzGse: null,
    pDyn: null,
    flareProb: null,
  });

  const [cameraPreset, setCameraPreset] =
    useState<CosmosCameraPreset>("heliosphere");
  const [zenMode, setZenMode] = useState(false);

  useEffect(() => {
    let active = true;
    const loadSnapshot = async () => {
      try {
        const [telemRes, forecastRes, flareRes] = await Promise.all([
          fetch(`${API_BASE}/api/telemetry`, { cache: "no-store" }),
          fetch(`${API_BASE}/api/forecast`, { cache: "no-store" }),
          fetch(`${API_BASE}/api/flare`, { cache: "no-store" }),
        ]);
        const [telemJson, forecastJson, flareJson] = await Promise.all([
          telemRes.json(),
          forecastRes.json() as Promise<ForecastData>,
          flareRes.json() as Promise<FlareData>,
        ]);
        if (!active) return;

        const telem = telemJson?.telemetry as TelemetryData | null;
        const kpPeak = Math.max(
          forecastJson?.kp_3h ?? 0,
          forecastJson?.kp_6h ?? 0
        );
        setSnapshot({
          online: true,
          kpPeak,
          flowSpeed: telem?.flow_speed ?? null,
          bzGse: telem?.bz_gse ?? null,
          pDyn: telem?.p_dyn ?? null,
          flareProb: flareJson?.flare_probability ?? null,
        });
      } catch {
        if (!active) return;
        setSnapshot((prev) => ({ ...prev, online: false }));
      }
    };

    const timer = setTimeout(() => {
      void loadSnapshot();
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const activeGCode = getActiveGCode(snapshot.kpPeak);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#02050d]">
      {/* FULL-SCREEN 3D REALISTIC COSMOS HERO */}
      <section className="relative h-[100dvh] min-h-[700px] w-full overflow-hidden">
        {/* Interactive 3D WebGL Sun, L1 Sentinel & NASA Textured Earth */}
        <div className="absolute inset-0">
          <SpaceCosmosWebGL
            kp={snapshot.kpPeak ?? 1.8}
            flowSpeed={snapshot.flowSpeed ?? 390}
            bz={snapshot.bzGse ?? -1.2}
            pDyn={snapshot.pDyn ?? 0.9}
            flareProb={snapshot.flareProb ?? 0.14}
            preset={cameraPreset}
            zenMode={zenMode}
            onChangePreset={setCameraPreset}
          />
        </div>

        {/* Directional readability scrim behind left text */}
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-full max-w-3xl bg-gradient-to-r from-[#02050d]/92 via-[#02050d]/55 to-transparent transition-opacity duration-500 ${
            zenMode ? "opacity-0" : "opacity-100"
          }`}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-[#02050d] to-transparent" />

        {/* Floating Glass Top Navigation */}
        <header className="pointer-events-none relative z-20 mx-auto flex max-w-[1360px] items-center justify-between px-5 py-5 sm:px-8">
          <Link
            href="/"
            className="pointer-events-auto flex items-center gap-3 rounded-xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM Predictive Risk & Intelligence for Space Monitoring"
              className="h-12 w-auto object-contain drop-shadow-[0_6px_22px_rgba(245,158,11,0.3)] sm:h-14"
            />
          </Link>

          <nav className="ops-inset pointer-events-auto hidden items-center gap-6 rounded-full px-5 py-2 text-xs font-medium tracking-wide text-slate-300 backdrop-blur-md md:flex">
            <a href="#snapshot" className="transition hover:text-amber-300">
              Live Telemetry
            </a>
            <a href="#capabilities" className="transition hover:text-amber-300">
              Intelligence Engines
            </a>
            <a href="#architecture" className="transition hover:text-amber-300">
              Architecture
            </a>
          </nav>

          <Link
            href="/dashboard"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-amber-400/45 bg-slate-950/75 px-4 py-2.5 text-xs font-semibold tracking-wide text-white shadow-[0_10px_28px_-10px_rgba(245,158,11,0.45)] backdrop-blur-md transition hover:border-amber-300/80 hover:bg-amber-500/15"
          >
            <span>Launch Console</span>
            <ArrowRight className="h-3.5 w-3.5 text-amber-300" />
          </Link>
        </header>

        {/* Floating Left Hero Typography */}
        <div
          className={`pointer-events-none relative z-20 mx-auto flex h-[calc(100%-156px)] max-w-[1360px] items-center px-5 sm:px-8 transition-all duration-500 ${
            zenMode ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100"
          }`}
        >
          <div className="max-w-xl space-y-5">
            <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-slate-700/70 bg-slate-950/75 px-3.5 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-md">
              <span
                className={`h-2 w-2 rounded-full ${
                  snapshot.online
                    ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]"
                    : "bg-amber-400"
                }`}
              />
              <span>
                {snapshot.online
                  ? "Live Telemetry Stream Connected"
                  : "Interactive 3D Space Monitoring Platform"}
              </span>
            </div>

            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-6xl">
              Predictive Risk &amp; Intelligence for{" "}
              <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-sky-300 bg-clip-text text-transparent">
                Space Monitoring
              </span>
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-slate-200/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-base">
              Real-time geomagnetic storm forecasting via Temporal Convolutional
              Networks and multi-spectral SDO solar flare vision, fused across
              the Sun to L1 to Earth corridor.
            </p>

            <div className="pointer-events-auto flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_14px_34px_-10px_rgba(245,158,11,0.65)] transition hover:brightness-110"
              >
                <span>Open Live Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href="#architecture"
                className="ops-inset inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:border-slate-600 hover:text-white"
              >
                <span>Explore Architecture</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </a>
            </div>

            {/* Compact Above-the-Fold Live Telemetry Micro-Strip */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2 pt-2">
              <Link
                href="/dashboard"
                className="ops-inset inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] backdrop-blur-md transition hover:border-slate-600"
              >
                <span className="text-slate-400">Peak Kp</span>
                <strong className="text-emerald-300 tabular-nums">
                  {snapshot.kpPeak != null ? snapshot.kpPeak.toFixed(2) : "Standby"}
                </strong>
              </Link>

              <Link
                href="/dashboard"
                className="ops-inset inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] backdrop-blur-md transition hover:border-slate-600"
              >
                <span className="text-slate-400">Solar Wind</span>
                <strong className="text-sky-300 tabular-nums">
                  {snapshot.flowSpeed != null
                    ? `${Math.round(snapshot.flowSpeed)} km/s`
                    : "Standby"}
                </strong>
              </Link>

              <Link
                href="/dashboard"
                className="ops-inset inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] backdrop-blur-md transition hover:border-slate-600"
              >
                <span className="text-slate-400">Flare Risk</span>
                <strong className="text-amber-300 tabular-nums">
                  {snapshot.flareProb != null
                    ? `${(snapshot.flareProb * 100).toFixed(1)}%`
                    : "Standby"}
                </strong>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Interactive Camera Preset & Scroll Dock */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-5 sm:px-8">
          <div className="ops-inset pointer-events-auto flex flex-wrap items-center gap-1 rounded-xl p-1 backdrop-blur-md">
            {(
              [
                { id: "heliosphere", label: "Heliosphere", Icon: Orbit },
                { id: "sun", label: "Solar Disk", Icon: Sun },
                { id: "earth", label: "Earth & Aurora", Icon: Globe },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = cameraPreset === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCameraPreset(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium transition ${
                    active
                      ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50"
                      : "text-slate-300 hover:bg-slate-900/70 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}

            <div className="mx-1 h-4 w-px bg-slate-800" />

            <button
              type="button"
              onClick={() => setZenMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium transition ${
                zenMode
                  ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/45"
                  : "text-slate-300 hover:bg-slate-900/70 hover:text-white"
              }`}
              title="Toggle fullscreen unobstructed 3D cosmos view"
            >
              {zenMode ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show UI</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Zen View</span>
                </>
              )}
            </button>
          </div>

          <div className="pointer-events-auto hidden items-center gap-3 sm:flex">
            <span className="text-[11px] text-slate-400">
              Drag anywhere in space to orbit
            </span>
            <a
              href="#snapshot"
              className="ops-inset inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-md transition hover:border-slate-600 hover:text-white"
            >
              <span>Telemetry</span>
              <ChevronDown className="h-3.5 w-3.5 text-amber-300" />
            </a>
          </div>
        </div>
      </section>

      {/* BELOW THE FOLD: LIVE TELEMETRY, NOAA SCALE, DUAL ENGINES & PIPELINE */}
      <main className="mx-auto max-w-[1320px] px-5 pb-20 pt-12 sm:px-8">
        {/* Live Telemetry Snapshot Bar */}
        <section id="snapshot">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
              <Radio className="h-3.5 w-3.5 text-amber-400" />
              <span>Real Time Telemetry Snapshot</span>
            </div>
            <Link
              href="/dashboard"
              className="text-xs font-medium text-sky-300 transition hover:text-sky-200"
            >
              Inspect Full Telemetry
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Peak Kp Forecast",
                value:
                  snapshot.kpPeak != null
                    ? snapshot.kpPeak.toFixed(2)
                    : "Standby",
                sub: "3h and 6h Horizon",
                tone: "text-emerald-300",
                iconBg:
                  "bg-emerald-500/12 text-emerald-300 border-emerald-400/30",
                Icon: GeomagneticShieldIcon,
              },
              {
                label: "Solar Wind Speed",
                value:
                  snapshot.flowSpeed != null
                    ? `${snapshot.flowSpeed.toFixed(1)} km/s`
                    : "Standby",
                sub: "L1 RTSW Stream",
                tone: "text-sky-300",
                iconBg: "bg-sky-500/12 text-sky-300 border-sky-400/30",
                Icon: SolarWindIcon,
              },
              {
                label: "IMF Bz GSE",
                value:
                  snapshot.bzGse != null
                    ? `${snapshot.bzGse >= 0 ? "+" : ""}${snapshot.bzGse.toFixed(2)} nT`
                    : "Standby",
                sub: "Magnetosphere Gate",
                tone: "text-indigo-300",
                iconBg: "bg-indigo-500/12 text-indigo-300 border-indigo-400/30",
                Icon: ImfCompassIcon,
              },
              {
                label: "24h M/X Flare Risk",
                value:
                  snapshot.flareProb != null
                    ? `${(snapshot.flareProb * 100).toFixed(1)}%`
                    : "Standby",
                sub: "SDO GOES v2.5",
                tone: "text-amber-300",
                iconBg: "bg-amber-500/12 text-amber-300 border-amber-400/30",
                Icon: SolarFlareIcon,
              },
            ].map((item) => (
              <Link
                key={item.label}
                href="/dashboard"
                className="ops-panel ops-panel-3d ops-panel-interactive rounded-2xl p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">
                    {item.label}
                  </span>
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg border ${item.iconBg}`}
                  >
                    <item.Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className={`mt-2 text-xl font-bold tabular-nums ${item.tone}`}>
                  {item.value}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{item.sub}</p>
              </Link>
            ))}
          </div>

          {/* NOAA Geomagnetic Scale Live Posture Strip */}
          <div className="ops-panel mt-4 rounded-2xl p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                NOAA Geomagnetic Storm Scale Posture
              </span>
              <span className="text-[11px] text-slate-400">
                Active Level{" "}
                <strong className="ml-1 text-white">{activeGCode}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {NOAA_G_SCALES.map((scale) => {
                const isActive = scale.code === activeGCode;
                return (
                  <div
                    key={scale.code}
                    className={`rounded-xl border px-3 py-2 text-xs transition ${
                      isActive
                        ? scale.tone
                        : "border-slate-800/80 bg-slate-950/60 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{scale.code}</span>
                      <span className="text-[10px] font-medium opacity-80">
                        {scale.kpRange}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-90">
                      {scale.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Dual Intelligence Engines */}
        <section id="capabilities" className="mt-16">
          <div className="mb-6 max-w-2xl">
            <span className="text-[11px] font-semibold tracking-widest text-amber-400 uppercase">
              Dual Intelligence Core
            </span>
            <h2 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl">
              Two specialized forecasting engines in one command view
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="ops-panel ops-panel-3d rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/12 text-emerald-300">
                    <GeomagneticShieldIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Geomagnetic Storm Engine
                    </h3>
                    <p className="text-xs text-slate-400">
                      Temporal Convolutional Network
                    </p>
                  </div>
                </div>
                <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
                  NOAA G0 to G5
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Tracks solar wind speed, southward IMF Bz coupling, and dynamic
                pressure to predict Kp intensity across 3 hour and 6 hour
                operational horizons with live L1 transit lead timing.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="ops-inset rounded-xl py-2.5">
                  <div className="font-semibold text-white">3h &amp; 6h</div>
                  <div className="text-slate-500">Lead Windows</div>
                </div>
                <div className="ops-inset rounded-xl py-2.5">
                  <div className="font-semibold text-white">3D Shell</div>
                  <div className="text-slate-500">Bow Shock</div>
                </div>
                <div className="ops-inset rounded-xl py-2.5">
                  <div className="font-semibold text-white">Fused</div>
                  <div className="text-slate-500">Alert Gates</div>
                </div>
              </div>
            </div>

            <div className="ops-panel ops-panel-3d rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/12 text-amber-300">
                    <SolarFlareIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Solar Flare Vision Engine
                    </h3>
                    <p className="text-xs text-slate-400">
                      SDO Multi Spectral and GOES v2.5
                    </p>
                  </div>
                </div>
                <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300">
                  24h M/X Risk
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Processes live AIA 193Å EUV corona imagery, HMI line of sight
                magnetograms, and polarity inversion line shear calibrated
                against 24h and 72h GOES X-ray flare history.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="ops-inset rounded-xl py-2.5">
                  <div className="font-semibold text-white">AIA 193Å</div>
                  <div className="text-slate-500">Corona EUV</div>
                </div>
                <div className="ops-inset rounded-xl py-2.5">
                  <div className="font-semibold text-white">HMI Mag</div>
                  <div className="text-slate-500">Flux Polarity</div>
                </div>
                <div className="ops-inset rounded-xl py-2.5">
                  <div className="font-semibold text-white">PIL Shear</div>
                  <div className="text-slate-500">Physics Tensor</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Operational Architecture */}
        <section id="architecture" className="mt-16">
          <div className="mb-6 max-w-2xl">
            <span className="text-[11px] font-semibold tracking-widest text-sky-400 uppercase">
              Operational Pipeline
            </span>
            <h2 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl">
              From L1 satellite feeds to live mission awareness
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Ingest Live Feeds",
                desc: "Synchronizes 1 minute RTSW solar wind telemetry, GOES X-ray counts, and SDO solar disk layers.",
                Icon: Activity,
                accent: "text-sky-300 border-sky-400/30 bg-sky-500/12",
              },
              {
                step: "02",
                title: "Dual Model Inference",
                desc: "Evaluates geomagnetic storm progression via TCN and solar active region instability via SDO v2.5.",
                Icon: MagneticFieldIcon,
                accent: "text-amber-300 border-amber-400/30 bg-amber-500/12",
              },
              {
                step: "03",
                title: "Interactive Command",
                desc: "Renders interactive 3D magnetosphere physics, dual axis coupling charts, and multi layer SDO inspection.",
                Icon: Layers,
                accent: "text-emerald-300 border-emerald-400/30 bg-emerald-500/12",
              },
            ].map((stage) => (
              <div
                key={stage.step}
                className="ops-panel ops-panel-3d rounded-2xl p-6"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border ${stage.accent}`}
                  >
                    <stage.Icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-bold tracking-widest text-slate-600 tabular-nums">
                    {stage.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">
                  {stage.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {stage.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA Card */}
        <section className="mt-16">
          <div className="ops-panel ops-panel-3d flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl p-8 sm:flex-row sm:items-center">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-amber-500/10 via-transparent to-sky-500/10" />
            <div className="relative max-w-xl">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-amber-300 uppercase">
                <PressurePulseIcon className="h-4 w-4" />
                <span>Ready for Telemetry</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold text-white">
                Enter the PRISM Operations Console
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">
                Inspect live solar wind coupling, simulate G2 Watch and G4
                Severe scenarios, and monitor SDO multi-spectral layers.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="relative inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_14px_34px_-10px_rgba(245,158,11,0.55)] transition hover:brightness-110"
            >
              <span>Launch Console</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-8">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-4 px-5 sm:flex-row sm:px-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM Logo"
              className="h-9 w-auto object-contain opacity-90"
            />
          </div>
          <p className="text-xs text-slate-500">
            PRISM Predictive Risk &amp; Intelligence for Space Monitoring
          </p>
        </div>
      </footer>
    </div>
  );
}
