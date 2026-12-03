"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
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
  tabLabel: string;
  chapterTag: string;
  headline: string;
  explanation: string;
  transit: string;
  engine: string;
  defaultSpeed: number;
  defaultBz: number;
  defaultFocus: ScienceCameraFocus;
  activeDockClass: string;
  dotColorClass: string;
}

export const STORY_MODES: StoryPreset[] = [
  {
    id: "quiet",
    tabLabel: "Quiet Sun",
    chapterTag: "01 / QUIET SUN",
    headline: "Calm Solar Wind & Relaxed Shield",
    explanation:
      "Ambient charged particles sweep steadily past L1 satellites while Earth's outer magnetic shield easily deflects the gentle solar wind flow.",
    transit: "~65 min L1 → Earth",
    engine: "All 4 Engines Nominal",
    defaultSpeed: 400,
    defaultBz: -2.0,
    defaultFocus: "corridor",
    activeDockClass: "border-emerald-400/50 bg-emerald-500/20 text-emerald-100",
    dotColorClass: "bg-emerald-400",
  },
  {
    id: "flare",
    tabLabel: "Solar Flare",
    chapterTag: "02 / SOLAR FLARE",
    headline: "Light-Speed X-Ray Flash & Ionospheric Absorption",
    explanation:
      "Sudden magnetic reconnection on active sunspots unleashes intense X-rays reaching Earth's sunlit hemisphere in eight minutes, blacking out daylight HF radio.",
    transit: "8 minutes (Light speed)",
    engine: "Flare v4.0.1",
    defaultSpeed: 460,
    defaultBz: -3.0,
    defaultFocus: "corridor",
    activeDockClass: "border-amber-400/55 bg-amber-500/20 text-amber-100",
    dotColorClass: "bg-amber-400",
  },
  {
    id: "sep",
    tabLabel: "Radiation Storm",
    chapterTag: "03 / RADIATION STORM",
    headline: "High-Energy Protons Along the Parker Spiral",
    explanation:
      "Relativistic protons spiral along curved western magnetic field lines directly into Earth's open polar caps, posing radiation hazards to satellites and polar flights.",
    transit: "15 min – hours",
    engine: "SEP v1.2",
    defaultSpeed: 580,
    defaultBz: -6.0,
    defaultFocus: "corridor",
    activeDockClass: "border-purple-400/55 bg-purple-500/20 text-purple-100",
    dotColorClass: "bg-purple-400",
  },
  {
    id: "cme",
    tabLabel: "CME Launch",
    chapterTag: "04 / CME LAUNCH",
    headline: "Billion-Ton Plasma Shock Passing the L1 Buoy",
    explanation:
      "An expanding magnetized plasma cloud sweeps outward across interplanetary space, crossing the L1 monitor to beam an early warning ahead of Earth arrival.",
    transit: "1 – 3 days",
    engine: "CME v1.2",
    defaultSpeed: 740,
    defaultBz: -10.0,
    defaultFocus: "corridor",
    activeDockClass: "border-orange-400/55 bg-orange-500/20 text-orange-100",
    dotColorClass: "bg-orange-400",
  },
  {
    id: "g5",
    tabLabel: "G5 Storm",
    chapterTag: "05 / G5 IMPACT",
    headline: "Extreme Magnetopause Compression & Mid-Latitude Auroras",
    explanation:
      "Fast storm plasma carrying deep southward IMF Bz (-18 nT) pushes Earth's dayside shield inside geostationary altitude and ignites intense auroras.",
    transit: "Immediate / +3h–+6h",
    engine: "Kp v2.1",
    defaultSpeed: 900,
    defaultBz: -18.0,
    defaultFocus: "earth",
    activeDockClass: "border-rose-400/60 bg-rose-500/22 text-rose-100",
    dotColorClass: "bg-rose-400",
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
      // Fullscreen unavailable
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
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05070B]/90 backdrop-blur-xl">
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
            className="hidden items-center gap-1 rounded-full border border-white/10 bg-slate-950/80 px-2 py-1 text-xs font-medium lg:flex"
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
                      ? "bg-white/10 text-amber-200"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_8px_24px_-8px_rgba(245,158,11,0.5)] transition hover:brightness-110"
          >
            <span>Launch Console</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <nav
          aria-label="Mobile section navigation"
          className="flex items-center gap-4 overflow-x-auto border-t border-white/10 px-5 py-2 text-[11px] font-medium lg:hidden"
        >
          {SUBPAGE_NAV_ITEMS.map((item) => {
            const active = item.href === "/science";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 border-b-2 py-1 transition-colors ${
                  active
                    ? "border-amber-400 text-white"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Edge-to-Edge Hero 3D Sun-to-Earth Stage */}
      <section
        id="cosmos-stage"
        ref={viewportRef}
        className="relative h-[calc(100dvh-68px)] min-h-[650px] w-full overflow-hidden border-b border-white/10 bg-[#05070B]"
      >
        {/* Subtle ambient radial observatory backlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_50%_45%,rgba(56,189,248,0.08),transparent_72%)]"
        />

        <div className="absolute inset-0">
          <SolarWindWarning3D
            windSpeed={windSpeed}
            bz={bz}
            focus={focus}
            storyMode={storyMode}
            onChangeFocus={setFocus}
          />
        </div>

        {/* Top Crisp Translucent Glass Dock */}
        <div className="pointer-events-none absolute inset-x-0 top-4 z-20 mx-auto flex max-w-[1360px] flex-col gap-2.5 px-4 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="3D Space Weather Story Modes"
            className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-slate-950/75 p-1.5 backdrop-blur-md shadow-xl"
          >
            {STORY_MODES.map((m) => {
              const active = m.id === storyMode;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => applyStoryMode(m.id)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition sm:px-3.5 sm:text-sm ${
                    active
                      ? m.activeDockClass
                      : "border-transparent text-slate-300 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? m.dotColorClass : "bg-slate-600"
                    }`}
                  />
                  <span>{m.tabLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="pointer-events-auto hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={() => {
                setDrawerTab("engines");
                onDrawerOpenChange(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-sky-400/50 hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
              <span>Technical Specs</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label="Toggle native browser fullscreen"
              className="inline-flex cursor-pointer items-center rounded-xl border border-white/10 bg-slate-950/75 p-2 text-slate-200 backdrop-blur-md transition hover:border-white/30 hover:text-white"
              title="Fullscreen 3D view"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-amber-300" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Bottom Restored Dark-Glass Caption Card + Right-Aligned Controls */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto max-w-[1360px] px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            {/* Readable Bottom-Left Dark-Glass Card */}
            <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-white/10 bg-slate-950/75 px-5 py-4 backdrop-blur-md shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.16em] text-amber-300 uppercase">
                  <span className={`h-1.5 w-1.5 rounded-full ${activePreset.dotColorClass}`} />
                  <span>{activePreset.chapterTag}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-400">
                  <span>{activePreset.transit}</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-sky-300">{activePreset.engine}</span>
                </div>
              </div>

              <h2 className="mt-1.5 text-sm font-semibold text-white sm:text-base">
                {activePreset.headline}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {activePreset.explanation}
              </p>

              {controlsExpanded && (
                <div className="mt-3.5 space-y-3 border-t border-white/10 pt-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono tracking-wider text-slate-500 uppercase">
                      Camera:
                    </span>
                    {CAMERA_TABS.map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => setFocus(cam.id)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 font-medium transition ${
                          focus === cam.id
                            ? "border-sky-400/50 bg-sky-500/15 text-sky-200"
                            : "border-white/10 bg-slate-900/70 text-slate-400 hover:text-white"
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
                        className="cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 font-medium text-emerald-200 transition hover:brightness-110"
                      >
                        Sync Live L1
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-5">
                    <label className="flex min-w-[155px] flex-1 flex-col gap-1 text-[11px]">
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

                    <label className="flex min-w-[155px] flex-1 flex-col gap-1 text-[11px]">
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

                    <div className="border-l border-white/10 pl-4 text-right">
                      <div className="font-mono text-sm font-semibold text-white tabular-nums">
                        ~{travelMinutes} min
                      </div>
                      <div className="text-[10px] text-slate-400">
                        L1 Lead Time
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Cleanly Aligned Right Buttons */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 lg:shrink-0">
              <button
                type="button"
                aria-expanded={controlsExpanded}
                onClick={() => setControlsExpanded((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/75 px-4 py-2.5 text-xs font-medium text-slate-100 backdrop-blur-md transition hover:border-sky-400/50 hover:text-white"
              >
                <span>Interactive Controls</span>
                {controlsExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>

              <a
                href="#phenomenon-lab"
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-200 backdrop-blur-md transition hover:bg-amber-500/25 hover:text-white"
              >
                <span>Explore Guide</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </a>
            </div>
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
