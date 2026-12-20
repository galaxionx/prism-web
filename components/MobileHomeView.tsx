"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Orbit,
  Radio,
  Sun,
  Wind,
} from "lucide-react";
import type { CosmosCameraPreset } from "@/components/SpaceCosmosWebGL";
import MobileHeroCosmos3D, {
  MobileHeroPreset,
} from "@/components/MobileHeroCosmos3D";
import SiteFooter from "@/components/SiteFooter";
import { GoesClassLadder } from "@/components/MobileTelemetryDials";
import { API_BASE } from "@/lib/siteConfig";

export interface MobileHomeSnapshot {
  online: boolean;
  kpPeak: number | null;
  flowSpeed: number | null;
  bzGse: number | null;
  pDyn: number | null;
  flareProb: number | null;
  xProb24h: number | null;
  xrsClass: string | null;
  sepCurrPfu: number | null;
  sepScale: string | null;
  cmeImpactProb: number | null;
  cmeInTransit: number | null;
  cmeNextHours: number | null;
  cmeTrackedCount: number | null;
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

function getGScalePill(code: string) {
  switch (code) {
    case "G5":
    case "G4":
      return {
        label: `${code} Severe`,
        cls: "border-rose-500/45 bg-rose-500/18 text-rose-200",
      };
    case "G3":
      return {
        label: "G3 Strong",
        cls: "border-orange-500/45 bg-orange-500/18 text-orange-200",
      };
    case "G2":
    case "G1":
      return {
        label: code === "G2" ? "G2 Moderate" : "G1 Minor",
        cls: "border-amber-500/45 bg-amber-500/16 text-amber-200",
      };
    default:
      return {
        label: "G0 Quiet",
        cls: "border-emerald-500/35 bg-emerald-500/14 text-emerald-200",
      };
  }
}

function getRScalePill(
  xrsClass: string | null,
  flareProb: number | null,
  xProb: number | null
) {
  const clean = String(xrsClass || "").trim().toUpperCase();
  const mag = Number(clean.slice(1)) || 0;
  if (clean.startsWith("X")) {
    if (mag >= 10) {
      return {
        label: mag >= 20 ? "R5 Extreme" : "R4 Severe",
        cls: "border-rose-500/45 bg-rose-500/18 text-rose-200",
      };
    }
    return {
      label: "R3 Strong",
      cls: "border-orange-500/45 bg-orange-500/18 text-orange-200",
    };
  }
  if (clean.startsWith("M")) {
    return {
      label: mag >= 5 ? "R2 Moderate" : "R1 Minor",
      cls: "border-amber-500/45 bg-amber-500/16 text-amber-200",
    };
  }
  if ((xProb ?? 0) >= 0.15) {
    return {
      label: "R2 Watch",
      cls: "border-orange-500/40 bg-orange-500/14 text-orange-200",
    };
  }
  if ((flareProb ?? 0) >= 0.45) {
    return {
      label: "R1 Watch",
      cls: "border-amber-500/40 bg-amber-500/14 text-amber-200",
    };
  }
  return {
    label: "R0 Quiet",
    cls: "border-sky-500/35 bg-sky-500/12 text-sky-200",
  };
}

function getSScalePill(scaleRaw: string | null) {
  const s = String(scaleRaw || "S0").trim().toUpperCase();
  const lvl = Number(s.replace(/[^0-9]/g, "")) || 0;
  if (lvl >= 3) {
    return {
      label: `${s} Severe`,
      cls: "border-rose-500/45 bg-rose-500/18 text-rose-200",
    };
  }
  if (lvl >= 1) {
    return {
      label: lvl === 2 ? "S2 Moderate" : "S1 Minor",
      cls: "border-amber-500/45 bg-amber-500/16 text-amber-200",
    };
  }
  return {
    label: "S0 Quiet",
    cls: "border-indigo-400/35 bg-indigo-500/14 text-indigo-200",
  };
}

function getAuroraEstimate(kp: number | null): { lat: string; region: string } {
  const v = kp ?? 2.0;
  if (v >= 8) return { lat: "~42° N", region: "Mid-latitudes" };
  if (v >= 7) return { lat: "~48° N", region: "Northern US & EU" };
  if (v >= 6) return { lat: "~53° N", region: "Scotland & Canada" };
  if (v >= 5) return { lat: "~57° N", region: "High latitudes" };
  if (v >= 4) return { lat: "~62° N", region: "Sub-Arctic" };
  return { lat: "~67° N", region: "Arctic only" };
}

function getEarthBrief(
  kp: number | null,
  flareProb: number | null,
  cmeImpactProb: number | null
) {
  const k = kp ?? 0;
  const f = flareProb ?? 0;
  const c = cmeImpactProb ?? 0;

  if (k >= 6 || f >= 0.55 || c >= 0.7) {
    return {
      title: "Severe Storm Active",
      body: "Strong solar wind and high-energy activity. Mid-latitude auroras, HF radio fades, and minor GPS drift are likely.",
      ring: "border-rose-500/30 bg-rose-500/[0.06]",
      dot: "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]",
      titleCls: "text-rose-200",
    };
  }
  if (k >= 4.5 || f >= 0.25 || c >= 0.4) {
    return {
      title: "Elevated Storm Watch",
      body: "Heightened solar activity may bring brighter Arctic auroras and brief high-latitude radio noise over the next 24 hours.",
      ring: "border-amber-500/30 bg-amber-500/[0.06]",
      dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]",
      titleCls: "text-amber-200",
    };
  }
  return {
    title: "Calm Solar Conditions",
    body: "GPS, radio, and satellites are nominal. Auroras remain near the Arctic Circle.",
    ring: "border-emerald-500/25 bg-emerald-500/[0.04]",
    dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]",
    titleCls: "text-emerald-200",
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
  const [sdoError, setSdoError] = useState(false);

  const heroPreset: MobileHeroPreset =
    cameraPreset === "sun"
      ? "solar"
      : cameraPreset === "earth"
        ? "earth"
        : "corridor";

  const handleSelectHeroPreset = (next: MobileHeroPreset) => {
    onChangePreset(
      next === "solar" ? "sun" : next === "earth" ? "earth" : "heliosphere"
    );
  };

  const gPill = getGScalePill(activeGCode);
  const rPill = getRScalePill(
    snapshot.xrsClass,
    snapshot.flareProb,
    snapshot.xProb24h
  );
  const sPill = getSScalePill(snapshot.sepScale);

  const windSpeed = snapshot.flowSpeed ?? 390;
  const windStatus =
    windSpeed >= 650 ? "Extreme" : windSpeed >= 500 ? "Fast" : "Normal";

  const flarePct = snapshot.flareProb != null ? snapshot.flareProb * 100 : 0;
  const xrsBg = snapshot.xrsClass || "B1.0";
  const aurora = getAuroraEstimate(snapshot.kpPeak);
  const earthBrief = getEarthBrief(
    snapshot.kpPeak,
    snapshot.flareProb,
    snapshot.cmeImpactProb
  );

  const cmeActive =
    (snapshot.cmeInTransit ?? 0) > 0 && snapshot.cmeNextHours != null;
  const cmeTracked = snapshot.cmeTrackedCount ?? 0;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#05070B] pb-20 text-slate-100">
      {/* SCREEN 1 — FULL-BLEED LIVING COSMOS WITH PINNED BOTTOM OBSERVATORY BAR */}
      <section className="relative flex h-[calc(100svh-64px)] min-h-[600px] max-h-[860px] w-full flex-col justify-between overflow-hidden bg-[#05070B] px-4 pt-0 pb-3">
        {/* Seamless Full-Bleed Portrait-Native WebGL Cosmos Background */}
        <div className="absolute inset-x-0 top-0 z-0 h-[72svh] min-h-[450px] max-h-[660px] w-full overflow-hidden">
          {mountWebGL && (
            <MobileHeroCosmos3D
              kp={snapshot.kpPeak ?? 1.8}
              flowSpeed={windSpeed}
              bz={snapshot.bzGse ?? -1.2}
              flareProb={snapshot.flareProb ?? 0.14}
              preset={heroPreset}
              touchOrbitEnabled={touchOrbitEnabled}
            />
          )}

          {/* Smooth Radial & Bottom Vignettes Blending Canvas Directly Into #05070B */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-[#05070B]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#05070B] via-[#05070B]/85 to-transparent" />
        </div>

        {/* Top Slot — Slim Transparent Header Over Stars */}
        <header className="relative z-20 flex h-[54px] shrink-0 items-center justify-between">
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
              {gPill.label} · {snapshot.online ? "Live" : "Standby"}
            </span>
          </div>
        </header>

        {/* Middle Open Space — Unobstructed Glowing Sun & Earth + Compact Camera Pill */}
        <div className="pointer-events-none relative z-20 flex flex-1 flex-col justify-end pb-2.5">
          <div className="pointer-events-auto flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-0.5 rounded-full border border-white/12 bg-black/45 p-1 backdrop-blur-md">
              {(
                [
                  { id: "corridor", label: "Corridor", Icon: Orbit },
                  { id: "solar", label: "Solar Limb", Icon: Sun },
                  { id: "earth", label: "Earth Shield", Icon: Globe },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = heroPreset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectHeroPreset(id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-medium whitespace-nowrap transition ${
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
                title={touchOrbitEnabled ? "Lock scroll" : "Orbit 3D"}
                aria-pressed={touchOrbitEnabled}
                onClick={() => setTouchOrbitEnabled((v) => !v)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
                  touchOrbitEnabled
                    ? "border-amber-400/60 bg-amber-500/25 text-amber-200"
                    : "border-white/12 bg-black/45 text-sky-300"
                }`}
              >
                {touchOrbitEnabled ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  <Orbit className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onToggleZen}
                aria-label={zenMode ? "Show status overlay" : "Hide status overlay"}
                title={zenMode ? "Show overlay" : "Unobstructed sky"}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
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
        </div>

        {/* Bottom Anchor — Pinned Just Above MobileBottomNav With Zero Dead Void */}
        <div
          className={`relative z-20 shrink-0 space-y-2.5 transition-opacity duration-300 ${
            zenMode ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-slate-400 uppercase">
              Real-Time Space Observatory
            </p>
            <h1 className="mt-1 text-[29px] leading-[1.06] font-semibold tracking-tight text-white">
              Sun to Earth,
              <br />
              <span className="text-amber-300">Forecasted Live.</span>
            </h1>
          </div>

          {/* Live Planetary Status Bar (NOAA Triad Pills + Wind + Tactile Primary CTA) */}
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-3 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${gPill.cls}`}
                >
                  {gPill.label}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${rPill.cls}`}
                >
                  {rPill.label}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${sPill.cls}`}
                >
                  {sPill.label}
                </span>
              </div>

              <span className="shrink-0 font-mono text-[11px] font-semibold text-sky-300 tabular-nums">
                {snapshot.flowSpeed != null
                  ? `${Math.round(windSpeed)} km/s`
                  : "Standby"}
              </span>
            </div>

            <Link
              href="/dashboard"
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-[0_10px_28px_-8px_rgba(245,158,11,0.6)] transition hover:brightness-110"
            >
              <span>Open Live Console</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <a
            href="#today-in-space"
            className="flex items-center justify-center gap-1 pt-0.5 text-[10px] font-medium text-slate-400 transition hover:text-slate-200"
          >
            <span>Scroll for live briefing</span>
            <ArrowDown className="h-3 w-3" />
          </a>
        </div>
      </section>

      {/* SCREEN 2 — "TODAY IN SPACE" LIVE BRIEFING */}
      <main id="today-in-space" className="space-y-3.5 px-4 pt-5 pb-4">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-amber-300/90 uppercase">
              Today in Space
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-white">
              Solar &amp; Earth Briefing
            </h2>
          </div>
          <span className="font-mono text-[10px] text-slate-500">
            NASA · NOAA Live
          </span>
        </div>

        {/* Card A — Real-Time Sun Observation Card */}
        <article className="ops-panel rounded-2xl border border-white/10 p-3.5">
          <div className="flex items-center gap-3.5">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#030508]">
              {/* Corner Calibration Ticks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-1.5 z-10 h-2 w-2 border-t border-l border-amber-300/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-1.5 bottom-1.5 z-10 h-2 w-2 border-r border-b border-amber-300/60"
              />
              {!sdoError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${API_BASE}/api/sdo/aia_193`}
                  alt="Live NASA SDO 193 Angstrom Solar Corona"
                  onError={() => setSdoError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle,#f59e0b_0%,#9a3412_48%,#030508_80%)]">
                  <Sun className="h-7 w-7 text-amber-200/90" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="font-mono text-[9.5px] tracking-wider text-amber-300/90 uppercase">
                Live NASA SDO · 193Å Corona
              </div>

              <div className="flex items-baseline justify-between gap-2 tabular-nums">
                <strong className="text-xl font-bold text-white">{xrsBg}</strong>
                <span className="text-[11px] font-medium text-slate-300">
                  24h M+ Risk{" "}
                  <strong className="text-amber-300">
                    {snapshot.flareProb != null ? `${flarePct.toFixed(1)}%` : "—"}
                  </strong>
                </span>
              </div>

              <GoesClassLadder xrsClass={xrsBg} compact />

              <Link
                href="/dashboard?tab=flare"
                className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-amber-300 transition hover:text-amber-200"
              >
                <span>Inspect Sun</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </article>

        {/* Card B — Plain-English Earth Impact Brief */}
        <article className={`ops-panel rounded-2xl border p-4 ${earthBrief.ring}`}>
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${earthBrief.dot}`} />
            <h3 className={`text-sm font-bold ${earthBrief.titleCls}`}>
              {earthBrief.title}
            </h3>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {earthBrief.body}
          </p>

          <div className="mt-3 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-3 text-center tabular-nums">
            <div className="px-1.5">
              <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                <Compass className="h-3 w-3 text-emerald-400" />
                <span>Aurora</span>
              </div>
              <div className="mt-1 text-xs font-bold text-white">
                {aurora.lat}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400">
                {aurora.region}
              </div>
            </div>

            <div className="px-1.5">
              <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                <Wind className="h-3 w-3 text-sky-400" />
                <span>Solar Wind</span>
              </div>
              <div className="mt-1 text-xs font-bold text-white">
                {Math.round(windSpeed)} km/s
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400">
                {windStatus}
              </div>
            </div>

            <div className="px-1.5">
              <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                <Radio className="h-3 w-3 text-orange-400" />
                <span>Corridor</span>
              </div>
              <div
                className={`mt-1 text-xs font-bold ${
                  cmeActive ? "text-amber-300" : "text-emerald-300"
                }`}
              >
                {cmeActive
                  ? `T-${snapshot.cmeNextHours!.toFixed(1)}h`
                  : "Clear"}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400">
                {cmeTracked} tracked
              </div>
            </div>
          </div>
        </article>

        {/* Card C — Compact Interactive 3D Lab Banner */}
        <Link
          href="/science"
          className="ops-panel flex items-center gap-3.5 rounded-2xl border border-sky-500/25 bg-gradient-to-r from-slate-950/90 to-sky-950/20 p-3.5 transition hover:border-sky-400/45"
        >
          {/* Mini Sun -> Earth Orbital SVG Icon */}
          <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-950/80">
            <svg viewBox="0 0 56 32" className="h-7 w-12" aria-hidden="true">
              <circle cx="11" cy="16" r="6" fill="#fbbf24" />
              <circle cx="11" cy="16" r="9" fill="#fbbf24" opacity="0.2" />
              <path
                d="M 19 16 Q 31 6, 44 16"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.6"
                strokeDasharray="3 2.5"
              />
              <circle cx="45" cy="16" r="4" fill="#38bdf8" />
              <circle
                cx="45"
                cy="16"
                r="7"
                fill="none"
                stroke="#34d399"
                strokeWidth="1.2"
                opacity="0.7"
              />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white">
              Interactive 3D Lab
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
              Simulate solar flares, CMEs, and NOAA storm scales
            </p>
          </div>

          <ArrowRight className="h-4 w-4 shrink-0 text-sky-300" />
        </Link>
      </main>

      <SiteFooter compact />
    </div>
  );
}
