"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Globe, Lock, Orbit, Sun } from "lucide-react";
import SpaceCosmosWebGL, {
  CosmosCameraPreset,
} from "@/components/SpaceCosmosWebGL";
import SiteFooter from "@/components/SiteFooter";

export interface MobileHomeSnapshot {
  online: boolean;
  kpPeak: number | null;
  flowSpeed: number | null;
  bzGse: number | null;
  pDyn: number | null;
  flareProb: number | null;
}

interface MobileHomeViewProps {
  snapshot: MobileHomeSnapshot;
  activeGCode: string;
  cameraPreset: CosmosCameraPreset;
  onChangePreset: (preset: CosmosCameraPreset) => void;
  zenMode: boolean;
  onToggleZen: () => void;
  mountWebGL: boolean;
}

const ENGINE_CARDS = [
  {
    name: "Kp v2.1",
    domain: "Geomagnetic",
    desc: "Predicts 3h and 6h storm levels and aurora reach.",
    accent: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  },
  {
    name: "Flare v4.0.1",
    domain: "Solar Flares",
    desc: "Spots unstable sunspots 24h before X-ray bursts.",
    accent: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  },
  {
    name: "SEP v1.2",
    domain: "Radiation",
    desc: "Scores polar proton storms for satellites and flights.",
    accent: "text-indigo-300 border-indigo-500/30 bg-indigo-500/10",
  },
  {
    name: "CME v1.2",
    domain: "CME Arrivals",
    desc: "Tracks incoming plasma clouds 1 to 3 days ahead.",
    accent: "text-orange-300 border-orange-500/30 bg-orange-500/10",
  },
] as const;

function getPulseVerdict(kp: number | null, flare: number | null) {
  const peak = kp ?? 0;
  const f = flare ?? 0;
  if (peak >= 6 || f >= 0.5) {
    return {
      title: "Storm Alert · Elevated Solar Activity",
      dot: "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]",
      ring: "border-rose-500/30 bg-rose-500/[0.06]",
    };
  }
  if (peak >= 4 || f >= 0.25) {
    return {
      title: "Active Watch · Rising Solar Wind",
      dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]",
      ring: "border-amber-500/30 bg-amber-500/[0.06]",
    };
  }
  return {
    title: "All Clear · Quiet Solar Conditions",
    dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]",
    ring: "border-emerald-500/25 bg-emerald-500/[0.04]",
  };
}

export default function MobileHomeView({
  snapshot,
  activeGCode,
  cameraPreset,
  onChangePreset,
  zenMode,
  onToggleZen,
  mountWebGL,
}: MobileHomeViewProps) {
  const [touchOrbitEnabled, setTouchOrbitEnabled] = useState(false);

  const gDesc =
    activeGCode === "G0"
      ? "Quiet"
      : activeGCode === "G1"
        ? "Minor"
        : activeGCode === "G2"
          ? "Moderate"
          : activeGCode === "G3"
            ? "Strong"
            : activeGCode === "G4"
              ? "Severe"
              : "Extreme";

  const pulse = getPulseVerdict(snapshot.kpPeak, snapshot.flareProb);

  return (
    <div className="min-h-screen bg-[#02050d] pb-20 text-slate-100">
      {/* Slim 52px Native App Top Bar */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-white/10 bg-[#05070B]/92 px-4 backdrop-blur-xl">
        <Link href="/" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/prism-logo.png"
            alt="PRISM"
            className="h-7 w-auto object-contain"
          />
        </Link>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/85 px-2.5 py-1 text-[10px] font-medium text-slate-200 tabular-nums">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              snapshot.online
                ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                : "bg-amber-400"
            }`}
          />
          <span>
            {activeGCode} {gDesc} · {snapshot.online ? "Live" : "Standby"}
          </span>
        </div>
      </header>

      {/* Above-the-Fold Cinematic App Hero */}
      <section className="flex flex-col border-b border-white/10 bg-[#02050d]">
        {/* Centered Glowing 3D Cosmos Stage with Controls Tucked Inside Bottom Edge */}
        <div className="relative h-[45svh] min-h-[280px] max-h-[395px] w-full overflow-hidden border-b border-white/10 bg-[#02050d]">
          {mountWebGL && (
            <SpaceCosmosWebGL
              kp={snapshot.kpPeak ?? 1.8}
              flowSpeed={snapshot.flowSpeed ?? 390}
              bz={snapshot.bzGse ?? -1.2}
              pDyn={snapshot.pDyn ?? 0.9}
              flareProb={snapshot.flareProb ?? 0.14}
              preset={cameraPreset}
              zenMode={zenMode}
              onChangePreset={onChangePreset}
              hideFloatingControls
              touchOrbitEnabledProp={touchOrbitEnabled}
              onChangeTouchOrbit={setTouchOrbitEnabled}
            />
          )}

          {/* Subtle bottom fade into integrated dock */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#02050d]/85 to-transparent" />

          {/* Compact Integrated Bottom Viewport Controls */}
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2">
            <div className="ops-inset pointer-events-auto grid flex-1 grid-cols-3 gap-0.5 rounded-xl bg-slate-950/80 p-1 backdrop-blur-md">
              {(
                [
                  { id: "heliosphere", label: "Cosmos", Icon: Orbit },
                  { id: "sun", label: "Sun", Icon: Sun },
                  { id: "earth", label: "Earth", Icon: Globe },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = cameraPreset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangePreset(id)}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                      active
                        ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-pressed={touchOrbitEnabled}
                onClick={() => setTouchOrbitEnabled((v) => !v)}
                className={`ops-inset inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-medium backdrop-blur-md transition ${
                  touchOrbitEnabled
                    ? "border-amber-400/55 bg-amber-500/20 text-amber-100"
                    : "bg-slate-950/80 text-slate-200"
                }`}
              >
                {touchOrbitEnabled ? (
                  <>
                    <Lock className="h-3 w-3 text-amber-300" />
                    <span>Lock</span>
                  </>
                ) : (
                  <>
                    <Orbit className="h-3 w-3 text-sky-300" />
                    <span>Orbit 3D</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleZen}
                aria-label={zenMode ? "Show view labels" : "Dim overlays"}
                className={`ops-inset inline-flex items-center justify-center rounded-xl p-2 backdrop-blur-md transition ${
                  zenMode
                    ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                    : "bg-slate-950/80 text-slate-300"
                }`}
              >
                {zenMode ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Crisp Plain-English Hero Copy + Single Primary CTA */}
        <div className="flex flex-col px-4 pt-5 pb-6">
          <h1 className="text-[26px] leading-[1.12] font-bold tracking-tight text-white">
            Space Weather,{" "}
            <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-sky-300 bg-clip-text text-transparent">
              Forecasted in Real Time.
            </span>
          </h1>

          <p className="mt-2.5 text-[13px] leading-relaxed text-slate-300">
            Track solar flares, radiation storms, CME arrivals, and auroras from
            Sun to Earth across live NASA and NOAA telemetry streams.
          </p>

          <div className="mt-4 flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-[0_10px_28px_-10px_rgba(245,158,11,0.6)] transition hover:brightness-110"
            >
              <span>Open Live Console</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <Link
              href="/science"
              className="inline-flex items-center gap-1 px-2 py-2 text-xs font-medium text-sky-300 transition hover:text-sky-200"
            >
              <span>Explore 3D Lab</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </section>

      {/* Below the Fold — Compact Live Pulse Strip + 4-Engine Suite */}
      <main className="space-y-6 px-4 py-6">
        {/* Right Now in Space Pulse Card */}
        <section aria-label="Right now in space summary">
          <div className={`ops-panel rounded-2xl border p-4 ${pulse.ring}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Right Now in Space
              </span>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300"
              >
                <span>View Console</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${pulse.dot}`} />
              <p className="text-sm font-semibold text-white">{pulse.title}</p>
            </div>

            <div className="mt-3 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-3 text-center tabular-nums">
              <div className="px-1">
                <div className="text-[10px] text-slate-400">Kp Index</div>
                <div className="mt-0.5 text-sm font-bold text-emerald-300">
                  {snapshot.kpPeak != null
                    ? `Kp ${snapshot.kpPeak.toFixed(1)}`
                    : "Standby"}
                </div>
              </div>
              <div className="px-1">
                <div className="text-[10px] text-slate-400">Wind</div>
                <div className="mt-0.5 text-sm font-bold text-sky-300">
                  {snapshot.flowSpeed != null
                    ? `${Math.round(snapshot.flowSpeed)} km/s`
                    : "Standby"}
                </div>
              </div>
              <div className="px-1">
                <div className="text-[10px] text-slate-400">Flare Odds</div>
                <div className="mt-0.5 text-sm font-bold text-amber-300">
                  {snapshot.flareProb != null
                    ? `${Math.round(snapshot.flareProb * 100)}%`
                    : "Standby"}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Compact 2x2 Forecasting Engine Suite */}
        <section aria-label="PRISM 4-Engine Suite">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
              PRISM 4-Engine Suite
            </h2>
            <span className="font-mono text-[10px] text-slate-500">
              Sun to Earth
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {ENGINE_CARDS.map((eng) => (
              <Link
                key={eng.name}
                href="/dashboard"
                className="ops-panel rounded-2xl p-3.5 transition hover:border-white/20"
              >
                <span
                  className={`inline-block rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${eng.accent}`}
                >
                  {eng.name}
                </span>
                <h3 className="mt-2 text-xs font-bold text-white">
                  {eng.domain}
                </h3>
                <p className="mt-1 text-[11px] leading-snug text-slate-400">
                  {eng.desc}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter compact />
    </div>
  );
}
