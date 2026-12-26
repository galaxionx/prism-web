"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Compass,
  Orbit,
  Radio,
  Sun,
} from "lucide-react";
import type { CosmosCameraPreset } from "@/components/SpaceCosmosWebGL";
import MobileHeroCosmos3D from "@/components/MobileHeroCosmos3D";
import { openCookiePreferences } from "@/components/CookieConsentBanner";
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
        dotCls: "bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.9)]",
        textCls: "text-rose-200",
        cls: "border-rose-500/45 bg-rose-500/18 text-rose-200",
      };
    case "G3":
      return {
        label: "G3 Strong",
        dotCls: "bg-orange-400 shadow-[0_0_6px_rgba(251,146,60,0.9)]",
        textCls: "text-orange-200",
        cls: "border-orange-500/45 bg-orange-500/18 text-orange-200",
      };
    case "G2":
    case "G1":
      return {
        label: code === "G2" ? "G2 Moderate" : "G1 Minor",
        dotCls: "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]",
        textCls: "text-amber-200",
        cls: "border-amber-500/45 bg-amber-500/16 text-amber-200",
      };
    default:
      return {
        label: "G0 Quiet",
        dotCls: "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]",
        textCls: "text-emerald-200",
        cls: "border-emerald-500/35 bg-emerald-500/14 text-emerald-200",
      };
  }
}

function getAuroraEstimate(kp: number | null): {
  lat: string;
  region: string;
  toneCls: string;
  iconCls: string;
} {
  const v = kp ?? 2.0;
  if (v >= 8) {
    return {
      lat: "~42°N",
      region: "Mid-Latitudes",
      toneCls: "text-rose-200",
      iconCls: "text-rose-400",
    };
  }
  if (v >= 7) {
    return {
      lat: "~48°N",
      region: "Northern US & UK",
      toneCls: "text-orange-200",
      iconCls: "text-orange-400",
    };
  }
  if (v >= 5) {
    return {
      lat: v >= 6 ? "~53°N" : "~57°N",
      region: "Canada & Nordic",
      toneCls: "text-amber-200",
      iconCls: "text-amber-400",
    };
  }
  if (v >= 4) {
    return {
      lat: "~62°N",
      region: "Sub-Arctic",
      toneCls: "text-emerald-200",
      iconCls: "text-emerald-400",
    };
  }
  return {
    lat: "~67°N",
    region: "Arctic Only",
    toneCls: "text-white",
    iconCls: "text-emerald-400",
  };
}

function getGpsRadioEstimate(
  kp: number | null,
  flareProb: number | null,
  xProb24h: number | null,
  sepScale: string | null
) {
  const k = kp ?? 0;
  const f = flareProb ?? 0;
  const x = xProb24h ?? 0;
  const sLvl = Number(String(sepScale || "S0").replace(/[^0-9]/g, "")) || 0;

  if (k >= 7 || x >= 0.15 || sLvl >= 3) {
    return {
      status: "Signal Fades",
      detail: "HF & GPS watch",
      toneCls: "text-rose-200",
      iconCls: "text-rose-400",
    };
  }
  if (k >= 5 || f >= 0.5 || x >= 0.05 || sLvl >= 1) {
    return {
      status: "Minor Noise",
      detail: "HF radio watch",
      toneCls: "text-amber-200",
      iconCls: "text-amber-400",
    };
  }
  return {
    status: "All Clear",
    detail: "No disruptions",
    toneCls: "text-emerald-200",
    iconCls: "text-emerald-400",
  };
}

function getSunActivity(xrsLetter: string, flarePct: number) {
  if (xrsLetter === "X") {
    return { label: "Erupting", textCls: "text-rose-200", activeIdx: 4 };
  }
  if (xrsLetter === "M") {
    return { label: "Active", textCls: "text-orange-200", activeIdx: 3 };
  }
  if (xrsLetter === "C" || flarePct >= 50) {
    return {
      label: flarePct >= 50 ? "Active" : "Restless",
      textCls: flarePct >= 50 ? "text-orange-200" : "text-amber-200",
      activeIdx: xrsLetter === "C" ? 2 : 1,
    };
  }
  return {
    label: flarePct >= 20 ? "Restless" : "Calm",
    textCls: "text-white",
    activeIdx: xrsLetter === "B" ? 1 : 0,
  };
}

function getFlareRiskBand(flarePct: number) {
  if (flarePct >= 75) return { label: "High", cls: "text-rose-300" };
  if (flarePct >= 50) return { label: "Elevated", cls: "text-orange-300" };
  if (flarePct >= 20) return { label: "Moderate", cls: "text-amber-300" };
  return { label: "Low", cls: "text-slate-300" };
}

function getEarthBrief(
  kp: number | null,
  flareProb: number | null,
  xProb24h: number | null,
  sepScale: string | null,
  cmeAlertLevel: string | null,
  cmeGlancingOpen: boolean
) {
  const k = kp ?? 0;
  const f = flareProb ?? 0;
  const x = xProb24h ?? 0;
  const sLvl = Number(String(sepScale || "S0").replace(/[^0-9]/g, "")) || 0;
  const cmeLv = String(cmeAlertLevel || "LOW").toUpperCase();

  if (
    k >= 6 ||
    f >= 0.55 ||
    x >= 0.15 ||
    sLvl >= 3 ||
    cmeLv === "SEVERE" ||
    cmeLv === "HIGH"
  ) {
    return {
      title: "Solar Storm Active",
      pill: "Storm Alert",
      body: "Strong solar activity is hitting Earth's magnetic shield. Expect vivid auroras, radio fades, and possible minor GPS drift.",
      dot: "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]",
      titleCls: "text-rose-100",
      cardCls: "border-rose-400/28",
      auraCls: "from-rose-500/[0.11] via-transparent to-transparent",
      pillCls: "border-rose-400/35 bg-rose-500/15 text-rose-200",
    };
  }
  if (
    k >= 4.5 ||
    f >= 0.5 ||
    sLvl >= 1 ||
    cmeLv === "WATCH" ||
    cmeLv === "WARNING"
  ) {
    return {
      title: "Active Solar Watch",
      pill: "Watch",
      body: "Increased solar activity could brighten northern lights and cause brief high-latitude radio noise over the next 24 hours.",
      dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]",
      titleCls: "text-amber-100",
      cardCls: "border-amber-400/25",
      auraCls: "from-amber-500/[0.09] via-transparent to-transparent",
      pillCls: "border-amber-400/30 bg-amber-500/14 text-amber-200",
    };
  }
  return {
    title: "All Clear Today",
    pill: "Quiet",
    body: cmeGlancingOpen
      ? "A weak solar cloud is brushing past Earth. GPS, phone signals, and flights are unaffected, and northern lights stay in the Arctic."
      : "GPS, phone signals, and flights are unaffected. Northern lights stay far north in the Arctic.",
    dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]",
    titleCls: "text-white",
    cardCls: "border-emerald-400/20",
    auraCls: "from-emerald-500/[0.08] via-transparent to-transparent",
    pillCls: "border-emerald-400/30 bg-emerald-500/12 text-emerald-200",
  };
}

const GOES_STEPS = ["A", "B", "C", "M", "X"] as const;

const GOES_SEG_TONES = [
  "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.55)]",
  "bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.6)]",
  "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.65)]",
  "bg-orange-400 shadow-[0_0_9px_rgba(251,146,60,0.75)]",
  "bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.8)]",
] as const;

const GOES_TEXT_TONES = [
  "text-emerald-300",
  "text-amber-200",
  "text-amber-300",
  "text-orange-300",
  "text-rose-300",
] as const;

export default function MobileHomeView({
  snapshot,
  activeGCode,
  mountWebGL,
}: MobileHomeViewProps) {
  const [sdoError, setSdoError] = useState(false);
  const [cmeAlertLevel, setCmeAlertLevel] = useState<string | null>(null);
  const [cmeWinOpenCount, setCmeWinOpenCount] = useState<number>(0);
  const [physicsOpen, setPhysicsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadCmePosture = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/cme`, { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          alert_level?: string;
          arrival_window_open_count?: number;
        };
        if (!active) return;
        if (typeof json.alert_level === "string") {
          setCmeAlertLevel(json.alert_level);
        }
        if (typeof json.arrival_window_open_count === "number") {
          setCmeWinOpenCount(json.arrival_window_open_count);
        }
      } catch {
        // Fallback posture stays conservative using live snapshot scales
      }
    };
    void loadCmePosture();
    return () => {
      active = false;
    };
  }, []);

  const gPill = getGScalePill(activeGCode);

  const windSpeed = snapshot.flowSpeed ?? 390;
  const flarePct = snapshot.flareProb != null ? snapshot.flareProb * 100 : 0;
  const flareRiskBand = getFlareRiskBand(flarePct);
  const xrsBg = snapshot.xrsClass || "B1.0";
  const xrsClean = String(xrsBg).trim().toUpperCase();
  const xrsLetter = xrsClean.charAt(0);
  const sunActivity = getSunActivity(xrsLetter, flarePct);

  const aurora = getAuroraEstimate(snapshot.kpPeak);
  const gpsRadio = getGpsRadioEstimate(
    snapshot.kpPeak,
    snapshot.flareProb,
    snapshot.xProb24h,
    snapshot.sepScale
  );

  const cmeInTransit = snapshot.cmeInTransit ?? 0;
  const cmeActive = cmeInTransit > 0 && snapshot.cmeNextHours != null;
  const cmeWindowOpen =
    cmeWinOpenCount > 0 || (cmeActive && snapshot.cmeNextHours! <= 0);
  const cmeTracked = snapshot.cmeTrackedCount ?? 0;
  const cmeUpper = String(cmeAlertLevel || "LOW").toUpperCase();

  const earthImpact = cmeActive
    ? cmeUpper === "SEVERE" || cmeUpper === "HIGH" || cmeUpper === "WARNING" || cmeUpper === "WATCH"
      ? {
          status: "Storm En Route",
          detail: cmeWindowOpen
            ? "Window open"
            : `ETA ~${Math.max(1, Math.round(snapshot.cmeNextHours!))}h`,
          toneCls: cmeUpper === "SEVERE" || cmeUpper === "HIGH" ? "text-rose-200" : "text-amber-200",
          iconCls: cmeUpper === "SEVERE" || cmeUpper === "HIGH" ? "text-rose-400" : "text-amber-400",
        }
      : {
          status: "Glancing Blow",
          detail: cmeWindowOpen
            ? "Window open"
            : `ETA ~${Math.max(1, Math.round(snapshot.cmeNextHours!))}h`,
          toneCls: "text-sky-200",
          iconCls: "text-sky-400",
        }
    : {
        status: "None Headed Here",
        detail: `${cmeTracked} off-target`,
        toneCls: "text-emerald-200",
        iconCls: "text-emerald-400",
      };

  const earthBrief = getEarthBrief(
    snapshot.kpPeak,
    snapshot.flareProb,
    snapshot.xProb24h,
    snapshot.sepScale,
    cmeAlertLevel,
    cmeWindowOpen && cmeUpper === "LOW"
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#050608] pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-slate-100">
      {/* SCREEN 1 — UNIFIED FORESHORTENED 3D EARTH & DISTANT SUN + MONOCHROME HOOK */}
      <section className="relative flex h-[calc(100svh-64px)] min-h-[600px] max-h-[860px] w-full flex-col justify-between overflow-hidden bg-[#050608] px-4 pt-0 pb-3">
        {/* Seamless Full-Bleed Foreshortened WebGL Scene */}
        <div className="absolute inset-x-0 top-0 z-0 h-[72svh] min-h-[450px] max-h-[670px] w-full overflow-hidden">
          {mountWebGL && (
            <MobileHeroCosmos3D
              kp={snapshot.kpPeak ?? 1.0}
              flowSpeed={windSpeed}
              flareProb={snapshot.flareProb ?? 0.05}
            />
          )}

          {/* Soft Top Scrim Behind PRISM Header */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#050608]/70 via-[#050608]/25 to-transparent" />
          {/* Smooth Obsidian Bottom Fade */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#050608] via-[#050608]/80 to-transparent" />
        </div>

        {/* Top Slot — Minimal Transparent Header */}
        <header className="relative z-20 flex h-[54px] shrink-0 items-center justify-between">
          <Link href="/" className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM"
              className="h-7 w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)]"
            />
          </Link>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/45 px-2.5 py-1 text-[10px] font-medium text-slate-100 backdrop-blur-md tabular-nums">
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

        {/* Unobstructed Breathing Space Over Foreground Earth & Distant Sun */}
        <div className="pointer-events-none relative z-10 flex-1" />

        {/* Bottom Anchor — Monochrome Editorial Hook, Solar-Amber Pill CTA & Semantic Live Bar */}
        <div className="relative z-20 shrink-0">
          <div>
            <p className="font-mono text-[10px] tracking-[0.24em] text-amber-300/85 uppercase">
              PRISM
            </p>

            <h1 className="mt-1.5 text-[34px] leading-[1.06] font-semibold tracking-[-0.03em]">
              <span className="block text-white">Every Solar Event,</span>
              <span className="block text-slate-300/85">
                Forecasted Live.
              </span>
            </h1>

            <p className="mt-2 text-[13.5px] leading-snug text-slate-400">
              Live AI monitoring for flares, solar wind, radiation, CMEs, and
              geomagnetic activity from NASA and NOAA.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-[14px] font-semibold text-[#050608] shadow-[0_8px_28px_rgba(245,158,11,0.22)] transition-all duration-200 active:scale-[0.97]"
          >
            <span>Open Live Console</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          {/* Sleek Smoked-Glass Live Telemetry Bar (Tappable Link to Console) */}
          <Link
            href="/dashboard"
            aria-label="Open live telemetry console"
            className="mt-3 flex items-center rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3 py-3 backdrop-blur-2xl transition-all duration-200 hover:border-white/[0.16] hover:bg-white/[0.07] active:scale-[0.985]"
          >
            <div className="grid flex-1 grid-cols-3 divide-x divide-white/10 tabular-nums">
              <div className="pr-2">
                <div className="whitespace-nowrap font-mono text-[8.5px] tracking-[0.08em] text-slate-400 uppercase">
                  Peak 6h Kp
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <strong className="text-[18px] leading-none font-semibold text-white">
                    {snapshot.kpPeak != null ? snapshot.kpPeak.toFixed(1) : "—"}
                  </strong>
                  <span className={`text-[10px] font-medium ${gPill.textCls}`}>
                    {activeGCode}
                  </span>
                </div>
              </div>

              <div className="px-2">
                <div className="whitespace-nowrap font-mono text-[8.5px] tracking-[0.08em] text-slate-400 uppercase">
                  Solar X-Ray
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <strong className="text-[18px] leading-none font-semibold text-amber-300">
                    {xrsBg}
                  </strong>
                  <span className="whitespace-nowrap text-[9.5px] text-slate-400">
                    {snapshot.flareProb != null ? `${flarePct.toFixed(1)}%` : "—"}
                  </span>
                </div>
              </div>

              <div className="pl-2">
                <div className="whitespace-nowrap font-mono text-[8.5px] tracking-[0.08em] text-slate-400 uppercase">
                  Solar Wind
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <strong className="text-[18px] leading-none font-semibold text-sky-300">
                    {snapshot.flowSpeed != null ? Math.round(windSpeed) : "—"}
                  </strong>
                  <span className="text-[9.5px] text-slate-400">km/s</span>
                </div>
              </div>
            </div>

            <ChevronRight className="ml-1.5 h-4 w-4 shrink-0 text-slate-400" />
          </Link>

          <a
            href="#today-in-space"
            className="mt-2.5 flex items-center justify-center gap-1 text-[10.5px] font-medium text-slate-400/90 transition hover:text-slate-200"
          >
            <span>Scroll for SDO Solar Briefing</span>
            <ArrowDown className="h-3 w-3" />
          </a>
        </div>
      </section>

      {/* SCREEN 2 — CONSUMER-FRIENDLY SOLAR & EARTH BRIEFING */}
      <main id="today-in-space" className="px-4 pt-8 pb-4">
        {/* Section Header */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.2em] text-amber-400/85 uppercase">
              Today in Space
            </p>
            <h2 className="mt-1 whitespace-nowrap text-[17.5px] leading-tight font-semibold tracking-tight text-white min-[385px]:text-[20px]">
              Solar &amp; Earth Briefing
            </h2>
          </div>

          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#0B0D11] px-2.5 py-1 font-mono text-[9.5px] text-slate-300">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                snapshot.online
                  ? "animate-pulse bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                  : "bg-amber-400"
              }`}
            />
            <span className="whitespace-nowrap">
              {snapshot.online ? "Live · NASA & NOAA" : "Standby"}
            </span>
          </div>
        </div>

        {/* 1. Plain-English Verdict Banner */}
        <section
          aria-label="Daily space weather verdict"
          className={`relative mt-4 overflow-hidden rounded-2xl border bg-[#0B0D11] p-4 shadow-[0_20px_42px_-26px_rgba(0,0,0,0.95)] ${earthBrief.cardCls}`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${earthBrief.auraCls}`}
          />

          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 shrink-0 rounded-full ${earthBrief.dot}`} />
                <h3 className={`text-[16px] leading-none font-semibold tracking-tight ${earthBrief.titleCls}`}>
                  {earthBrief.title}
                </h3>
              </div>

              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${earthBrief.pillCls}`}
              >
                {earthBrief.pill}
              </span>
            </div>

            <p className="mt-2 text-[12.5px] leading-relaxed text-slate-300/90">
              {earthBrief.body}
            </p>
          </div>
        </section>

        {/* 2. Elevated Live Sun Card (Clean Cropped SDO Disk + Plain-English Status) */}
        <section
          aria-label="Live solar observation"
          className="relative mt-3.5 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B0D11] p-4 shadow-[0_20px_44px_-26px_rgba(0,0,0,0.95)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_50%,rgba(245,158,11,0.14)_0%,rgba(234,88,12,0.04)_38%,transparent_66%)]"
          />

          <div className="relative flex items-center gap-3.5">
            {/* Cropped SDO 193Å Sun Disk with Clean Vignette (No Outer NASA Ticks) */}
            <div className="relative h-[116px] w-[116px] shrink-0">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2.5 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.22)_0%,rgba(234,88,12,0.06)_50%,transparent_74%)]"
              />
              <div className="relative h-full w-full overflow-hidden rounded-full bg-[#050608] ring-1 ring-amber-400/20">
                {!sdoError ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`${API_BASE}/api/sdo/aia_193`}
                    alt="Live NASA SDO 193 Angstrom Solar Corona"
                    onError={() => setSdoError(true)}
                    className="h-full w-full scale-[1.06] object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle,#f59e0b_0%,#9a3412_52%,#050608_82%)]">
                    <Sun className="h-8 w-8 text-amber-200/90" />
                  </div>
                )}
                {/* Soft inner dark vignette crops faint rim markings seamlessly */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,transparent_58%,rgba(5,6,8,0.52)_80%,rgba(5,6,8,0.96)_100%)] shadow-[inset_0_0_16px_rgba(5,6,8,0.92)]"
                />
              </div>
            </div>

            {/* Right Column — Human-First Sun Summary */}
            <div className="min-w-0 flex-1 space-y-2.5">
              <div>
                <div className="font-mono text-[9px] tracking-[0.16em] text-amber-400/85 uppercase">
                  Live Sun · NASA SDO
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <strong className={`text-[22px] leading-none font-semibold tracking-tight ${sunActivity.textCls}`}>
                    {sunActivity.label}
                  </strong>
                  <span className="rounded-md border border-white/[0.09] bg-[#111318] px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-300 tabular-nums">
                    {xrsClean}
                  </span>
                </div>
              </div>

              <div className="tabular-nums">
                <div className="text-[10.5px] leading-tight text-slate-400">
                  Strong Flare Chance (24h)
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5 text-[12.5px] font-semibold">
                  <span className={flareRiskBand.cls}>
                    {snapshot.flareProb != null
                      ? `${Math.round(flarePct)}% · ${flareRiskBand.label}`
                      : "—"}
                  </span>
                </div>
              </div>

              {/* 5-Segment Horizontal Intensity Bar */}
              <div>
                <div className="flex gap-1" aria-label={`Solar X-ray intensity class ${xrsClean}`}>
                  {GOES_STEPS.map((cls, idx) => {
                    const isActive = idx === sunActivity.activeIdx;
                    const isFilled = idx < sunActivity.activeIdx;
                    return (
                      <div key={cls} className="flex flex-1 flex-col items-center gap-1">
                        <span
                          className={`h-1.5 w-full rounded-full transition-colors ${
                            isActive
                              ? GOES_SEG_TONES[idx]
                              : isFilled
                                ? "bg-amber-400/35"
                                : "bg-white/[0.09]"
                          }`}
                        />
                        <span
                          className={`font-mono text-[8.5px] leading-none ${
                            isActive
                              ? `font-bold ${GOES_TEXT_TONES[idx]}`
                              : "text-slate-600"
                          }`}
                        >
                          {cls}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1 flex items-center justify-between text-[9px] leading-none text-slate-500">
                  <span>Calm</span>
                  <span>Extreme</span>
                </div>
              </div>

              <Link
                href="/science#solar-vision"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/[0.10] px-3 py-1.5 text-[10.5px] font-semibold text-amber-200 transition-all duration-200 hover:bg-amber-500/[0.18] active:scale-[0.97]"
              >
                <span>Inspect Live Sun</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </section>

        {/* 3. Plain-English "Impact on Earth" Symmetric 3-Card Grid */}
        <section aria-label="Impact on Earth" className="mt-4">
          <p className="mb-2 font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">
            Impact on Earth
          </p>

          <div className="grid grid-cols-3 items-stretch gap-1.5 min-[385px]:gap-2 tabular-nums">
            {/* Card 1: Northern Lights */}
            <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#111318] px-2 py-2.5 min-[385px]:p-2.5">
              <div className="flex items-center gap-1 text-[8.5px] leading-tight font-medium whitespace-nowrap text-slate-400 min-[385px]:text-[9.5px]">
                <Compass className={`h-2.5 w-2.5 shrink-0 min-[385px]:h-3 min-[385px]:w-3 ${aurora.iconCls}`} />
                <span>Northern Lights</span>
              </div>
              <div className={`mt-2 min-h-[2.45em] text-[11.5px] leading-[1.22] font-semibold min-[385px]:text-[12px] ${aurora.toneCls}`}>
                {aurora.region}
              </div>
              <div className="mt-1.5 text-[9.5px] leading-tight text-slate-500">
                {aurora.lat}
              </div>
            </div>

            {/* Card 2: GPS & Radio */}
            <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#111318] px-2 py-2.5 min-[385px]:p-2.5">
              <div className="flex items-center gap-1 text-[8.5px] leading-tight font-medium whitespace-nowrap text-slate-400 min-[385px]:text-[9.5px]">
                <Radio className={`h-2.5 w-2.5 shrink-0 min-[385px]:h-3 min-[385px]:w-3 ${gpsRadio.iconCls}`} />
                <span>GPS &amp; Radio</span>
              </div>
              <div className={`mt-2 min-h-[2.45em] text-[11.5px] leading-[1.22] font-semibold min-[385px]:text-[12px] ${gpsRadio.toneCls}`}>
                {gpsRadio.status}
              </div>
              <div className="mt-1.5 text-[9.5px] leading-tight text-slate-500">
                {gpsRadio.detail}
              </div>
            </div>

            {/* Card 3: Earth Impact (Solar Eruptions / CMEs) */}
            <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#111318] px-2 py-2.5 min-[385px]:p-2.5">
              <div className="flex items-center gap-1 text-[8.5px] leading-tight font-medium whitespace-nowrap text-slate-400 min-[385px]:text-[9.5px]">
                <Orbit className={`h-2.5 w-2.5 shrink-0 min-[385px]:h-3 min-[385px]:w-3 ${earthImpact.iconCls}`} />
                <span>Earth Impact</span>
              </div>
              <div className={`mt-2 min-h-[2.45em] text-[11.5px] leading-[1.22] font-semibold min-[385px]:text-[12px] ${earthImpact.toneCls}`}>
                {earthImpact.status}
              </div>
              <div className="mt-1.5 text-[9.5px] leading-tight text-slate-500">
                {earthImpact.detail}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Collapsed "Live Physics Details" Progressive-Disclosure Accordion */}
        <section aria-label="Raw telemetry details" className="mt-2.5">
          <button
            type="button"
            aria-expanded={physicsOpen}
            aria-controls="home-live-physics-panel"
            onClick={() => setPhysicsOpen((prev) => !prev)}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/[0.07] bg-[#0B0D11] px-3.5 py-2.5 text-[11.5px] font-medium text-slate-300 transition-colors hover:border-white/[0.14] hover:text-white active:scale-[0.99]"
          >
            <span>
              {physicsOpen ? "Hide live physics details" : "Show live physics details"}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                physicsOpen ? "rotate-180 text-amber-300" : ""
              }`}
            />
          </button>

          <div
            id="home-live-physics-panel"
            className="prism-accordion"
            data-open={physicsOpen ? "true" : "false"}
          >
            <div>
              <dl className="mt-2 divide-y divide-white/[0.06] rounded-xl border border-white/[0.07] bg-[#111318] px-3.5 text-[11.5px] tabular-nums">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-400">Peak 6h Kp</dt>
                  <dd className="font-mono font-medium text-white">
                    {snapshot.kpPeak != null ? snapshot.kpPeak.toFixed(2) : "—"} · {activeGCode}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-400">Solar Wind</dt>
                  <dd className="font-mono font-medium text-sky-300">
                    {snapshot.flowSpeed != null ? `${Math.round(windSpeed)} km/s` : "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-400">IMF Bz (GSE)</dt>
                  <dd className="font-mono font-medium text-white">
                    {snapshot.bzGse != null
                      ? `${snapshot.bzGse >= 0 ? "+" : ""}${snapshot.bzGse.toFixed(2)} nT`
                      : "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-400">X-Ray Class</dt>
                  <dd className="font-mono font-medium text-amber-300">
                    {xrsClean}{" "}
                    <span className="text-slate-400">
                      ({snapshot.flareProb != null ? `${flarePct.toFixed(1)}% M+` : "—"})
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-400">Active CMEs</dt>
                  <dd className="font-mono font-medium text-white">
                    {cmeInTransit} Earth-bound{" "}
                    <span className="text-slate-500">({cmeTracked} in 7d)</span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* 5. Upgraded Interactive 3D Lab Feature Card */}
        <Link
          href="/science"
          className="group mt-4 flex items-center gap-3 rounded-2xl border border-amber-400/20 bg-[#111318] p-3.5 shadow-[0_14px_34px_-22px_rgba(245,158,11,0.35)] transition-all duration-200 hover:border-amber-400/35 active:scale-[0.985]"
        >
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-500/[0.12] shadow-[0_0_24px_rgba(245,158,11,0.22)]">
            <Orbit className="h-5 w-5 text-amber-300 transition-transform duration-300 group-hover:rotate-12" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-[13px] leading-tight font-semibold text-white">
              Interactive 3D Lab
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-400">
              Watch how solar storms travel from the Sun to Earth in 3D
            </p>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/12 px-2.5 py-1 text-[10.5px] font-semibold text-amber-200 transition group-hover:bg-amber-500/20">
            <span>Explore</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </main>

      {/* Understated Obsidian Minimal Footer (Cleanly Above MobileBottomNav) */}
      <footer className="mt-2 border-t border-white/[0.08] px-4 pt-5 pb-6">
        <div className="flex flex-col items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM Logo"
              className="h-7 w-auto object-contain opacity-90"
            />
            <span className="text-xs text-slate-500">
              PRISM ·{" "}
              <Link href="/about" className="text-slate-300 transition hover:text-white">
                Pixel Pilgrims
              </Link>
            </span>
          </div>

          <nav
            aria-label="Compact footer navigation"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500"
          >
            <Link href="/privacy" className="transition hover:text-slate-300">
              Privacy
            </Link>
            <Link href="/terms" className="transition hover:text-slate-300">
              Terms
            </Link>
            <Link href="/cookies" className="transition hover:text-slate-300">
              Cookies
            </Link>
            <button
              type="button"
              onClick={openCookiePreferences}
              className="text-slate-300 transition hover:text-white"
            >
              Cookie Settings
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
