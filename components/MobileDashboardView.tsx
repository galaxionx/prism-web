"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  KeyRound,
  Layers,
  Minus,
  Radiation,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Timer,
  Wind,
  X,
} from "lucide-react";
import {
  BipolarBzBar,
  DialTone,
  LinearRangeBar,
  SemiArcDial,
} from "@/components/MobileTelemetryDials";
import {
  AlertData,
  CmeEvent,
  CmeForecastResponse,
  FlareData,
  FlareDetailsData,
  ForecastData,
  HistoryPoint,
  KpComparisonData,
  ScenarioMode,
  SepData,
  SyncProgress,
  SystemStatus,
  TelemetryData,
} from "@/types";
import Magnetosphere3D from "@/components/Magnetosphere3D";
import SolarObservatory from "@/components/SolarObservatory";
import KpComparisonChart from "@/components/KpComparisonChart";
import FlareEventsDrawer from "@/components/FlareEventsDrawer";
import SiteFooter from "@/components/SiteFooter";
import { ActiveAlertToast } from "@/hooks/useAlertNotifications";

type EngineTab = "overview" | "storm" | "flare" | "proton" | "cme";
type SortMode = "risk" | "recent";

interface MobileDashboardViewProps {
  alertData: AlertData | null;
  telemetry: TelemetryData | null;
  history: HistoryPoint[];
  forecast: ForecastData | null;
  flare: FlareData | null;
  sep: SepData | null;
  cme: CmeForecastResponse | null;
  kpComparison: KpComparisonData | null;
  flareDetails: FlareDetailsData | null;
  syncProgress: SyncProgress | null;
  syncNotice: string | null;
  onDismissSyncNotice: () => void;
  syncAuthRequired: boolean;
  syncToken: string;
  onChangeSyncToken: (val: string) => void;
  onUnlockAndSync: (token: string) => Promise<void> | void;
  systemStatus: SystemStatus["status"];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  imgVersion: number;
  scenarioMode: ScenarioMode;
  onChangeScenarioMode: (mode: ScenarioMode) => void;
  onRefresh: () => void;
  visibleToast: ActiveAlertToast | null;
  onDismissToast: () => void;
}

const SCENARIO_PILLS: { id: ScenarioMode; label: string; dot: string }[] = [
  { id: "live", label: "Live", dot: "bg-emerald-400" },
  { id: "watch", label: "Watch", dot: "bg-amber-400" },
  { id: "severe", label: "Severe", dot: "bg-rose-500" },
];

const ENGINE_TABS: { id: EngineTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "storm", label: "Storm" },
  { id: "flare", label: "Flare" },
  { id: "proton", label: "Proton" },
  { id: "cme", label: "CME" },
];

function safeNum(val: unknown, fallback = 0): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function getNoaaGCode(kp: number): { code: string; label: string } {
  if (kp >= 9) return { code: "G5", label: "Extreme" };
  if (kp >= 8) return { code: "G4", label: "Severe" };
  if (kp >= 7) return { code: "G3", label: "Strong" };
  if (kp >= 6) return { code: "G2", label: "Moderate" };
  if (kp >= 5) return { code: "G1", label: "Minor Storm" };
  if (kp >= 4) return { code: "G0+", label: "Active" };
  return { code: "G0", label: "Quiet" };
}

function getLevelPillClass(level: string): string {
  switch (level.toUpperCase()) {
    case "SEVERE":
      return "border-rose-500/45 bg-rose-500/15 text-rose-300";
    case "WARNING":
      return "border-orange-500/45 bg-orange-500/15 text-orange-300";
    case "WATCH":
      return "border-amber-500/45 bg-amber-500/15 text-amber-300";
    default:
      return "border-emerald-500/35 bg-emerald-500/10 text-emerald-300";
  }
}

function getSScalePillClass(scale: string): string {
  const n = Number(scale.replace(/[^0-9]/g, "")) || 0;
  if (n >= 3) return "border-rose-500/45 bg-rose-500/15 text-rose-300";
  if (n === 2) return "border-orange-500/45 bg-orange-500/15 text-orange-300";
  if (n === 1) return "border-amber-500/45 bg-amber-500/15 text-amber-300";
  return "border-indigo-400/35 bg-indigo-500/10 text-indigo-300";
}

function fmtPct(prob: unknown, digits = 1): string {
  const p = clamp(safeNum(prob, 0), 0, 1) * 100;
  const clean = Math.abs(Number(p.toFixed(digits))) < 1e-9 ? 0 : p;
  return `${clean.toFixed(digits)}%`;
}

function fmtPfu(pfu: number): string {
  if (pfu >= 100) return pfu.toFixed(0);
  if (pfu >= 10) return pfu.toFixed(1);
  return pfu.toFixed(2);
}

function pfuToLogPct(pfu: number): number {
  const clamped = Math.min(10_000, Math.max(0.1, pfu));
  return ((Math.log10(clamped) + 1) / 5) * 100;
}

function fmtUtcCompact(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const mon = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${mon} ${day} · ${hh}:${mm}Z`;
}

function fmtCountdown(hrs: number | null | undefined): string {
  if (hrs == null || !Number.isFinite(hrs)) return "—";
  const r = Number(hrs.toFixed(1));
  if (Math.abs(r) < 0.05) return "Arrived";
  if (r > 0) return `T-${r.toFixed(1)}h`;
  return r >= -6 ? "Arrived" : "Passed";
}

function getEventStatusBadge(ev: CmeEvent): {
  label: string;
  cls: string;
  isOffAxis: boolean;
} {
  const prob = clamp(safeNum(ev.impact_probability, 0), 0, 1);
  const hrs = safeNum(ev.hours_to_arrival, 0);
  const raw = String(ev.status || "").toUpperCase();

  if (raw === "PASSED" || hrs < -6) {
    return {
      label: "PASSED",
      cls: "border-slate-700 bg-slate-800/80 text-slate-400",
      isOffAxis: prob < 0.1,
    };
  }
  if (prob >= 0.4 && hrs >= -2) {
    return {
      label: "IN TRANSIT",
      cls: "border-rose-500/45 bg-rose-500/15 text-rose-300",
      isOffAxis: false,
    };
  }
  if (prob >= 0.25) {
    return {
      label: "EARTH-BOUND",
      cls: "border-orange-500/45 bg-orange-500/15 text-orange-300",
      isOffAxis: false,
    };
  }
  if (prob >= 0.1) {
    return {
      label: "GLANCING",
      cls: "border-amber-500/40 bg-amber-500/12 text-amber-300",
      isOffAxis: false,
    };
  }
  return {
    label: "OFF-AXIS",
    cls: "border-slate-700/80 bg-slate-900 text-slate-400",
    isOffAxis: true,
  };
}

function getGlobalConsoleVerdict(
  geoLevel: string,
  flareProb: number,
  xProb: number,
  sepLevel: string,
  cmeLevel: string
) {
  const levels = [geoLevel, sepLevel, cmeLevel].map((l) => l.toUpperCase());
  if (
    levels.includes("SEVERE") ||
    levels.includes("WARNING") ||
    flareProb >= 0.55 ||
    xProb >= 0.15
  ) {
    return {
      headline: "Severe Storm Alert · Active Impact",
      sub: "Strong geomagnetic and radiation activity. Mid-latitude auroras and GPS drift likely.",
      cardCls: "border-rose-500/35 bg-rose-500/[0.08]",
      dotCls: "bg-rose-400 shadow-[0_0_9px_rgba(251,113,133,0.9)]",
      titleCls: "text-rose-200",
    };
  }
  if (
    levels.includes("WATCH") ||
    flareProb >= 0.25 ||
    xProb >= 0.05
  ) {
    return {
      headline: "Storm Watch · Elevated Solar Activity",
      sub: "Heightened storm odds ahead. High-latitude auroras and minor radio noise possible.",
      cardCls: "border-amber-500/35 bg-amber-500/[0.07]",
      dotCls: "bg-amber-400 shadow-[0_0_9px_rgba(251,191,36,0.9)]",
      titleCls: "text-amber-200",
    };
  }
  return {
    headline: "All Clear · Quiet Space Weather",
    sub: "Normal GPS, radio, and satellite conditions. Auroras stay near the poles.",
    cardCls: "border-emerald-500/30 bg-emerald-500/[0.05]",
    dotCls: "bg-emerald-400 shadow-[0_0_9px_rgba(52,211,153,0.9)]",
    titleCls: "text-emerald-200",
  };
}

export default function MobileDashboardView({
  alertData,
  telemetry,
  history,
  forecast,
  flare,
  sep,
  cme,
  kpComparison,
  flareDetails,
  syncProgress,
  syncNotice,
  onDismissSyncNotice,
  syncAuthRequired,
  syncToken,
  onChangeSyncToken,
  onUnlockAndSync,
  systemStatus,
  loading,
  refreshing,
  error,
  imgVersion,
  scenarioMode,
  onChangeScenarioMode,
  onRefresh,
  visibleToast,
  onDismissToast,
}: MobileDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<EngineTab>("overview");
  const [showL1Details, setShowL1Details] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("risk");
  const [showAllCmes, setShowAllCmes] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (
      t === "overview" ||
      t === "storm" ||
      t === "flare" ||
      t === "proton" ||
      t === "cme"
    ) {
      const id = setTimeout(() => setActiveTab(t), 0);
      return () => clearTimeout(id);
    }
  }, []);

  const selectEngineTab = (tab: EngineTab) => {
    setActiveTab(tab);
    const tabsEl = document.getElementById("mobile-engine-tabs");
    if (tabsEl) {
      tabsEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  // Derived engine telemetry
  const fusedLevel = String(alertData?.storm_alert_fused || "LOW").toUpperCase();
  const kp3 = safeNum(forecast?.kp_3h, 0);
  const kp6 = safeNum(forecast?.kp_6h, 0);
  const peakKp = Math.max(kp3, kp6);
  const gScale = getNoaaGCode(peakKp);
  const kpDelta = kp6 - kp3;

  const flareProb = clamp(safeNum(flare?.flare_probability, 0), 0, 1);
  const xProb = clamp(safeNum(flare?.x_prob_24h, 0), 0, 1);
  const cnnProb = clamp(safeNum(flare?.cnn_vision_probability, 0), 0, 1);
  const xrsBg = flare?.xrs_background_class || "B1.0";

  const sepLevel = String(sep?.alert_level || "LOW").toUpperCase();
  const sepCurrScale = sep?.current_s_scale || "S0";
  const sepPredScale = sep?.predicted_s_scale_24h || "S0";
  const p10Curr = safeNum(sep?.p10_current_pfu, 0);
  const s1Prob6h = clamp(safeNum(sep?.s1_prob_6h, 0), 0, 1);
  const s1Prob24h = clamp(safeNum(sep?.s1_prob_24h, 0), 0, 1);
  const peakPfu24h = safeNum(sep?.predicted_peak_pfu_24h, 0.25);
  const westConn = Math.max(0, safeNum(sep?.parker_west_conn, 0));
  const parkerLabel =
    westConn >= 0.7 ? "Direct West" : westConn >= 0.35 ? "Moderate" : "Weak";
  const liveLogPct = pfuToLogPct(p10Curr);
  const peakLogPct = pfuToLogPct(peakPfu24h);

  const flowSpeed = safeNum(telemetry?.flow_speed, 390);
  const bzGse = safeNum(telemetry?.bz_gse, -1.0);
  const pDyn = safeNum(telemetry?.p_dyn, 1.0);
  const bt = safeNum(telemetry?.bt, 5.0);
  const protonDensity = telemetry?.proton_density;
  const transitMinutes = Math.round(1_500_000 / Math.max(250, flowSpeed) / 60);

  const cmeLevel = String(cme?.alert_level || "LOW").toUpperCase();
  const active7d = Math.max(0, Math.round(safeNum(cme?.active_cme_count_7d, 0)));
  const earthDirected = Math.max(
    0,
    Math.round(safeNum(cme?.earth_directed_count, 0))
  );
  const inTransit = Math.max(0, Math.round(safeNum(cme?.in_transit_count, 0)));
  const maxImpactProb = clamp(safeNum(cme?.max_impact_probability, 0), 0, 1);
  const maxG1Prob = clamp(safeNum(cme?.max_g1_prob_72h, 0), 0, 1);
  const maxG2Prob = clamp(safeNum(cme?.max_g2_prob_72h, 0), 0, 1);
  const maxKp72h = clamp(safeNum(cme?.max_predicted_kp_72h, 0), 0, 9);
  const cmeGScale = String(cme?.max_predicted_g_scale || "G0");
  const cmeSeverityLabel =
    inTransit === 0 || earthDirected === 0 || maxKp72h <= 0
      ? "Quiet (<G1)"
      : maxKp72h.toFixed(2);
  const hasActiveCme =
    Boolean(cme?.next_arrival_utc) && (earthDirected > 0 || inTransit > 0);

  const cmeEvents = useMemo(
    () => (Array.isArray(cme?.events) ? cme.events : []),
    [cme]
  );

  const sortedCmes = useMemo(() => {
    const copy = [...cmeEvents];
    if (sortMode === "recent") {
      copy.sort(
        (a, b) =>
          new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
      );
      return copy;
    }
    copy.sort((a, b) => {
      const aImp = clamp(safeNum(a.impact_probability, 0), 0, 1);
      const bImp = clamp(safeNum(b.impact_probability, 0), 0, 1);
      if (Math.abs(bImp - aImp) > 1e-6) return bImp - aImp;
      const aIn = aImp >= 0.25 && safeNum(a.hours_to_arrival, -99) > -2 ? 1 : 0;
      const bIn = bImp >= 0.25 && safeNum(b.hours_to_arrival, -99) > -2 ? 1 : 0;
      if (bIn !== aIn) return bIn - aIn;
      return new Date(b.start_time).getTime() - new Date(a.start_time).getTime();
    });
    return copy;
  }, [cmeEvents, sortMode]);

  const visibleCmes = showAllCmes ? sortedCmes : sortedCmes.slice(0, 4);

  const nextCmeEvent =
    (cme?.next_arrival_cme_id
      ? cmeEvents.find((e) => e.cme_id === cme.next_arrival_cme_id)
      : null) || sortedCmes[0] || null;

  const statusDot =
    systemStatus === "offline"
      ? "bg-rose-500"
      : systemStatus === "updating" || refreshing
        ? "bg-amber-400 animate-pulse"
        : scenarioMode !== "live"
          ? "bg-amber-400"
          : "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]";

  const statusText =
    systemStatus === "offline"
      ? "Offline"
      : scenarioMode === "watch"
        ? "Watch Sim"
        : scenarioMode === "severe"
          ? "Severe Sim"
          : "Online";

  const latestWindDelta =
    history.length >= 2
      ? history[history.length - 1].flow_speed -
        history[history.length - 2].flow_speed
      : 0;

  const globalVerdict = getGlobalConsoleVerdict(
    fusedLevel,
    flareProb,
    xProb,
    sepLevel,
    cmeLevel
  );

  const geoPlainPhrase =
    peakKp >= 8
      ? "Severe storm"
      : peakKp >= 7
        ? "Strong storm"
        : peakKp >= 6
          ? "Moderate storm"
          : peakKp >= 5
            ? "Minor storm"
            : peakKp >= 4
              ? "Active sky"
              : "Quiet";

  const flarePlainPhrase =
    flareProb >= 0.5 || xProb >= 0.15
      ? "High risk"
      : flareProb >= 0.25
        ? "Elevated odds"
        : "Low risk";

  const radiationPlainPhrase =
    p10Curr >= 10 || sepCurrScale !== "S0"
      ? "Proton storm"
      : sepLevel === "WATCH"
        ? "Elevated flux"
        : "Nominal";

  const cmePlainPhrase = hasActiveCme
    ? `ETA ${fmtCountdown(cme?.next_arrival_hours)}`
    : "Corridor Clear";

  const geoDialTone: DialTone =
    peakKp >= 7 || fusedLevel === "SEVERE"
      ? "rose"
      : peakKp >= 6
        ? "orange"
        : peakKp >= 5 || fusedLevel === "WATCH"
          ? "amber"
          : "emerald";

  const flareDialTone: DialTone =
    flareProb >= 0.5 || xProb >= 0.15
      ? "rose"
      : flareProb >= 0.25
        ? "amber"
        : "amber";

  const sepDialTone: DialTone =
    p10Curr >= 100
      ? "rose"
      : p10Curr >= 10 || sepLevel === "WATCH"
        ? "amber"
        : "indigo";

  const cmeDialTone: DialTone =
    cmeLevel === "SEVERE"
      ? "rose"
      : cmeLevel === "WARNING" || maxImpactProb >= 0.6
        ? "orange"
        : cmeLevel === "WATCH" || maxImpactProb >= 0.35
          ? "amber"
          : "emerald";

  const goesLetter = String(xrsBg || "B1.0").trim().charAt(0).toUpperCase();
  const goesClasses = ["A", "B", "C", "M", "X"] as const;

  return (
    <div className="min-h-screen bg-[#02050d] pb-24 text-slate-100">
      {/* 1. Slim Single-Row Mobile Console Header (52px) */}
      <header className="sticky top-0 z-30 -mx-4 flex h-[52px] items-center justify-between gap-2 border-b border-white/10 bg-[#05070B]/92 px-3.5 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/" className="flex shrink-0 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM"
              className="h-7 w-auto object-contain"
            />
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/80 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
            <span>{statusText}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className="ops-inset flex items-center rounded-lg p-0.5"
            role="group"
            aria-label="Console scenario mode"
          >
            {SCENARIO_PILLS.map((opt) => {
              const active = scenarioMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeScenarioMode(opt.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                    active
                      ? "bg-slate-800 text-white ring-1 ring-slate-600/80"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${opt.dot}`} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onRefresh()}
            disabled={refreshing}
            aria-label="Sync live space weather feed"
            className="ops-inset inline-flex h-8 w-8 items-center justify-center rounded-lg text-sky-300 transition hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </header>

      {/* Compact Alerts & Notices */}
      <div className="mt-3 space-y-2">
        {syncProgress && syncProgress.running && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-100">
            <span>
              Syncing {syncProgress.step} of {syncProgress.total_steps} ·{" "}
              {syncProgress.current_step}
            </span>
          </div>
        )}

        {(syncNotice || syncAuthRequired) && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>
                  {syncNotice || "Operator sync key required."}
                </span>
              </span>
              <button
                type="button"
                onClick={onDismissSyncNotice}
                aria-label="Dismiss sync notice"
                className="p-0.5 text-amber-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {syncAuthRequired && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void onUnlockAndSync(syncToken);
                }}
                className="mt-2 flex items-center gap-1.5"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <input
                  type="password"
                  value={syncToken}
                  onChange={(e) => onChangeSyncToken(e.target.value)}
                  placeholder="Operator sync token"
                  aria-label="Operator sync token"
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-white focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-amber-500 px-2.5 py-1 text-[10px] font-semibold text-slate-950"
                >
                  Unlock
                </button>
              </form>
            )}
          </div>
        )}

        {visibleToast && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-2 text-[11px] text-amber-100">
            <span className="flex items-center gap-1.5">
              <Bell className="h-3.5 w-3.5 shrink-0" />
              <strong>{visibleToast.title}</strong>
            </span>
            <button
              type="button"
              onClick={onDismissToast}
              aria-label="Dismiss alert"
              className="p-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {scenarioMode !== "live" && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-100">
            <span className="flex items-center gap-1.5 truncate">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-300" />
              <span className="truncate font-semibold uppercase">
                {scenarioMode === "severe"
                  ? "Severe G4 · R3 · S3 · CME"
                  : "Watch G2 · R1 · S1 · CME"}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onChangeScenarioMode("live")}
              className="shrink-0 rounded-md border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 text-[10px] font-semibold text-white"
            >
              Return Live
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* 2. Calm Plain-English Verdict Banner + Simplified 2x2 Engine Matrix */}
      {loading ? (
        <div className="mt-3 space-y-2.5">
          <div className="ops-panel h-16 animate-pulse rounded-2xl" />
          <div className="grid grid-cols-2 gap-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="ops-panel h-24 animate-pulse rounded-2xl"
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          <section
            aria-label="Current space weather verdict"
            className={`mt-3 rounded-2xl border px-3.5 py-3 ${globalVerdict.cardCls}`}
          >
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${globalVerdict.dotCls}`} />
              <h1 className={`text-sm font-bold ${globalVerdict.titleCls}`}>
                {globalVerdict.headline}
              </h1>
            </div>
            <p className="mt-1 text-xs leading-snug text-slate-300">
              {globalVerdict.sub}
            </p>
          </section>

          <section
            aria-label="Space weather 4-engine threat matrix"
            className="mt-2.5 grid grid-cols-2 gap-2.5"
          >
            {/* Tile 1: Geomagnetic Kp v2.1 */}
            <button
              type="button"
              onClick={() => selectEngineTab("storm")}
              className={`ops-panel flex flex-col items-center rounded-2xl p-3 text-left transition ${
                activeTab === "storm"
                  ? "ring-1 ring-emerald-400/55"
                  : "border-white/10"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                  Geomagnetic
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${getLevelPillClass(
                    fusedLevel
                  )}`}
                >
                  {gScale.code}
                </span>
              </div>
              <div className="mt-1.5">
                <SemiArcDial
                  value={peakKp}
                  min={0}
                  max={9}
                  threshold={5}
                  tone={geoDialTone}
                  size="compact"
                  centerValue={`Kp ${peakKp.toFixed(1)}`}
                  centerUnit="Kp Scale"
                  subBadge={geoPlainPhrase}
                />
              </div>
            </button>

            {/* Tile 2: Solar Flare v4.0.1 */}
            <button
              type="button"
              onClick={() => selectEngineTab("flare")}
              className={`ops-panel flex flex-col items-center rounded-2xl p-3 text-left transition ${
                activeTab === "flare"
                  ? "ring-1 ring-amber-400/55"
                  : "border-white/10"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                  Solar Flare
                </span>
                <span className="rounded border border-amber-500/35 bg-amber-500/12 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 tabular-nums">
                  {xrsBg}
                </span>
              </div>
              <div className="mt-1.5">
                <SemiArcDial
                  value={flareProb * 100}
                  min={0}
                  max={100}
                  threshold={50}
                  tone={flareDialTone}
                  size="compact"
                  centerValue={fmtPct(flareProb, 1)}
                  centerUnit="M+ 24h"
                  subBadge={flarePlainPhrase}
                />
              </div>
            </button>

            {/* Tile 3: Radiation SEP v1.2 */}
            <button
              type="button"
              onClick={() => selectEngineTab("proton")}
              className={`ops-panel flex flex-col items-center rounded-2xl p-3 text-left transition ${
                activeTab === "proton"
                  ? "ring-1 ring-indigo-400/55"
                  : "border-white/10"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                  Radiation
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${getSScalePillClass(
                    sepCurrScale
                  )}`}
                >
                  {sepCurrScale}
                </span>
              </div>
              <div className="mt-1.5">
                <SemiArcDial
                  value={liveLogPct}
                  min={0}
                  max={100}
                  threshold={40}
                  tone={sepDialTone}
                  size="compact"
                  centerValue={fmtPfu(p10Curr)}
                  centerUnit="pfu Log"
                  subBadge={radiationPlainPhrase}
                />
              </div>
            </button>

            {/* Tile 4: CME Arrival v1.2 */}
            <button
              type="button"
              onClick={() => selectEngineTab("cme")}
              className={`ops-panel flex flex-col items-center rounded-2xl p-3 text-left transition ${
                activeTab === "cme"
                  ? "ring-1 ring-orange-400/55"
                  : "border-white/10"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                  CME Arrival
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${getLevelPillClass(
                    cmeLevel
                  )}`}
                >
                  {inTransit > 0 ? cmeGScale : "Clear"}
                </span>
              </div>
              <div className="mt-1.5">
                <SemiArcDial
                  value={maxImpactProb * 100}
                  min={0}
                  max={100}
                  threshold={40}
                  tone={cmeDialTone}
                  size="compact"
                  centerValue={`${Math.round(maxImpactProb * 100)}%`}
                  centerUnit="Earth Odds"
                  subBadge={cmePlainPhrase}
                />
              </div>
            </button>
          </section>

          {/* 3. Focused 5-Tab Engine Selector */}
          <div
            id="mobile-engine-tabs"
            role="tablist"
            aria-label="Engine detail views"
            className="ops-inset mt-3 grid grid-cols-5 gap-1 rounded-xl p-1"
          >
            {ENGINE_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-lg py-2 text-[11px] font-semibold transition ${
                    active
                      ? "bg-slate-800 text-white ring-1 ring-white/15 shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* 4. Focused Engine Content Area */}
          <div className="mt-3 space-y-3">
            {activeTab === "overview" && (
              <>
                <div className="ops-panel rounded-2xl p-3.5">
                  <div className="grid grid-cols-3 divide-x divide-white/10 text-center tabular-nums">
                    <div className="space-y-1.5 px-2">
                      <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                        <Wind className="h-3 w-3 text-sky-400" />
                        <span>Solar Wind</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        {Math.round(flowSpeed)} km/s
                      </div>
                      <LinearRangeBar
                        value={flowSpeed}
                        min={250}
                        max={900}
                        threshold={550}
                        tone={
                          flowSpeed >= 650
                            ? "rose"
                            : flowSpeed >= 500
                              ? "amber"
                              : "sky"
                        }
                        leftLabel="Calm"
                        rightLabel="Storm"
                      />
                    </div>

                    <div className="space-y-1.5 px-2">
                      <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                        <Compass className="h-3 w-3 text-amber-400" />
                        <span>IMF Bz</span>
                      </div>
                      <div
                        className={`text-sm font-bold ${
                          bzGse <= -5
                            ? "text-rose-300"
                            : bzGse < 0
                              ? "text-amber-300"
                              : "text-emerald-300"
                        }`}
                      >
                        {bzGse >= 0 ? "+" : ""}
                        {bzGse.toFixed(1)} nT
                      </div>
                      <BipolarBzBar bz={bzGse} compact />
                    </div>

                    <div className="space-y-1.5 px-2">
                      <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                        <Timer className="h-3 w-3 text-cyan-400" />
                        <span>L1 Lead</span>
                      </div>
                      <div className="text-sm font-bold text-white">
                        ~{transitMinutes}m
                      </div>
                      <div className="inline-flex items-center justify-center gap-1 text-[9px] font-medium text-cyan-300/85">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                        <span>Warning time</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-expanded={showL1Details}
                    onClick={() => setShowL1Details((v) => !v)}
                    className="mt-3 flex w-full items-center justify-between border-t border-white/10 pt-2.5 text-[11px] font-medium text-slate-400 hover:text-slate-200"
                  >
                    <span>
                      {showL1Details
                        ? "Hide L1 physics details"
                        : "Show L1 physics details"}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        showL1Details ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {showL1Details && (
                    <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5 text-center text-[11px] tabular-nums">
                      <div>
                        <div className="text-[9px] text-slate-500 uppercase">
                          {protonDensity != null ? "Density" : "Total Bt"}
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-200">
                          {protonDensity != null
                            ? `${safeNum(protonDensity, 0).toFixed(1)} p/cc`
                            : `${bt.toFixed(1)} nT`}
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] text-slate-500 uppercase">
                          Dyn Pressure
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-200">
                          {pDyn.toFixed(2)} nPa
                        </div>
                      </div>
                      <div>
                        <div className="text-[9px] text-slate-500 uppercase">
                          1h Wind Step
                        </div>
                        <div className="mt-0.5 font-semibold text-slate-200">
                          {latestWindDelta >= 0 ? "+" : ""}
                          {latestWindDelta.toFixed(0)} km/s
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <KpComparisonChart
                  comparison={kpComparison}
                  telemetryTime={telemetry?.time}
                />
              </>
            )}

            {activeTab === "storm" && (
              <>
                <div className="ops-panel rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-[10px] tracking-wider text-emerald-300 uppercase">
                        Geomagnetic Engine · Kp v2.1
                      </span>
                      <h2 className="mt-0.5 text-lg font-bold text-white">
                        {fusedLevel} · {gScale.code} {gScale.label}
                      </h2>
                    </div>
                    <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-300 tabular-nums">
                      Peak {peakKp.toFixed(2)}
                    </span>
                  </div>

                  <div className="mt-3 flex justify-center">
                    <SemiArcDial
                      value={peakKp}
                      min={0}
                      max={9}
                      threshold={5}
                      secondaryThreshold={7}
                      tone={geoDialTone}
                      size="hero"
                      centerValue={peakKp.toFixed(2)}
                      centerUnit="Peak Kp"
                      subBadge={`${gScale.code} ${gScale.label}`}
                      thresholdLabel="G1 at Kp 5"
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {[
                      {
                        label: "+3h Horizon",
                        val: kp3,
                        q10: forecast?.kp_3h_q10,
                        q90: forecast?.kp_3h_q90,
                      },
                      {
                        label: "+6h Horizon",
                        val: kp6,
                        q10: forecast?.kp_6h_q10,
                        q90: forecast?.kp_6h_q90,
                      },
                    ].map((h) => (
                      <div
                        key={h.label}
                        className="ops-inset rounded-xl p-3"
                      >
                        <div className="text-[10px] font-medium text-slate-400 uppercase">
                          {h.label}
                        </div>
                        <div className="mt-1 flex items-baseline justify-between">
                          <strong className="text-xl font-bold text-white tabular-nums">
                            {h.val.toFixed(2)}
                          </strong>
                          <span className="text-[10px] font-semibold text-emerald-300">
                            {getNoaaGCode(h.val).code}
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] text-slate-400 tabular-nums">
                          P10–90{" "}
                          {h.q10 != null && h.q90 != null
                            ? `${h.q10.toFixed(2)}–${h.q90.toFixed(2)}`
                            : "Calibrated"}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span>3h to 6h Trajectory</span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-200 tabular-nums">
                      {kpDelta > 0.25 ? (
                        <>
                          <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" />
                          Intensifying
                        </>
                      ) : kpDelta < -0.25 ? (
                        <>
                          <ArrowDownRight className="h-3.5 w-3.5 text-emerald-400" />
                          Subsided
                        </>
                      ) : (
                        <>
                          <Minus className="h-3.5 w-3.5 text-slate-400" />
                          Steady
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <div className="h-[300px] w-full">
                  <Magnetosphere3D
                    kp={peakKp}
                    flowSpeed={flowSpeed}
                    bz={bzGse}
                    pDyn={pDyn}
                  />
                </div>

                <KpComparisonChart
                  comparison={kpComparison}
                  telemetryTime={telemetry?.time}
                />
              </>
            )}

            {activeTab === "flare" && (
              <>
                <div className="ops-panel rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-[10px] tracking-wider text-amber-300 uppercase">
                        Solar Flare Engine · v4.0.1
                      </span>
                      <h2 className="mt-0.5 text-lg font-bold text-white">
                        {flare?.risk_level?.split("(")[0].trim() || "QUIET"} ·{" "}
                        {xrsBg}
                      </h2>
                    </div>
                    <span className="rounded-lg border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 text-xs font-bold text-amber-200 tabular-nums">
                      {fmtPct(flareProb, 1)}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <div className="ops-inset flex flex-col items-center rounded-xl p-3">
                      <span className="self-start text-[9px] font-semibold text-slate-400 uppercase">
                        24h M+ Risk
                      </span>
                      <div className="mt-1.5">
                        <SemiArcDial
                          value={flareProb * 100}
                          min={0}
                          max={100}
                          threshold={50}
                          tone={flareDialTone}
                          size="compact"
                          centerValue={fmtPct(flareProb, 1)}
                          centerUnit="M+ Gate 50%"
                          subBadge={flarePlainPhrase}
                        />
                      </div>
                    </div>
                    <div className="ops-inset flex flex-col items-center rounded-xl p-3">
                      <span className="self-start text-[9px] font-semibold text-slate-400 uppercase">
                        24h X-Class
                      </span>
                      <div className="mt-1.5">
                        <SemiArcDial
                          value={xProb * 100}
                          min={0}
                          max={100}
                          threshold={15}
                          tone={xProb >= 0.15 ? "rose" : "orange"}
                          size="compact"
                          centerValue={fmtPct(xProb, 1)}
                          centerUnit="X Gate 15%"
                          subBadge={xProb >= 0.15 ? "Elevated" : "Contained"}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="ops-inset mt-2.5 rounded-xl p-3">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-400 uppercase">
                        GOES X-Ray Floor
                      </span>
                      <span className="text-sky-300 tabular-nums">
                        SDO Vision {fmtPct(cnnProb, 1)}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-5 gap-1 text-center font-mono text-[10px] font-bold">
                      {goesClasses.map((cls) => {
                        const isCurr = goesLetter === cls;
                        return (
                          <div
                            key={cls}
                            className={`rounded-md py-1 transition ${
                              isCurr
                                ? cls === "X" || cls === "M"
                                  ? "bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/60"
                                  : "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/60"
                                : "bg-slate-900/90 text-slate-500"
                            }`}
                          >
                            {isCurr ? xrsBg : cls}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <SolarObservatory flare={flare} imgVersion={imgVersion} />
                <FlareEventsDrawer details={flareDetails} />
              </>
            )}

            {activeTab === "proton" && (
              <div className="ops-panel rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[10px] tracking-wider text-indigo-300 uppercase">
                      Radiation Engine · SEP v1.2
                    </span>
                    <h2 className="mt-0.5 text-lg font-bold text-white">
                      {sepLevel} · {sepCurrScale} Live
                    </h2>
                  </div>
                  <Radiation className="h-5 w-5 text-indigo-300" />
                </div>

                <div className="ops-inset mt-3 rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      GOES ≥10 MeV Proton Flux
                    </span>
                    <span className="font-mono text-[10px] text-indigo-300 tabular-nums">
                      24h Peak {sepPredScale} ({fmtPfu(peakPfu24h)} pfu)
                    </span>
                  </div>

                  <div className="mt-2 flex justify-center">
                    <SemiArcDial
                      value={liveLogPct}
                      min={0}
                      max={100}
                      threshold={40}
                      secondaryThreshold={80}
                      tone={sepDialTone}
                      size="hero"
                      centerValue={fmtPfu(p10Curr)}
                      centerUnit="pfu (Log)"
                      subBadge={`${sepCurrScale} Live`}
                      thresholdLabel="S1 at 10 pfu"
                    />
                  </div>

                  {/* 5-decade Log Meter (0.1 -> 10,000 pfu) */}
                  <div className="relative mt-3 h-2.5 w-full rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-amber-400 to-rose-500 transition-all duration-500"
                      style={{ width: `${clamp(liveLogPct, 4, 100)}%` }}
                    />
                    <span
                      className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-indigo-400 shadow"
                      style={{ left: `${clamp(peakLogPct, 4, 96)}%` }}
                      title={`24h peak ${fmtPfu(peakPfu24h)} pfu`}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-[9px] text-slate-500 tabular-nums">
                    <span>0.1</span>
                    <span>S1 (10)</span>
                    <span>S2 (100)</span>
                    <span>S3 (1k)</span>
                    <span>10k</span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="ops-inset flex flex-col items-center rounded-xl p-3">
                    <span className="self-start text-[10px] text-slate-400">
                      6h S1+ Odds
                    </span>
                    <div className="mt-1.5">
                      <SemiArcDial
                        value={s1Prob6h * 100}
                        min={0}
                        max={100}
                        threshold={40}
                        tone={s1Prob6h >= 0.4 ? "rose" : "indigo"}
                        size="compact"
                        centerValue={fmtPct(s1Prob6h, 1)}
                        centerUnit="6h Onset"
                      />
                    </div>
                  </div>
                  <div className="ops-inset flex flex-col items-center rounded-xl p-3">
                    <span className="self-start text-[10px] text-slate-400">
                      24h S1+ Odds
                    </span>
                    <div className="mt-1.5">
                      <SemiArcDial
                        value={s1Prob24h * 100}
                        min={0}
                        max={100}
                        threshold={40}
                        tone={s1Prob24h >= 0.4 ? "amber" : "indigo"}
                        size="compact"
                        centerValue={fmtPct(s1Prob24h, 1)}
                        centerUnit="24h Risk"
                      />
                    </div>
                  </div>
                </div>

                <div className="ops-inset mt-2.5 rounded-xl p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Parker Spiral Link</span>
                    <strong className="font-semibold text-sky-300 tabular-nums">
                      {parkerLabel} · {Math.round(westConn * 100)}%
                    </strong>
                  </div>
                  <div className="mt-2">
                    <LinearRangeBar
                      value={westConn * 100}
                      min={0}
                      max={100}
                      threshold={70}
                      tone="sky"
                      leftLabel="East"
                      rightLabel="Direct West"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "cme" && (
              <div className="space-y-3">
                {/* Summary Card */}
                <div className="ops-panel rounded-2xl p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] tracking-wider text-orange-300 uppercase">
                        CME Arrival Engine · CME v1.2
                      </span>
                      <h2 className="mt-0.5 text-lg font-bold text-white">
                        {cmeLevel} · {hasActiveCme ? cmeGScale : "Corridor Clear"}
                      </h2>
                    </div>
                    <span
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${getLevelPillClass(
                        cmeLevel
                      )}`}
                    >
                      DONKI {String(cme?.donki_feed_status || "OK").toUpperCase()}
                    </span>
                  </div>

                  <div className="mt-3 flex justify-center">
                    <SemiArcDial
                      value={maxImpactProb * 100}
                      min={0}
                      max={100}
                      threshold={40}
                      tone={cmeDialTone}
                      size="hero"
                      centerValue={`${Math.round(maxImpactProb * 100)}%`}
                      centerUnit="Peak Hit Odds"
                      subBadge={
                        hasActiveCme
                          ? `Next ${fmtCountdown(cme?.next_arrival_hours)}`
                          : "Corridor Clear"
                      }
                      thresholdLabel="Watch at 40%"
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="ops-inset rounded-xl py-2">
                      <div className="text-base font-bold text-white tabular-nums">
                        {active7d}
                      </div>
                      <div className="text-[9px] text-slate-400">7d Tracked</div>
                    </div>
                    <div className="ops-inset rounded-xl py-2">
                      <div className="text-base font-bold text-orange-300 tabular-nums">
                        {earthDirected}
                      </div>
                      <div className="text-[9px] text-slate-400">Earth-Bound</div>
                    </div>
                    <div className="ops-inset rounded-xl py-2">
                      <div className="text-base font-bold text-sky-300 tabular-nums">
                        {inTransit}
                      </div>
                      <div className="text-[9px] text-slate-400">In Flight</div>
                    </div>
                  </div>

                  <div className="ops-inset mt-3 rounded-xl p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">24–72h Storm Severity</span>
                      <strong className="font-bold text-white tabular-nums">
                        {cmeSeverityLabel}
                      </strong>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-3 border-t border-white/10 pt-2.5">
                      <div>
                        <div className="mb-1 flex justify-between text-[10px] text-slate-400 tabular-nums">
                          <span>72h G1+</span>
                          <span className="font-semibold text-amber-300">
                            {fmtPct(maxG1Prob, 1)}
                          </span>
                        </div>
                        <LinearRangeBar
                          value={maxG1Prob * 100}
                          min={0}
                          max={100}
                          threshold={40}
                          tone="amber"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-[10px] text-slate-400 tabular-nums">
                          <span>72h G2+</span>
                          <span className="font-semibold text-orange-300">
                            {fmtPct(maxG2Prob, 1)}
                          </span>
                        </div>
                        <LinearRangeBar
                          value={maxG2Prob * 100}
                          min={0}
                          max={100}
                          threshold={30}
                          tone="orange"
                        />
                      </div>
                    </div>

                    {hasActiveCme && nextCmeEvent ? (
                      <div className="mt-2.5 border-t border-white/10 pt-2.5 text-xs">
                        <div className="flex items-baseline justify-between">
                          <span className="text-slate-400">Next Shock ETA</span>
                          <span className="font-bold text-cyan-300 tabular-nums">
                            {fmtCountdown(cme?.next_arrival_hours)} ·{" "}
                            {fmtUtcCompact(cme?.next_arrival_utc)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between text-[10px] text-slate-400 tabular-nums">
                          <span>P10 {fmtUtcCompact(cme?.next_arrival_q10_utc)}</span>
                          <span>P90 {fmtUtcCompact(cme?.next_arrival_q90_utc)}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 border-t border-white/10 pt-2 text-[11px] text-slate-400">
                        No Earth-bound CMEs in flight right now.
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile Card-Based CME Watchlist */}
                {sortedCmes.length > 0 && (
                  <div className="ops-panel rounded-2xl p-3.5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        Recent CME Watchlist ({sortedCmes.length})
                      </span>
                      <div
                        className="ops-inset inline-flex rounded-lg p-0.5 text-[10px] font-semibold"
                        role="group"
                        aria-label="CME sort order"
                      >
                        <button
                          type="button"
                          onClick={() => setSortMode("risk")}
                          className={`rounded-md px-2 py-1 ${
                            sortMode === "risk"
                              ? "bg-slate-800 text-white"
                              : "text-slate-400"
                          }`}
                        >
                          Highest Risk
                        </button>
                        <button
                          type="button"
                          onClick={() => setSortMode("recent")}
                          className={`rounded-md px-2 py-1 ${
                            sortMode === "recent"
                              ? "bg-slate-800 text-white"
                              : "text-slate-400"
                          }`}
                        >
                          Most Recent
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {visibleCmes.map((ev) => {
                        const imp = clamp(safeNum(ev.impact_probability, 0), 0, 1);
                        const badge = getEventStatusBadge(ev);
                        const overtake = Boolean(ev.will_overtake) && imp >= 0.15;

                        return (
                          <div
                            key={ev.cme_id}
                            className="ops-inset rounded-xl p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-semibold text-slate-200 tabular-nums">
                                {fmtUtcCompact(ev.start_time)}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {overtake && (
                                  <span className="inline-flex items-center gap-1 rounded border border-rose-500/45 bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-rose-300">
                                    <Layers className="h-2.5 w-2.5" />
                                    Overtake
                                  </span>
                                )}
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${badge.cls}`}
                                >
                                  {badge.label}
                                </span>
                              </div>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-300 tabular-nums">
                              <span>
                                <strong className="text-white">
                                  {Math.round(safeNum(ev.speed, 0))}
                                </strong>{" "}
                                km/s
                              </span>
                              <span>
                                {Math.round(safeNum(ev.half_angle, 0))}&deg;{" "}
                                {ev.is_halo ? "Halo" : "Cone"}
                              </span>
                              {ev.parent_flare_class && (
                                <span className="inline-flex items-center gap-1 text-amber-300">
                                  <Flame className="h-3 w-3" />
                                  {ev.parent_flare_class}
                                </span>
                              )}
                            </div>

                            <div className="mt-2.5">
                              <LinearRangeBar
                                value={imp * 100}
                                min={0}
                                max={100}
                                threshold={40}
                                tone={
                                  imp >= 0.6
                                    ? "rose"
                                    : imp >= 0.25
                                      ? "orange"
                                      : "emerald"
                                }
                              />
                            </div>

                            <div className="mt-2 grid grid-cols-3 items-center gap-2 border-t border-white/10 pt-2 text-[11px] tabular-nums">
                              <div>
                                <div className="text-[9px] text-slate-500 uppercase">
                                  Hit Odds
                                </div>
                                <div className="font-semibold text-white">
                                  {fmtPct(imp, 1)}
                                </div>
                              </div>
                              <div>
                                <div className="text-[9px] text-slate-500 uppercase">
                                  Arrival ETA
                                </div>
                                <div
                                  className={
                                    badge.isOffAxis
                                      ? "text-slate-500"
                                      : "font-semibold text-sky-300"
                                  }
                                >
                                  {badge.isOffAxis
                                    ? "Miss likely"
                                    : fmtCountdown(ev.hours_to_arrival)}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-[9px] text-slate-500 uppercase">
                                  Peak Kp
                                </div>
                                <div
                                  className={
                                    badge.isOffAxis
                                      ? "text-slate-500"
                                      : "font-semibold text-emerald-300"
                                  }
                                >
                                  {badge.isOffAxis
                                    ? "—"
                                    : `${safeNum(ev.predicted_peak_kp, 0).toFixed(1)} · ${ev.predicted_g_scale}`}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {sortedCmes.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCmes((v) => !v)}
                        className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-white/10 bg-slate-950/70 py-2 text-[11px] font-semibold text-slate-300"
                      >
                        {showAllCmes ? (
                          <>
                            <span>Collapse list</span>
                            <ChevronUp className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            <span>Show all {sortedCmes.length} CMEs</span>
                            <ChevronDown className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <SiteFooter compact />
    </div>
  );
}
