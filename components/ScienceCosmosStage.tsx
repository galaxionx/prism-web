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
  caption: string;
  transit: string;
  impact: string;
  engine: string;
  defaultSpeed: number;
  defaultBz: number;
  defaultFocus: ScienceCameraFocus;
  underlineClass: string;
}

export const STORY_MODES: StoryPreset[] = [
  {
    id: "quiet",
    tabLabel: "Quiet Sun",
    chapterTag: "01 / QUIET SUN",
    caption:
      "Ambient solar wind streams gently across the L1 monitor while Earth's outer magnetosphere easily deflects the flow.",
    transit: "~65 min L1 → Earth",
    impact: "Polar auroras only · Quiet grids",
    engine: "All 4 Engines Nominal",
    defaultSpeed: 400,
    defaultBz: -2.0,
    defaultFocus: "corridor",
    underlineClass: "border-emerald-400 text-white",
  },
  {
    id: "flare",
    tabLabel: "Solar Flare",
    chapterTag: "02 / SOLAR FLARE",
    caption:
      "An active sunspot magnetic reconnection releases an X-ray burst across Earth's sunlit hemisphere before any solar plasma leaves the corona.",
    transit: "8 min · Light speed",
    impact: "Sunlit HF aviation radio blackout",
    engine: "Flare v4.0.1",
    defaultSpeed: 460,
    defaultBz: -3.0,
    defaultFocus: "corridor",
    underlineClass: "border-amber-400 text-white",
  },
  {
    id: "sep",
    tabLabel: "Radiation Storm",
    chapterTag: "03 / RADIATION STORM",
    caption:
      "High-energy solar protons accelerate along the curved western Parker Spiral magnetic highway and funnel directly into Earth's polar caps.",
    transit: "15 min – hours",
    impact: "Spacecraft upsets · Polar flight routes",
    engine: "SEP v1.2",
    defaultSpeed: 580,
    defaultBz: -6.0,
    defaultFocus: "corridor",
    underlineClass: "border-purple-400 text-white",
  },
  {
    id: "cme",
    tabLabel: "CME Launch",
    chapterTag: "04 / CME LAUNCH",
    caption:
      "An expanding magnetized plasma cloud sweeps across interplanetary space, crossing the L1 upstream buoy to trigger an early radio warning.",
    transit: "1 – 3 days across space",
    impact: "30–60 min final shock notice at L1",
    engine: "CME v1.2",
    defaultSpeed: 740,
    defaultBz: -10.0,
    defaultFocus: "corridor",
    underlineClass: "border-orange-400 text-white",
  },
  {
    id: "g5",
    tabLabel: "G5 Storm",
    chapterTag: "05 / G5 IMPACT",
    caption:
      "Fast storm plasma carrying strong southward IMF Bz compresses the dayside bow shock inward and drives deep mid-latitude aurora ovals.",
    transit: "Immediate / +3h–+6h",
    impact: "Wide auroras · GPS & power grid stress",
    engine: "Kp v2.1",
    defaultSpeed: 900,
    defaultBz: -18.0,
    defaultFocus: "earth",
    underlineClass: "border-rose-400 text-white",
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
      {/* Dedicated Top Navigation Header */}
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
            className="hidden items-center gap-1 rounded-full border border-white/10 bg-[#07090F] px-2 py-1 text-xs font-medium lg:flex"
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
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-110"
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

      {/* Edge-to-Edge Interactive 3D Viewport */}
      <section
        id="cosmos-stage"
        ref={viewportRef}
        className="relative h-[calc(100dvh-68px)] min-h-[650px] w-full overflow-hidden border-b border-white/10 bg-[#05070B]"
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

        {/* Minimal Sleek Top HUD Bar */}
        <div className="absolute inset-x-0 top-0 z-20 border-b border-white/10 bg-black/45 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
            <div
              role="tablist"
              aria-label="3D Space Weather Story Modes"
              className="flex items-center gap-5 overflow-x-auto sm:gap-7"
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
                    className={`shrink-0 cursor-pointer border-b-2 py-3 text-xs font-medium tracking-wide transition ${
                      active
                        ? m.underlineClass
                        : "border-transparent text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    {m.tabLabel}
                  </button>
                );
              })}
            </div>

            <div className="hidden items-center gap-4 text-xs sm:flex">
              <button
                type="button"
                onClick={() => {
                  setDrawerTab("engines");
                  onDrawerOpenChange(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 text-slate-300 transition hover:text-white"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                <span>Model Specs</span>
              </button>
              <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label="Toggle native browser fullscreen"
                className="inline-flex cursor-pointer items-center gap-1 text-slate-300 transition hover:text-white"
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
        </div>

        {/* Open Editorial Bottom Caption Strip */}
        <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#05070B]/88 backdrop-blur-md">
          <div className="mx-auto max-w-[1360px] px-4 py-3.5 sm:px-8">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="max-w-3xl space-y-1">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-mono text-[11px] font-semibold tracking-[0.18em] text-amber-300">
                    {activePreset.chapterTag}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-200">{activePreset.caption}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-400">
                  <span>
                    Transit:{" "}
                    <strong className="font-medium text-slate-200">
                      {activePreset.transit}
                    </strong>
                  </span>
                  <span className="text-slate-600">|</span>
                  <span>
                    Impact:{" "}
                    <strong className="font-medium text-slate-200">
                      {activePreset.impact}
                    </strong>
                  </span>
                  <span className="text-slate-600">|</span>
                  <span>
                    Engine:{" "}
                    <strong className="font-medium text-sky-300">
                      {activePreset.engine}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 text-xs font-medium lg:shrink-0">
                <button
                  type="button"
                  aria-expanded={controlsExpanded}
                  onClick={() => setControlsExpanded((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-slate-200 transition hover:text-amber-300"
                >
                  <span>Controls</span>
                  {controlsExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  ) : (
                    <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>
                <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
                <a
                  href="#four-stages"
                  className="inline-flex items-center gap-1 text-slate-300 transition hover:text-white"
                >
                  <span>Scroll to Guide</span>
                  <ChevronDown className="h-3.5 w-3.5 text-amber-300" />
                </a>
              </div>
            </div>

            {controlsExpanded && (
              <div className="mt-3.5 flex flex-col gap-4 border-t border-white/10 pt-3.5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-4 text-[11px]">
                  <span className="font-mono tracking-wider text-slate-500 uppercase">
                    Camera
                  </span>
                  {CAMERA_TABS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => setFocus(cam.id)}
                      className={`cursor-pointer border-b pb-0.5 font-medium transition ${
                        focus === cam.id
                          ? "border-sky-400 text-sky-300"
                          : "border-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                  {liveOnline && (
                    <>
                      <span className="h-3 w-px bg-white/15" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => {
                          setWindSpeed(liveValues.speed);
                          setBz(liveValues.bz);
                          onSelectStoryMode("quiet");
                        }}
                        className="cursor-pointer font-mono text-[11px] text-emerald-300 transition hover:text-emerald-200"
                      >
                        Sync Live L1
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <label className="flex min-w-[155px] flex-col gap-1 text-[11px]">
                    <span className="flex justify-between text-slate-400">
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
                    <span className="flex justify-between text-slate-400">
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
                    <div className="text-[10px] text-slate-500">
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
