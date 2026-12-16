"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Orbit,
  Sun,
} from "lucide-react";
import SpaceCosmosWebGL, {
  CosmosCameraPreset,
} from "@/components/SpaceCosmosWebGL";
import SiteFooter from "@/components/SiteFooter";
import { DialTone, TelemetryArcDial } from "@/components/MobileTelemetryDials";

export interface MobileHomeSnapshot {
  online: boolean;
  kpPeak: number | null;
  flowSpeed: number | null;
  bzGse: number | null;
  pDyn: number | null;
  flareProb: number | null;
  xrsClass: string | null;
  sepCurrPfu: number | null;
  sepScale: string | null;
  cmeImpactProb: number | null;
  cmeInTransit: number | null;
  cmeNextHours: number | null;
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

function fmtPfuCompact(pfu: number): string {
  if (pfu >= 1000) return `${(pfu / 1000).toFixed(1)}k`;
  if (pfu >= 100) return pfu.toFixed(0);
  if (pfu >= 10) return pfu.toFixed(1);
  return pfu.toFixed(2);
}

function pfuToLogPct(pfu: number): number {
  const clamped = Math.min(10_000, Math.max(0.1, pfu));
  return ((Math.log10(clamped) + 1) / 5) * 100;
}

function getKpTone(kp: number): DialTone {
  if (kp >= 7) return "rose";
  if (kp >= 6) return "orange";
  if (kp >= 5) return "amber";
  return "emerald";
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

  const kpVal = snapshot.kpPeak ?? 0;
  const flarePct = snapshot.flareProb != null ? snapshot.flareProb * 100 : 0;
  const pfuVal = snapshot.sepCurrPfu ?? 0.25;
  const pfuPct = pfuToLogPct(pfuVal);
  const sepScale = snapshot.sepScale || "S0";
  const cmePct =
    snapshot.cmeImpactProb != null ? snapshot.cmeImpactProb * 100 : 0;
  const cmeActive =
    (snapshot.cmeInTransit ?? 0) > 0 && snapshot.cmeNextHours != null;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#05070B] pb-20 text-slate-100">
      {/* FULL-BLEED CINEMATIC FIRST SCREEN */}
      <section className="relative min-h-[calc(100svh-64px)] w-full overflow-x-clip bg-[#05070B]">
        {/* Edge-to-Edge 3D Cosmos Canvas filling top 72svh with seamless bottom vignette */}
        <div className="absolute inset-x-0 top-0 h-[72svh] min-h-[460px] max-h-[680px] w-full overflow-hidden">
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

          {/* Top & Bottom Seamless Atmospheric Vignettes (Zero Hard Borders) */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#05070B]/55 via-transparent to-[#05070B]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#05070B] via-[#05070B]/85 to-transparent" />
        </div>

        {/* Slim Floating Top Header Over Stars */}
        <header className="relative z-30 flex h-[54px] items-center justify-between px-4">
          <Link href="/" className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM"
              className="h-7 w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
            />
          </Link>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] font-medium text-slate-100 backdrop-blur-md tabular-nums">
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

        {/* Foreground Editorial Content Anchored Over Lower Cosmos Gradient */}
        <div className="relative z-20 flex flex-col justify-end px-4 pt-[41svh] pb-5">
          {/* Super-Slim Translucent Camera & Orbit Controls */}
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-0.5 rounded-full border border-white/12 bg-black/45 p-1 backdrop-blur-md">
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
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label={touchOrbitEnabled ? "Lock 3D orbit" : "Enable 3D orbit"}
                aria-pressed={touchOrbitEnabled}
                onClick={() => setTouchOrbitEnabled((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10px] font-medium backdrop-blur-md transition ${
                  touchOrbitEnabled
                    ? "border-amber-400/60 bg-amber-500/25 text-amber-100"
                    : "border-white/12 bg-black/45 text-slate-200"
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
                    <span>Orbit</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleZen}
                aria-label={zenMode ? "Show hero overlay" : "Hide hero overlay"}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition ${
                  zenMode
                    ? "border-sky-400/50 bg-sky-500/25 text-sky-200"
                    : "border-white/12 bg-black/45 text-slate-300"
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

          <div
            className={`transition-opacity duration-300 ${
              zenMode ? "pointer-events-none opacity-0" : "opacity-100"
            }`}
          >
            <p className="font-mono text-[10px] tracking-[0.2em] text-slate-400 uppercase">
              Real-Time Space Weather
            </p>

            <h1 className="mt-1.5 text-[30px] leading-[1.08] font-semibold tracking-tight text-white">
              Sun to Earth,
              <br />
              <span className="text-amber-300">Forecasted Live.</span>
            </h1>

            <p className="mt-2.5 text-[13px] leading-snug text-slate-300">
              Live NASA and NOAA telemetry powered by four AI forecasting
              engines.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-3 text-xs font-semibold text-slate-950 shadow-[0_10px_28px_-8px_rgba(245,158,11,0.6)] transition hover:brightness-110"
              >
                <span>Open Live Console</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>

              <Link
                href="/science"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-3 text-xs font-medium text-slate-100 backdrop-blur-md transition hover:border-white/25"
              >
                <Compass className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                <span>Interactive 3D Lab</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* BELOW THE FOLD — LIVE OBSERVATORY SNAPSHOT (2x2 DIAL CARDS) + 3D LAB CALLOUT */}
      <main className="space-y-5 px-4 pt-3 pb-4">
        <section aria-label="Live Observatory Snapshot">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Live Observatory Snapshot
              </h2>
              <p className="text-[11px] text-slate-400">
                Tap any dial to open live telemetry
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300"
            >
              <span>Console</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* 1. Geomagnetic Kp Dial */}
            <Link
              href="/dashboard?tab=storm"
              className="ops-panel flex flex-col items-center rounded-2xl border border-white/10 p-3.5 transition hover:border-emerald-400/35"
            >
              <span className="self-start text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Geomagnetic
              </span>
              <div className="mt-2">
                <TelemetryArcDial
                  value={kpVal}
                  min={0}
                  max={9}
                  threshold={5}
                  tone={getKpTone(kpVal)}
                  size="compact"
                  centerValue={
                    snapshot.kpPeak != null
                      ? `Kp ${snapshot.kpPeak.toFixed(1)}`
                      : "—"
                  }
                  centerUnit="Kp Scale"
                  subBadge={`${activeGCode} ${gDesc}`}
                />
              </div>
            </Link>

            {/* 2. Solar Flare Dial */}
            <Link
              href="/dashboard?tab=flare"
              className="ops-panel flex flex-col items-center rounded-2xl border border-white/10 p-3.5 transition hover:border-amber-400/35"
            >
              <span className="self-start text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Solar Flare
              </span>
              <div className="mt-2">
                <TelemetryArcDial
                  value={flarePct}
                  min={0}
                  max={100}
                  threshold={50}
                  tone={
                    flarePct >= 50
                      ? "rose"
                      : flarePct >= 25
                        ? "amber"
                        : "amber"
                  }
                  size="compact"
                  centerValue={
                    snapshot.flareProb != null
                      ? `${Math.round(flarePct)}%`
                      : "—"
                  }
                  centerUnit="M+ 24h"
                  subBadge={`GOES ${snapshot.xrsClass || "B1.0"}`}
                />
              </div>
            </Link>

            {/* 3. Radiation Proton Dial */}
            <Link
              href="/dashboard?tab=proton"
              className="ops-panel flex flex-col items-center rounded-2xl border border-white/10 p-3.5 transition hover:border-indigo-400/35"
            >
              <span className="self-start text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Radiation
              </span>
              <div className="mt-2">
                <TelemetryArcDial
                  value={pfuPct}
                  min={0}
                  max={100}
                  threshold={40}
                  tone={pfuVal >= 100 ? "rose" : pfuVal >= 10 ? "amber" : "indigo"}
                  size="compact"
                  centerValue={
                    snapshot.sepCurrPfu != null
                      ? fmtPfuCompact(pfuVal)
                      : "—"
                  }
                  centerUnit="pfu Log"
                  subBadge={
                    sepScale === "S0" ? "S0 Nominal" : `${sepScale} Active`
                  }
                />
              </div>
            </Link>

            {/* 4. CME Arrival Dial */}
            <Link
              href="/dashboard?tab=cme"
              className="ops-panel flex flex-col items-center rounded-2xl border border-white/10 p-3.5 transition hover:border-orange-400/35"
            >
              <span className="self-start text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                CME Arrival
              </span>
              <div className="mt-2">
                <TelemetryArcDial
                  value={cmePct}
                  min={0}
                  max={100}
                  threshold={40}
                  tone={
                    cmePct >= 60 ? "rose" : cmePct >= 30 ? "orange" : "emerald"
                  }
                  size="compact"
                  centerValue={
                    snapshot.cmeImpactProb != null
                      ? `${Math.round(cmePct)}%`
                      : "—"
                  }
                  centerUnit="Earth Odds"
                  subBadge={
                    cmeActive
                      ? `T-${snapshot.cmeNextHours!.toFixed(1)}h`
                      : "Corridor Clear"
                  }
                />
              </div>
            </Link>
          </div>
        </section>

        {/* Single Feature Callout Card for Interactive 3D Lab */}
        <section aria-label="Interactive 3D Space Weather Guide">
          <Link
            href="/science"
            className="ops-panel flex items-center justify-between gap-4 rounded-2xl border border-sky-500/25 bg-gradient-to-r from-slate-950/90 to-sky-950/20 p-4 transition hover:border-sky-400/45"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">
                New to Space Weather?
              </p>
              <p className="mt-1 text-[11px] leading-snug text-slate-300">
                Watch solar flares, CMEs, and NOAA storm scales animate in
                interactive 3D.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200">
              <span>Explore 3D Lab</span>
              <ArrowRight className="h-3 w-3" />
            </span>
          </Link>
        </section>
      </main>

      <SiteFooter compact />
    </div>
  );
}
