"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Maximize2,
  Minimize2,
  Radio,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { API_BASE } from "@/lib/siteConfig";
import { SUBPAGE_NAV_ITEMS } from "@/components/PageShell";
import SolarWindWarning3D, {
  type ScienceCameraFocus,
  type ScienceStoryMode,
} from "@/components/SolarWindWarning3D";
import ScienceTechnicalDrawer, {
  type DrawerTab,
  type LiveFlareDetails,
} from "@/components/ScienceTechnicalDrawer";
import type { TelemetryData } from "@/types";

interface StoryPreset {
  id: ScienceStoryMode;
  pillLabel: string;
  headline: string;
  explanation: string;
  travelTime: string;
  realWorldImpact: string;
  engine: string;
  defaultSpeed: number;
  defaultBz: number;
  defaultFocus: ScienceCameraFocus;
  accentClass: string;
}

export const STORY_MODES: StoryPreset[] = [
  {
    id: "quiet",
    pillLabel: "Quiet Sun (Live L1)",
    headline: "Calm Solar Wind & Relaxed Magnetic Shield",
    explanation:
      "The Sun continuously breathes out a gentle stream of charged plasma. Earth's bow-shock shield easily deflects it far out in space while our L1 spacecraft keeps continuous watch.",
    travelTime: "~65 min L1 → Earth",
    realWorldImpact: "Polar-only auroras · Quiet grids",
    engine: "All 4 Engines Nominal",
    defaultSpeed: 400,
    defaultBz: -2.0,
    defaultFocus: "corridor",
    accentClass: "border-emerald-400/50 bg-emerald-500/20 text-emerald-200",
  },
  {
    id: "flare",
    pillLabel: "Solar Flare (8 min · R-Scale)",
    headline: "Blinding X-Ray Flash Strikes the Sunlit Hemisphere",
    explanation:
      "A magnetic snap on the Sun releases an intense burst of X-ray and EUV light racing across space at light speed—reaching Earth's sunlit atmosphere in just 8 minutes before any plasma arrives.",
    travelTime: "8 minutes (Light Speed)",
    realWorldImpact: "Sunlit HF aviation radio blackouts",
    engine: "Flare v4.0.1",
    defaultSpeed: 460,
    defaultBz: -3.0,
    defaultFocus: "corridor",
    accentClass: "border-amber-400/55 bg-amber-500/20 text-amber-200",
  },
  {
    id: "sep",
    pillLabel: "Radiation Storm (30 min · S-Scale)",
    headline: "Protons Surf the Curved Parker Spiral Highway",
    explanation:
      "Super-fast subatomic protons spiral out along curved solar magnetic field lines from the Sun's western edge and funnel directly into Earth's open north and south polar caps.",
    travelTime: "15 min – few hours",
    realWorldImpact: "Satellites & polar flight routes",
    engine: "SEP v1.2",
    defaultSpeed: 580,
    defaultBz: -6.0,
    defaultFocus: "corridor",
    accentClass: "border-purple-400/55 bg-purple-500/20 text-purple-200",
  },
  {
    id: "cme",
    pillLabel: "CME Launch (1–3 Days · Transit)",
    headline: "Billion-Ton Plasma Cloud Sweeps Past the L1 Warning Buoy",
    explanation:
      "A huge magnetized coronal mass ejection erupts into space. As it passes the L1 spacecraft 1.5 million km ahead of Earth, L1 radios a light-speed warning ahead of the shock front.",
    travelTime: "1–3 days across space",
    realWorldImpact: "30–60 min final warning before impact",
    engine: "CME v1.2 (ElEvo-DBM)",
    defaultSpeed: 740,
    defaultBz: -10.0,
    defaultFocus: "corridor",
    accentClass: "border-orange-400/55 bg-orange-500/20 text-orange-200",
  },
  {
    id: "g5",
    pillLabel: "G5 Storm Impact (G-Scale)",
    headline: "Southward Bz Unlocks Earth's Shield & Ignites Mid-Latitude Auroras",
    explanation:
      "Extreme fast wind combined with deep southward IMF Bz (-18 nT) squeezes Earth's dayside magnetopause sharply inward and pours energy into vivid crimson-and-green aurora ovals.",
    travelTime: "Immediate / +3h–+6h",
    realWorldImpact: "Wide auroras · GPS & power-grid stress",
    engine: "Kp v2.1 Ensemble",
    defaultSpeed: 900,
    defaultBz: -18.0,
    defaultFocus: "earth",
    accentClass: "border-rose-400/60 bg-rose-500/20 text-rose-200",
  },
];

const CAMERA_TABS: { id: ScienceCameraFocus; label: string }[] = [
  { id: "corridor", label: "Full Chain" },
  { id: "sun", label: "01 · Sun" },
  { id: "l1", label: "02 · L1 Buoy" },
  { id: "earth", label: "03 · Earth" },
];

interface ScienceCosmosStageProps {
  storyMode: ScienceStoryMode;
  onSelectStoryMode: (mode: ScienceStoryMode) => void;
  drawerOpenExternal: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

export default function ScienceCosmosStage({
  storyMode,
  onSelectStoryMode,
  drawerOpenExternal,
  onDrawerOpenChange,
}: ScienceCosmosStageProps) {
  const viewportRef = useRef<HTMLElement | null>(null);
  const [focus, setFocus] = useState<ScienceCameraFocus>("corridor");
  const [windSpeed, setWindSpeed] = useState<number>(400);
  const [bz, setBz] = useState<number>(-2.0);
  const [liveOnline, setLiveOnline] = useState(false);
  const [liveValues, setLiveValues] = useState<{ speed: number; bz: number }>({
    speed: 400,
    bz: -2.0,
  });
  const [liveDetails, setLiveDetails] = useState<LiveFlareDetails | null>(null);
  const [controlsExpanded, setControlsExpanded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("engines");

  // Track external story mode changes (e.g. "See this in 3D ↑" button in Section B)
  const prevStoryRef = useRef<ScienceStoryMode>(storyMode);
  useEffect(() => {
    if (prevStoryRef.current !== storyMode) {
      prevStoryRef.current = storyMode;
      const preset = STORY_MODES.find((m) => m.id === storyMode) ?? STORY_MODES[0];
      const t = setTimeout(() => {
        if (storyMode === "quiet" && liveOnline) {
          setWindSpeed(liveValues.speed);
          setBz(liveValues.bz);
        } else {
          setWindSpeed(preset.defaultSpeed);
          setBz(preset.defaultBz);
        }
        setFocus(preset.defaultFocus);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [storyMode, liveOnline, liveValues]);

  useEffect(() => {
    let active = true;
    async function loadTelemetry() {
      try {
        const [tRes, fRes] = await Promise.all([
          fetch(`${API_BASE}/api/telemetry`, { cache: "no-store" }),
          fetch(`${API_BASE}/api/flare/details`, { cache: "no-store" }),
        ]);
        if (tRes.ok) {
          const json = await tRes.json();
          const telem = json?.telemetry as TelemetryData | null;
          if (active && telem) {
            const v = Math.round(
              Math.max(350, Math.min(950, telem.flow_speed ?? 400))
            );
            const b = Number(
              Math.max(-18, Math.min(10, telem.bz_gse ?? -2.0)).toFixed(1)
            );
            setLiveOnline(true);
            setLiveValues({ speed: v, bz: b });
            setWindSpeed(v);
            setBz(b);
          }
        }
        if (fRes.ok && active) {
          const fJson = (await fRes.json()) as LiveFlareDetails;
          setLiveDetails(fJson);
        }
      } catch {
        // Keep interactive defaults cleanly when offline
      }
    }
    const t = setTimeout(() => {
      void loadTelemetry();
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await viewportRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable in environment
    }
  };

  const applyStoryMode = (id: ScienceStoryMode) => {
    prevStoryRef.current = id;
    onSelectStoryMode(id);
    const preset = STORY_MODES.find((m) => m.id === id) ?? STORY_MODES[0];
    if (id === "quiet" && liveOnline) {
      setWindSpeed(liveValues.speed);
      setBz(liveValues.bz);
    } else {
      setWindSpeed(preset.defaultSpeed);
      setBz(preset.defaultBz);
    }
    setFocus(preset.defaultFocus);
  };

  const activePreset =
    STORY_MODES.find((m) => m.id === storyMode) ?? STORY_MODES[0];
  const travelMinutes = Math.round(1_500_000 / Math.max(300, windSpeed) / 60);

  return (
    <>
      {/* Dedicated Top Navigation Header Matching PRISM Subpages */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#02050d]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3 rounded-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM Space Weather Monitoring"
              className="h-10 w-auto object-contain drop-shadow-[0_4px_14px_rgba(245,158,11,0.22)] sm:h-11"
            />
          </Link>

          <nav
            aria-label="Primary site navigation"
            className="ops-inset hidden items-center gap-1 rounded-full px-2 py-1 text-xs font-medium lg:flex"
          >
            {SUBPAGE_NAV_ITEMS.map((item) => {
              const active = item.href === "/science";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 transition-colors ${
                    active
                      ? "bg-gradient-to-r from-amber-500/20 to-sky-500/15 text-amber-200 ring-1 ring-amber-400/45 shadow-[0_0_16px_-4px_rgba(245,158,11,0.4)]"
                      : "text-slate-300 hover:bg-slate-900/70 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_8px_24px_-8px_rgba(245,158,11,0.55)] transition hover:brightness-110"
          >
            <span>Launch Console</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <nav
          aria-label="Mobile section navigation"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-800/60 px-5 py-2 text-[11px] font-medium lg:hidden"
        >
          {SUBPAGE_NAV_ITEMS.map((item) => {
            const active = item.href === "/science";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-full px-3 py-1 transition-colors ${
                  active
                    ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                    : "border border-slate-800/80 bg-slate-950/70 text-slate-300 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Edge-to-Edge Interactive 3D Space Weather Story Viewport */}
      <section
        id="cosmos-stage"
        ref={viewportRef}
        className="relative h-[calc(100dvh-68px)] min-h-[650px] w-full overflow-hidden border-b border-slate-800/80 bg-[#02050d]"
      >
        <div className="absolute inset-0">
          <SolarWindWarning3D
            windSpeed={windSpeed}
            bz={bz}
            focus={focus}
            storyMode={storyMode}
            onChangeFocus={setFocus}
          />
        </div>

        {/* Top Floating Bar: 5 Interactive Story Mode Pills + Architecture & Fullscreen */}
        <div className="pointer-events-none absolute inset-x-0 top-4 z-20 mx-auto flex max-w-[1360px] flex-col gap-2.5 px-4 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Interactive 3D Space Weather Story Modes"
            className="ops-inset pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl p-1.5 backdrop-blur-md"
          >
            {STORY_MODES.map((m) => {
              const active = m.id === storyMode;
              const Icon =
                m.id === "quiet"
                  ? Radio
                  : m.id === "flare"
                    ? Sun
                    : m.id === "sep"
                      ? Zap
                      : m.id === "cme"
                        ? Flame
                        : ShieldAlert;

              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => applyStoryMode(m.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? m.accentClass
                      : "border-transparent text-slate-300 hover:bg-slate-900/75 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{m.pillLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDrawerTab("engines");
                onDrawerOpenChange(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/85 px-3 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-md transition hover:border-sky-400/50 hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
              <span>AI Architecture</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label="Toggle native browser fullscreen"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/85 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur-md transition hover:border-slate-500 hover:text-white"
              title="Fullscreen 3D view"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Bottom Dock: Plain-English "What You're Seeing" Narrator + Collapsible Interactive Controls */}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 mx-auto max-w-[1360px] space-y-2 px-4 sm:px-8">
          <div className="ops-inset pointer-events-auto rounded-2xl p-4 backdrop-blur-md">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="max-w-3xl space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/12 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-sky-300 uppercase">
                    <Sparkles className="h-3 w-3" />
                    <span>What You&apos;re Seeing</span>
                  </span>
                  <span className="text-xs font-bold text-white sm:text-sm">
                    {activePreset.headline}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {activePreset.explanation}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                  <span className="rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-0.5 text-slate-200">
                    <strong className="text-slate-400">Travel Time:</strong>{" "}
                    {activePreset.travelTime}
                  </span>
                  <span className="rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-0.5 text-slate-200">
                    <strong className="text-slate-400">Impact:</strong>{" "}
                    {activePreset.realWorldImpact}
                  </span>
                  <span className="rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-medium text-amber-200">
                    Forecast by {activePreset.engine}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                <button
                  type="button"
                  aria-expanded={controlsExpanded}
                  onClick={() => setControlsExpanded((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-[11px] font-semibold text-slate-100 transition hover:border-sky-400/50 hover:text-white"
                >
                  <Compass className="h-3.5 w-3.5 text-sky-400" />
                  <span>Interactive Controls</span>
                  {controlsExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>

                <a
                  href="#explained-simply"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-[11px] font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white"
                >
                  <span>Explained Simply</span>
                  <ChevronDown className="h-3.5 w-3.5 text-amber-300" />
                </a>
              </div>
            </div>

            {controlsExpanded && (
              <div className="mt-4 flex flex-col gap-4 border-t border-slate-800/80 pt-3.5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    Camera:
                  </span>
                  {CAMERA_TABS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => setFocus(cam.id)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                        focus === cam.id
                          ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/45"
                          : "border border-slate-800 bg-slate-950/70 text-slate-400 hover:text-white"
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                  {liveOnline && (
                    <button
                      type="button"
                      onClick={() => {
                        setWindSpeed(liveValues.speed);
                        setBz(liveValues.bz);
                        onSelectStoryMode("quiet");
                      }}
                      className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 transition hover:brightness-110"
                    >
                      <Radio className="h-3 w-3" />
                      <span>Sync Live L1</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  <label className="flex min-w-[155px] flex-col gap-1 text-[11px]">
                    <span className="flex justify-between text-slate-300">
                      <span>Solar Wind Speed</span>
                      <strong className="font-mono text-white tabular-nums">
                        {windSpeed} km/s
                      </strong>
                    </span>
                    <input
                      type="range"
                      min={350}
                      max={950}
                      step={10}
                      value={windSpeed}
                      onChange={(e) => setWindSpeed(Number(e.target.value))}
                      className="accent-amber-400"
                    />
                  </label>

                  <label className="flex min-w-[155px] flex-col gap-1 text-[11px]">
                    <span className="flex justify-between text-slate-300">
                      <span>IMF Alignment (Bz)</span>
                      <strong
                        className={`font-mono tabular-nums ${
                          bz <= -6
                            ? "text-rose-300"
                            : bz < 0
                              ? "text-amber-300"
                              : "text-emerald-300"
                        }`}
                      >
                        {bz > 0 ? `+${bz.toFixed(1)}` : bz.toFixed(1)} nT
                      </strong>
                    </span>
                    <input
                      type="range"
                      min={-18}
                      max={10}
                      step={0.5}
                      value={bz}
                      onChange={(e) => setBz(Number(e.target.value))}
                      className="accent-sky-400"
                    />
                  </label>

                  <div className="border-l border-slate-800 pl-4 text-right">
                    <div className="font-mono text-sm font-bold text-white tabular-nums">
                      ~{travelMinutes} min
                    </div>
                    <div className="text-[10px] text-slate-400">
                      L1 → Earth Lead Time
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <ScienceTechnicalDrawer
        open={drawerOpenExternal}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => onDrawerOpenChange(false)}
        liveDetails={liveDetails}
      />
    </>
  );
}
