"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, Play, RotateCcw } from "lucide-react";
import type { ScienceStoryMode } from "@/components/SolarWindWarning3D";

export type StormLaneId = "flare" | "sep" | "cme" | "g5";

interface StormLaneSpec {
  id: StormLaneId;
  num: string;
  title: string;
  timingBadge: string;
  speedSummary: string;
  carrier: string;
  engine: string;
  plainSummary: string;
  everydayEffect: string;
  accentText: string;
  accentBorder: string;
  activeTrackBg: string;
  waveColor: string;
  glowShadow: string;
  tStart: number;
  tEnd: number;
}

const TOTAL_RACE_SEC = 6.4;
const L1_PCT = 78;

const STORM_LANES: StormLaneSpec[] = [
  {
    id: "flare",
    num: "01",
    title: "Solar Flare",
    timingBadge: "8 minutes · Speed of light",
    speedSummary: "300,000 km per second",
    carrier: "X-ray and extreme ultraviolet photons",
    engine: "Flare v4.0.1",
    plainSummary:
      "When twisted magnetic loops above an active sunspot snap and reconnect, they unleash an electromagnetic flash of X-rays that crosses space at the speed of light.",
    everydayEffect:
      "Arrives with zero transit warning after eruption, energizing Earth's upper atmosphere on the sunlit hemisphere and disrupting daylight HF aviation and maritime radio.",
    accentText: "text-amber-300",
    accentBorder: "border-amber-400/50",
    activeTrackBg: "bg-amber-500/[0.06]",
    waveColor: "#fbbf24",
    glowShadow: "0 0 18px rgba(251, 191, 36, 0.75)",
    tStart: 0.0,
    tEnd: 0.65,
  },
  {
    id: "sep",
    num: "02",
    title: "Radiation Storm",
    timingBadge: "15 minutes to hours · Near light speed",
    speedSummary: "10% to 80% of light speed",
    carrier: "High-energy hydrogen protons on Parker Spiral",
    engine: "SEP v1.2",
    plainSummary:
      "Shock waves from major solar eruptions accelerate lightweight protons to relativistic speeds along the curved spiral magnetic field lines connecting the Sun's western face to Earth.",
    everydayEffect:
      "Charged particles funnel down into Earth's open polar magnetic regions, increasing radiation exposure risks for satellites, astronauts, and high-latitude airline routes.",
    accentText: "text-purple-300",
    accentBorder: "border-purple-400/50",
    activeTrackBg: "bg-purple-500/[0.06]",
    waveColor: "#c084fc",
    glowShadow: "0 0 18px rgba(192, 132, 252, 0.75)",
    tStart: 0.35,
    tEnd: 2.05,
  },
  {
    id: "cme",
    num: "03",
    title: "Coronal Mass Ejection",
    timingBadge: "1 to 3 days · 400 to 2,000 km per second",
    speedSummary: "400 to 2,000 km per second",
    carrier: "Magnetized billion-ton solar plasma cloud",
    engine: "CME v1.2",
    plainSummary:
      "An immense bubble of superheated gas and tangled magnetic field breaks away from the solar corona and plows steadily across 150 million km of interplanetary space.",
    everydayEffect:
      "Crosses the DSCOVR and ACE spacecraft parked at L1 roughly 30 to 60 minutes before impact, giving operators crucial lead time before the shock reaches Earth.",
    accentText: "text-orange-300",
    accentBorder: "border-orange-400/55",
    activeTrackBg: "bg-orange-500/[0.06]",
    waveColor: "#fb923c",
    glowShadow: "0 0 20px rgba(251, 146, 60, 0.8)",
    tStart: 0.75,
    tEnd: 5.05,
  },
  {
    id: "g5",
    num: "04",
    title: "Geomagnetic Storm",
    timingBadge: "30 to 60 minutes after L1 · Shield coupling",
    speedSummary: "Southward magnetic field transfer",
    carrier: "Solar wind coupling after L1 warning",
    engine: "Kp v2.1",
    plainSummary:
      "Once a CME shock washes past L1, any strong southward magnetic field inside the cloud locks onto Earth's protective shield and pours electrical energy into our upper atmosphere.",
    everydayEffect:
      "Compresses Earth's dayside magnetic field inward while pushing green and crimson auroras toward mid-latitudes, straining power transformers, GPS timing, and low-Earth orbit drag.",
    accentText: "text-rose-300",
    accentBorder: "border-rose-400/55",
    activeTrackBg: "bg-rose-500/[0.06]",
    waveColor: "#fb7185",
    glowShadow: "0 0 20px rgba(251, 113, 133, 0.8)",
    tStart: 4.15,
    tEnd: 6.2,
  },
];

interface StormArrivalRaceProps {
  onWatchIn3D: (mode: ScienceStoryMode) => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export default function StormArrivalRace({
  onWatchIn3D,
}: StormArrivalRaceProps) {
  const [selectedId, setSelectedId] = useState<StormLaneId>("flare");
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasReplayed, setHasReplayed] = useState(false);
  // Start resting at completion so all four lanes display clear visual state immediately
  const [raceTime, setRaceTime] = useState<number>(TOTAL_RACE_SEC);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!isPlaying) return;
    const startTs = performance.now();

    const step = (now: number) => {
      const elapsed = (now - startTs) / 1000;
      if (elapsed >= TOTAL_RACE_SEC) {
        setRaceTime(TOTAL_RACE_SEC);
        setIsPlaying(false);
        return;
      }
      setRaceTime(elapsed);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const handlePlayReplay = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setHasReplayed(true);
    setRaceTime(0);
    setIsPlaying(true);
  };

  const cmeProgress = clamp01((raceTime - 0.75) / (5.05 - 0.75));
  const l1Triggered = cmeProgress * 100 >= L1_PCT;
  const activeLane =
    STORM_LANES.find((l) => l.id === selectedId) ?? STORM_LANES[0];

  return (
    <section
      id="storm-race"
      className="relative scroll-mt-24 border-t border-white/10 bg-[#05070B]"
    >
      {/* Subtle wide horizon glow across the top architectural edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_65%_100%_at_50%_0%,rgba(245,158,11,0.06),transparent_75%)]"
      />

      <div className="relative mx-auto max-w-[1320px] px-4 py-14 md:px-8 md:py-20 lg:py-24">
        {/* Open Asymmetric Editorial Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:gap-6 md:pb-8 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] tracking-[0.2em] text-amber-300/90 uppercase">
              How a Solar Storm Reaches Earth
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Anatomy of a Solar Storm
            </h1>
          </div>

          <div className="flex w-full max-w-xl flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center lg:w-auto lg:gap-8">
            <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
              One solar eruption dispatches four distinct waves across 150 million km—arriving anywhere from eight minutes to three days later.
            </p>

            <button
              type="button"
              onClick={handlePlayReplay}
              className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/25 hover:text-white md:w-auto"
            >
              {hasReplayed ? (
                <RotateCcw className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
              )}
              <span>
                {isPlaying
                  ? "Playing Eruption..."
                  : hasReplayed
                    ? "Replay"
                    : "Play Eruption Timeline"}
              </span>
            </button>
          </div>
        </div>

        {/* MOBILE VERTICAL INLINE ARRIVAL TIMELINE (< 768px) */}
        <div className="relative mt-6 space-y-3 pl-7 md:hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 bottom-4 left-2.5 w-px bg-gradient-to-b from-amber-400/55 via-orange-400/45 to-rose-400/55"
          />

          {STORM_LANES.map((lane) => {
            const expanded = lane.id === selectedId;
            const rawP = clamp01(
              (raceTime - lane.tStart) / (lane.tEnd - lane.tStart)
            );
            const isLit = rawP > 0.04;

            return (
              <div
                key={lane.id}
                className={`ops-panel relative rounded-2xl border transition ${
                  expanded ? lane.accentBorder : "border-white/10"
                }`}
              >
                {/* Glowing Timeline Node Dot */}
                <span
                  aria-hidden="true"
                  style={{
                    backgroundColor: isLit || expanded ? lane.waveColor : "#334155",
                    boxShadow: isLit ? lane.glowShadow : "none",
                  }}
                  className="absolute top-5 -left-[22px] h-3 w-3 rounded-full border-2 border-[#05070B] transition-all duration-300"
                />

                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setSelectedId(lane.id)}
                  className="w-full cursor-pointer p-3.5 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          expanded ? lane.accentText : "text-slate-500"
                        }`}
                      >
                        {lane.num}
                      </span>
                      <span className="truncate text-sm font-semibold text-white">
                        {lane.title}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-[10px] text-slate-400">
                        {lane.engine}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                          expanded ? "rotate-180 text-white" : ""
                        }`}
                      />
                    </div>
                  </div>

                  <div className="mt-1 font-mono text-[11px] text-slate-400">
                    {lane.timingBadge}
                  </div>

                  {/* Sequential Wave Progress Bar */}
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      style={{
                        width: `${Math.round(rawP * 100)}%`,
                        backgroundColor: lane.waveColor,
                        boxShadow: isLit ? lane.glowShadow : "none",
                      }}
                      className="h-full rounded-full transition-[width] duration-150"
                    />
                  </div>
                </button>

                {expanded && (
                  <div className="space-y-3 border-t border-white/10 px-3.5 pt-3 pb-3.5">
                    <p className="text-xs leading-relaxed text-slate-200">
                      {lane.plainSummary}
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-400">
                      {lane.everydayEffect}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="font-mono text-[10px] text-slate-400">
                        {lane.speedSummary}
                      </span>
                      <button
                        type="button"
                        onClick={() => onWatchIn3D(lane.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/12 px-3 py-1.5 font-mono text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/20"
                      >
                        <span>Watch in 3D</span>
                        <ArrowUp className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* DESKTOP HORIZONTAL RACE (Strictly Frozen on >= 768px) */}
        <div className="hidden md:block">
        {/* Spatial Distance Landmarks Axis (Aligned Pixel-for-Pixel with Track & Engine Column) */}
        <div className="mt-8 grid grid-cols-12 items-end gap-4 px-3 pb-3 font-mono text-[10px] tracking-wider text-slate-400 uppercase sm:px-4">
          <div className="col-span-12 md:col-span-4">
            Phenomenon &amp; Arrival Window
          </div>
          <div className="col-span-12 flex items-end md:col-span-8">
            <div className="relative h-5 flex-1">
              <span className="absolute left-0 text-amber-300/90">
                Sun<span className="hidden sm:inline"> Surface · 0 km</span>
              </span>
              <span
                style={{ left: `${L1_PCT}%` }}
                className={`absolute -translate-x-full pr-2 whitespace-nowrap transition-colors ${
                  l1Triggered ? "font-semibold text-sky-300" : "text-slate-400"
                }`}
              >
                L1 Buoy<span className="hidden sm:inline"> · 1.5M km</span>
              </span>
              <span className="absolute right-0 text-emerald-300/90">
                Earth<span className="hidden sm:inline"> · 150M km</span>
              </span>
            </div>
            <span className="ml-3 hidden w-[88px] shrink-0 text-right md:inline-block">
              Engine
            </span>
          </div>
        </div>

        {/* 4 Interactive Transit Tracks (Open Hairline List, Zero Giant Outer Card) */}
        <div className="divide-y divide-white/10 border-y border-white/10">
          {STORM_LANES.map((lane) => {
            const selected = lane.id === selectedId;
            const rawP = clamp01(
              (raceTime - lane.tStart) / (lane.tEnd - lane.tStart)
            );
            // Geomagnetic storm originates right at the L1 boundary (80% -> 100%)
            const dotLeftPct =
              lane.id === "g5" ? L1_PCT + rawP * (100 - L1_PCT) : rawP * 100;
            const fillStartPct = lane.id === "g5" ? L1_PCT : 0;
            const fillWidthPct = Math.max(0, dotLeftPct - fillStartPct);

            return (
              <button
                key={lane.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedId(lane.id)}
                className={`group grid w-full cursor-pointer grid-cols-12 items-center gap-4 px-3 py-5 text-left transition-colors sm:px-4 ${
                  selected
                    ? `${lane.activeTrackBg} border-l-2 ${lane.accentBorder}`
                    : "border-l-2 border-l-transparent hover:bg-white/[0.02]"
                }`}
              >
                {/* Left 4 cols: Name + Timing */}
                <div className="col-span-12 md:col-span-4">
                  <div className="flex items-baseline justify-between gap-2 md:justify-start">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        selected ? lane.accentText : "text-slate-500"
                      }`}
                    >
                      {lane.num}
                    </span>
                    <span className="text-sm font-semibold text-white sm:text-base">
                      {lane.title}
                    </span>
                    <span className="ml-auto font-mono text-[11px] text-slate-400 md:hidden">
                      {lane.engine}
                    </span>
                  </div>
                  <div className="mt-1 pl-0 font-mono text-[11px] text-slate-400 md:pl-6">
                    {lane.timingBadge}
                  </div>
                </div>

                {/* Right 8 cols: Animated Transit Track */}
                <div className="col-span-12 md:col-span-8">
                  <div className="flex h-12 w-full items-center">
                    <div className="relative flex h-12 flex-1 items-center">
                      {/* L1 Buoy Vertical Marker */}
                      <div
                        aria-hidden="true"
                        style={{ left: `${L1_PCT}%` }}
                        className={`absolute inset-y-1 w-px transition-colors ${
                          l1Triggered && (lane.id === "cme" || lane.id === "g5")
                            ? "bg-sky-400/75 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
                            : "bg-white/15"
                        }`}
                      />

                      {/* Custom Curved Parker Spiral Track for SEP Radiation Storm */}
                      {lane.id === "sep" ? (
                        <svg
                          viewBox="0 0 600 48"
                          preserveAspectRatio="none"
                          className="h-12 w-full overflow-visible"
                          aria-hidden="true"
                        >
                          <path
                            d="M 0 28 Q 270 4, 600 24"
                            fill="none"
                            stroke="rgba(255,255,255,0.1)"
                            strokeWidth="1.5"
                            strokeDasharray="4 4"
                          />
                          <path
                            d="M 0 28 Q 270 4, 600 24"
                            fill="none"
                            stroke="#c084fc"
                            strokeWidth="2.5"
                            strokeDasharray="640"
                            strokeDashoffset={640 * (1 - rawP)}
                            opacity={rawP > 0 ? 0.9 : 0}
                          />
                          {rawP > 0 && rawP < 1 && (
                            <circle
                              cx={
                                (1 - rawP) * (1 - rawP) * 0 +
                                2 * (1 - rawP) * rawP * 270 +
                                rawP * rawP * 600
                              }
                              cy={
                                (1 - rawP) * (1 - rawP) * 28 +
                                2 * (1 - rawP) * rawP * 4 +
                                rawP * rawP * 24
                              }
                              r="5"
                              fill="#e9d5ff"
                            />
                          )}
                          {rawP >= 1 && (
                            <circle
                              cx="600"
                              cy="24"
                              r="5.5"
                              fill="#c084fc"
                            />
                          )}
                        </svg>
                      ) : (
                        <div className="relative h-1.5 w-full rounded-full bg-white/[0.08]">
                          {/* Active swept segment */}
                          <div
                            style={{
                              left: `${fillStartPct}%`,
                              width: `${fillWidthPct}%`,
                              backgroundColor: lane.waveColor,
                              opacity: rawP > 0 ? 0.65 : 0,
                            }}
                            className="absolute inset-y-0 rounded-full transition-[opacity] duration-200"
                          />

                          {/* Origin / Active Wavehead */}
                          {rawP > 0 && (
                            <div
                              style={{
                                left: `${dotLeftPct}%`,
                                backgroundColor: lane.waveColor,
                                boxShadow: lane.glowShadow,
                              }}
                              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                                lane.id === "cme"
                                  ? "h-4 w-4 border border-amber-100/70"
                                  : "h-3 w-3"
                              }`}
                            />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Earth Arrival Indicator Ring on Track Completion */}
                    <span
                      style={{
                        borderColor: lane.waveColor,
                        opacity: rawP >= 0.98 ? 1 : 0.25,
                      }}
                      className="ml-3 hidden w-[88px] shrink-0 rounded-full border py-0.5 text-center font-mono text-[10px] text-slate-200 transition-opacity md:inline-block"
                    >
                      {lane.engine}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Crisp Expanded Plain-English Breakdown Below Selected Lane */}
        <div className="mt-8 grid grid-cols-1 gap-8 border-b border-white/10 pb-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center gap-3 font-mono text-xs">
              <span className={`font-semibold ${activeLane.accentText}`}>
                STAGE {activeLane.num} · {activeLane.title.toUpperCase()}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">{activeLane.timingBadge}</span>
            </div>

            <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
              {activeLane.plainSummary}
            </p>
            <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
              {activeLane.everydayEffect}
            </p>
          </div>

          <div className="flex flex-col justify-between gap-5 border-t border-white/10 pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <dl className="divide-y divide-white/10 text-xs">
              <div className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0">
                <dt className="font-mono text-[11px] text-slate-400 uppercase">
                  Travel Speed
                </dt>
                <dd className="font-mono font-medium text-white">
                  {activeLane.speedSummary}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="font-mono text-[11px] text-slate-400 uppercase">
                  Physical Carrier
                </dt>
                <dd className="text-right text-slate-200">
                  {activeLane.carrier}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2.5 last:pb-0">
                <dt className="font-mono text-[11px] text-slate-400 uppercase">
                  Tracked By
                </dt>
                <dd className={`font-mono font-semibold ${activeLane.accentText}`}>
                  {activeLane.engine}
                </dd>
              </div>
            </dl>

            <div>
              <button
                type="button"
                onClick={() => onWatchIn3D(activeLane.id)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 font-mono text-xs font-semibold text-sky-300 transition hover:border-sky-400/50 hover:bg-sky-500/10 hover:text-white"
              >
                <span>Watch in 3D Stage</span>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
