"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ChevronRight,
  Compass,
  Radio,
  Sun,
  Wind,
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
      title: "Active Solar Storm",
      body: "Strong solar wind and high-energy activity. Mid-latitude auroras, HF radio fades, and minor GPS drift are likely.",
      dot: "bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]",
      titleCls: "text-rose-200",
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
      title: "Elevated Storm Watch",
      body: "Heightened solar activity may bring brighter Arctic auroras and brief high-latitude radio noise over the next 24 hours.",
      dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]",
      titleCls: "text-amber-200",
    };
  }
  return {
    title: "Quiet Solar Conditions",
    body: cmeGlancingOpen
      ? "Weak glancing CME window open. GPS, radio, and satellites remain nominal."
      : "GPS, radio, and satellites are nominal. Auroras stay near the Arctic Circle.",
    dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]",
    titleCls: "text-white",
  };
}

const GOES_STEPS = ["A", "B", "C", "M", "X"] as const;

export default function MobileHomeView({
  snapshot,
  activeGCode,
  mountWebGL,
}: MobileHomeViewProps) {
  const [sdoError, setSdoError] = useState(false);
  const [cmeAlertLevel, setCmeAlertLevel] = useState<string | null>(null);
  const [cmeWinOpenCount, setCmeWinOpenCount] = useState<number>(0);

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
  const windStatus =
    windSpeed >= 650 ? "Extreme" : windSpeed >= 500 ? "Fast" : "Normal";

  const flarePct = snapshot.flareProb != null ? snapshot.flareProb * 100 : 0;
  const xrsBg = snapshot.xrsClass || "B1.0";
  const xrsClean = String(xrsBg).trim().toUpperCase();
  const xrsLetter = xrsClean.charAt(0);
  const aurora = getAuroraEstimate(snapshot.kpPeak);

  const cmeInTransit = snapshot.cmeInTransit ?? 0;
  const cmeActive = cmeInTransit > 0 && snapshot.cmeNextHours != null;
  const cmeWindowOpen =
    cmeWinOpenCount > 0 || (cmeActive && snapshot.cmeNextHours! <= 0);
  const cmeTracked = snapshot.cmeTrackedCount ?? 0;

  const earthBrief = getEarthBrief(
    snapshot.kpPeak,
    snapshot.flareProb,
    snapshot.xProb24h,
    snapshot.sepScale,
    cmeAlertLevel,
    cmeWindowOpen && String(cmeAlertLevel || "LOW").toUpperCase() === "LOW"
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#050608] pb-20 text-slate-100">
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

      {/* SCREEN 2 — EDITORIAL OBSERVATORY BRIEFING (WARM AMBER ACCENTS + HAIRLINES) */}
      <main id="today-in-space" className="px-4 pt-7 pb-5">
        <div className="flex items-baseline justify-between pb-5">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-amber-400/80 uppercase">
              Today in Space
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
              Solar &amp; Earth Briefing
            </h2>
          </div>
          <span className="font-mono text-[10px] text-slate-500">
            NASA · NOAA Live
          </span>
        </div>

        {/* Band 1 — Open Circular Live NASA SDO 193Å Solar Disk Showcase */}
        <section
          aria-label="Live solar observation"
          className="flex items-center gap-4 border-t border-white/10 py-6"
        >
          <div className="relative h-36 w-36 shrink-0">
            {/* Subtle warm coronal ambient glow directly behind real solar disk */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.18)_0%,rgba(234,88,12,0.05)_48%,transparent_72%)]"
            />
            {/* Razor-thin monochrome optical crosshair ticks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1 left-1/2 h-2 w-px -translate-x-1/2 bg-white/25"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-1/2 h-2 w-px -translate-x-1/2 bg-white/25"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -left-1 h-px w-2 -translate-y-1/2 bg-white/25"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -right-1 h-px w-2 -translate-y-1/2 bg-white/25"
            />

            <div className="relative h-full w-full overflow-hidden rounded-full bg-[#050608] ring-1 ring-white/[0.08]">
              {!sdoError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${API_BASE}/api/sdo/aia_193`}
                  alt="Live NASA SDO 193 Angstrom Solar Corona"
                  onError={() => setSdoError(true)}
                  className="h-full w-full scale-[1.08] object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle,#f59e0b_0%,#9a3412_52%,#030508_82%)]">
                  <Sun className="h-8 w-8 text-amber-200/90" />
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="font-mono text-[9.5px] tracking-[0.16em] text-amber-400/80 uppercase">
              Live NASA SDO · 193Å
            </div>

            <div className="tabular-nums">
              <strong className="text-[28px] leading-none font-semibold tracking-tight text-white">
                {xrsBg}
              </strong>
              <div className="mt-1.5 text-[11px] text-slate-300">
                24h M+ Risk{" "}
                <strong
                  className={`font-mono font-semibold ${
                    flarePct >= 50
                      ? "text-rose-300"
                      : flarePct >= 20
                        ? "text-amber-300"
                        : "text-white"
                  }`}
                >
                  {snapshot.flareProb != null ? `${flarePct.toFixed(1)}%` : "—"}
                </strong>
              </div>
            </div>

            {/* GOES flare ladder (A/B warm solar amber; C/M/X semantic) */}
            <div className="grid w-full grid-cols-5 gap-1 text-center font-mono text-[9.5px] font-bold tabular-nums">
              {GOES_STEPS.map((cls) => {
                const isCurr = xrsLetter === cls;
                const activeTone =
                  cls === "X"
                    ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/65"
                    : cls === "M"
                      ? "bg-orange-500/25 text-orange-200 ring-1 ring-orange-400/65"
                      : cls === "C"
                        ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/55"
                        : "border border-amber-400/45 bg-amber-500/15 text-amber-300";

                return (
                  <div
                    key={cls}
                    className={`rounded-md py-1 transition ${
                      isCurr ? activeTone : "bg-white/[0.03] text-slate-500"
                    }`}
                  >
                    {isCurr ? xrsClean : cls}
                  </div>
                );
              })}
            </div>

            <Link
              href="/dashboard?tab=flare"
              className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-amber-300/90 transition hover:text-amber-200"
            >
              <span>Inspect Sun</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </section>

        {/* Band 2 — Editorial Earth Impact Ledger (Zero Box Border) */}
        <section
          aria-label="Earth impact briefing"
          className="border-t border-white/10 py-6"
        >
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${earthBrief.dot}`} />
            <h3 className={`text-[15px] font-semibold tracking-tight ${earthBrief.titleCls}`}>
              {earthBrief.title}
            </h3>
          </div>

          <p className="mt-1.5 max-w-[38ch] text-[12.5px] leading-relaxed text-slate-400">
            {earthBrief.body}
          </p>

          <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 tabular-nums">
            <div className="pr-2.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <Compass className="h-3 w-3 text-emerald-400" />
                <span>Aurora</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold text-white">
                {aurora.lat}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {aurora.region}
              </div>
            </div>

            <div className="px-2.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <Wind className="h-3 w-3 text-sky-400" />
                <span>Wind</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold text-white">
                {Math.round(windSpeed)} km/s
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {windStatus}
              </div>
            </div>

            <div className="pl-2.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <Radio className="h-3 w-3 text-amber-400" />
                <span>CME Corridor</span>
              </div>
              <div
                className={`mt-1.5 text-sm font-semibold ${
                  cmeActive
                    ? cmeWindowOpen
                      ? "text-sky-300"
                      : String(cmeAlertLevel || "LOW").toUpperCase() === "LOW"
                        ? "text-sky-300"
                        : "text-amber-300"
                    : "text-emerald-300"
                }`}
              >
                {cmeActive
                  ? cmeWindowOpen
                    ? "Window Open"
                    : `T-${snapshot.cmeNextHours!.toFixed(1)}h`
                  : "Clear"}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {cmeActive
                  ? cmeWindowOpen
                    ? `${cmeInTransit} active window${cmeInTransit === 1 ? "" : "s"}`
                    : `${cmeInTransit} in flight`
                  : `${cmeTracked} tracked`}
              </div>
            </div>
          </div>
        </section>

        {/* Band 3 — Hairline-Framed Interactive 3D Lab Editorial Strip */}
        <Link
          href="/science"
          className="group flex items-center gap-3.5 border-y border-white/10 py-4.5 transition hover:border-white/25"
        >
          <svg
            viewBox="0 0 56 32"
            className="h-8 w-12 shrink-0"
            aria-hidden="true"
          >
            <circle cx="11" cy="16" r="5.5" fill="#fbbf24" />
            <circle cx="11" cy="16" r="9" fill="#fbbf24" opacity="0.16" />
            <path
              d="M 19 16 Q 31 6, 44 16"
              fill="none"
              stroke="#38bdf8"
              strokeOpacity="0.7"
              strokeWidth="1.4"
              strokeDasharray="3 2.5"
            />
            <circle cx="45" cy="16" r="3.6" fill="#38bdf8" />
            <circle
              cx="45"
              cy="16"
              r="6.5"
              fill="none"
              stroke="#34d399"
              strokeWidth="1"
              opacity="0.55"
            />
          </svg>

          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-white">
              Interactive 3D Lab
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
              Simulate solar flares, CME shockwaves, and NOAA scales in 3D
            </p>
          </div>

          <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-white" />
        </Link>
      </main>

      {/* Understated Obsidian Minimal Footer */}
      <footer className="mt-4 border-t border-white/10 px-4 py-5">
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
