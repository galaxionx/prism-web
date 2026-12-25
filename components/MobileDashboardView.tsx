"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  Compass,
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
  ConformalKpMeter,
  DialTone,
  GoesClassLadder,
  LinearRangeBar,
  ParkerSpiralArcBar,
  ProtonLogMeter,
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
import {
  getKpQuantile,
  getKpTailProb,
  getPeakPredictedKp,
  resolveKpVersionLabel,
} from "@/lib/api";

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
  kpModelVersion?: string | null;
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

function fmtUtcFull(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const mon = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${mon} ${day} · ${hh}:${mm} UTC`;
}

function fmtUtcComma(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const mon = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${mon} ${day}, ${hh}:${mm}Z`;
}

function fmtDateOnlyUtc(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const mon = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${mon} ${day}`;
}

function getSpeedCue(speed: number): string {
  if (speed >= 1000) return "Fast";
  if (speed >= 500) return "Moderate";
  return "Slow";
}

function getGImpactLabel(gScale: string): string {
  switch (String(gScale || "G0").toUpperCase()) {
    case "G5":
      return "Extreme Storm (G5)";
    case "G4":
      return "Severe Storm (G4)";
    case "G3":
      return "Strong Storm (G3)";
    case "G2":
      return "Moderate Storm (G2)";
    case "G1":
      return "Minor Storm (G1)";
    default:
      return "Quiet (G0)";
  }
}

function fmtCountdown(hrs: number | null | undefined): string {
  if (hrs == null || !Number.isFinite(hrs)) return "—";
  const r = Number(hrs.toFixed(1));
  if (Math.abs(r) < 0.05) return "Arrived";
  if (r > 0) return `T-${r.toFixed(1)}h`;
  return r >= -6 ? "Arrived" : "Passed";
}

function isMobileEventWindowOpen(ev: CmeEvent): boolean {
  const raw = String(ev.status || "").toUpperCase();
  if (raw === "WINDOW OPEN" || ev.arrival_window_open === true) return true;
  if (raw === "PASSED" || raw === "OFF_TARGET" || raw === "OFF-AXIS") return false;
  const imp = clamp(safeNum(ev.impact_probability, 0), 0, 1);
  if (imp < 0.2) return false;
  const hrs = safeNum(ev.hours_to_arrival, -999);
  const tailHrs = Math.max(0, safeNum(ev.eta_q90_hrs, 0) - safeNum(ev.eta_used_hrs, 0));
  return hrs <= 0 && hrs + tailHrs >= 0;
}

function isMobileEventActive(ev: CmeEvent): boolean {
  const raw = String(ev.status || "").toUpperCase();
  if (raw === "WINDOW OPEN" || raw === "IN TRANSIT" || raw === "IN_TRANSIT" || raw === "IMMINENT") {
    return true;
  }
  if (ev.in_transit === true || ev.arrival_window_open === true) return true;
  if (raw === "PASSED" || raw === "OFF_TARGET" || raw === "OFF-AXIS") return false;
  const imp = clamp(safeNum(ev.impact_probability, 0), 0, 1);
  const hrs = safeNum(ev.hours_to_arrival, -999);
  return imp >= 0.2 && (hrs > 0 || isMobileEventWindowOpen(ev));
}

function getEventStatusBadge(ev: CmeEvent): {
  label: string;
  cls: string;
  isOffAxis: boolean;
} {
  const prob = clamp(safeNum(ev.impact_probability, 0), 0, 1);
  const hrs = safeNum(ev.hours_to_arrival, 0);
  const raw = String(ev.status || "").toUpperCase();

  if (isMobileEventWindowOpen(ev)) {
    return {
      label: "WINDOW OPEN",
      cls: "border-cyan-400/50 bg-cyan-500/15 text-cyan-200",
      isOffAxis: false,
    };
  }
  if (raw === "PASSED" || (prob >= 0.2 && (raw === "ARRIVED" || hrs <= 0))) {
    return {
      label: "PASSED",
      cls: "border-white/[0.12] bg-white/[0.06] text-slate-400",
      isOffAxis: prob < 0.1,
    };
  }
  if (prob >= 0.4 && hrs > 0) {
    return {
      label: "IN TRANSIT",
      cls: "border-rose-500/45 bg-rose-500/15 text-rose-300",
      isOffAxis: false,
    };
  }
  if (raw === "IN TRANSIT" || raw === "IN_TRANSIT" || (prob >= 0.2 && hrs > 0)) {
    return {
      label: "IN TRANSIT",
      cls: "border-orange-500/45 bg-orange-500/15 text-orange-300",
      isOffAxis: false,
    };
  }
  if (hrs <= 0 && prob >= 0.1) {
    return {
      label: "PASSED",
      cls: "border-white/[0.12] bg-white/[0.06] text-slate-400",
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
    cls: "border-white/[0.10] bg-[#111318] text-slate-400",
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
  kpModelVersion,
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
  const [showCmeDetails, setShowCmeDetails] = useState(false);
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
  const hasKp1h = forecast?.kp_1h != null && Number.isFinite(Number(forecast.kp_1h));
  const kp1 = hasKp1h ? safeNum(forecast?.kp_1h, 0) : null;
  const kp3 = safeNum(forecast?.kp_3h, 0);
  const kp6 = safeNum(forecast?.kp_6h, 0);
  const peakKpInfo = getPeakPredictedKp(forecast);
  const peakKp = peakKpInfo.value;
  const gScale = getNoaaGCode(peakKp);
  const kpDelta = kp6 - kp3;
  const kpVersionLabel = resolveKpVersionLabel(kpModelVersion, forecast);

  const g1Prob6h =
    forecast?.max_g1_prob_6h != null && Number.isFinite(Number(forecast.max_g1_prob_6h))
      ? clamp(Number(forecast.max_g1_prob_6h), 0, 1)
      : (() => {
          const vals = [1, 3, 6]
            .map((h) => getKpTailProb(forecast, h as 1 | 3 | 6, "g1"))
            .filter((v): v is number => v != null);
          return vals.length ? clamp(Math.max(...vals), 0, 1) : null;
        })();
  const g2Prob6h =
    forecast?.max_g2_prob_6h != null && Number.isFinite(Number(forecast.max_g2_prob_6h))
      ? clamp(Number(forecast.max_g2_prob_6h), 0, 1)
      : (() => {
          const vals = [1, 3, 6]
            .map((h) => getKpTailProb(forecast, h as 1 | 3 | 6, "g2"))
            .filter((v): v is number => v != null);
          return vals.length ? clamp(Math.max(...vals), 0, 1) : null;
        })();
  const g3Prob6h =
    forecast?.max_g3_prob_6h != null && Number.isFinite(Number(forecast.max_g3_prob_6h))
      ? clamp(Number(forecast.max_g3_prob_6h), 0, 1)
      : (() => {
          const vals = [1, 3, 6]
            .map((h) => getKpTailProb(forecast, h as 1 | 3 | 6, "g3"))
            .filter((v): v is number => v != null);
          return vals.length ? clamp(Math.max(...vals), 0, 1) : null;
        })();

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

  const flowSpeed = safeNum(telemetry?.flow_speed, 390);
  const bzGse = safeNum(telemetry?.bz_gse, -1.0);
  const pDyn = safeNum(telemetry?.p_dyn, 1.0);
  const bt = safeNum(telemetry?.bt, 5.0);
  const protonDensity = telemetry?.proton_density;
  const transitMinutes = Math.round(1_500_000 / Math.max(250, flowSpeed) / 60);

  const rawCmeLevel = String(cme?.alert_level || "LOW").toUpperCase();
  const active7d = Math.max(0, Math.round(safeNum(cme?.active_cme_count_7d, 0)));
  const earthDirected = Math.max(
    0,
    Math.round(safeNum(cme?.earth_directed_count, 0))
  );
  const maxG1Prob = clamp(safeNum(cme?.max_g1_prob_72h, 0), 0, 1);
  const maxG2Prob = clamp(safeNum(cme?.max_g2_prob_72h, 0), 0, 1);
  const maxKp72h = clamp(safeNum(cme?.max_predicted_kp_72h, 0), 0, 9);
  const cmeGScale = String(cme?.max_predicted_g_scale || "G0");

  const cmeEvents = useMemo(
    () => (Array.isArray(cme?.events) ? cme.events : []),
    [cme]
  );

  // Active corridor events strictly include IN TRANSIT and P10-P90 WINDOW OPEN events
  const activeCorridorCmes = useMemo(
    () => cmeEvents.filter(isMobileEventActive),
    [cmeEvents]
  );
  const inTransit =
    activeCorridorCmes.length > 0
      ? Math.max(Math.round(safeNum(cme?.in_transit_count, 0)), activeCorridorCmes.length)
      : Math.max(0, Math.round(safeNum(cme?.in_transit_count, 0)));
  const hasActiveCme =
    activeCorridorCmes.length > 0 || (inTransit > 0 && Boolean(cme?.next_arrival_utc));
  const activeImpactProb =
    cme?.active_max_impact_probability != null
      ? clamp(safeNum(cme.active_max_impact_probability, 0), 0, 1)
      : activeCorridorCmes.length > 0
        ? Math.max(
            ...activeCorridorCmes.map((ev) =>
              clamp(safeNum(ev.impact_probability, 0), 0, 1)
            )
          )
        : 0;
  const activeG1Prob = hasActiveCme ? maxG1Prob : 0;
  const activeG2Prob = hasActiveCme ? maxG2Prob : 0;
  const nextActiveCme =
    (cme?.next_arrival_cme_id
      ? activeCorridorCmes.find((e) => e.cme_id === cme.next_arrival_cme_id)
      : null) ||
    [...activeCorridorCmes].sort(
      (a, b) => safeNum(a.hours_to_arrival, 0) - safeNum(b.hours_to_arrival, 0)
    )[0] ||
    null;
  const nextIsWindowOpen = nextActiveCme ? isMobileEventWindowOpen(nextActiveCme) : false;
  const windowOpenCount = Math.max(
    Math.round(safeNum(cme?.arrival_window_open_count, 0)),
    activeCorridorCmes.filter(isMobileEventWindowOpen).length
  );

  // Never escalate CME posture to WATCH from a passed historical CME or weak G0 glancing window
  const cmeLevel = hasActiveCme ? rawCmeLevel : "LOW";

  const nextEtaIso = nextActiveCme?.predicted_arrival_utc ?? cme?.next_arrival_utc ?? null;
  const nextQ10Iso = nextActiveCme?.arrival_q10_utc ?? cme?.next_arrival_q10_utc ?? null;
  const nextQ90Iso = nextActiveCme?.arrival_q90_utc ?? cme?.next_arrival_q90_utc ?? null;
  const nextEtaHrs = nextActiveCme?.hours_to_arrival ?? cme?.next_arrival_hours ?? null;
  const nextEtaUtcFull = fmtUtcFull(nextEtaIso);
  const nextLaunchComma = fmtUtcComma(nextActiveCme?.start_time);
  const nextQ10Comma = fmtUtcComma(nextQ10Iso);
  const nextQ90Comma = fmtUtcComma(nextQ90Iso);
  const nextQ90UtcFull = fmtUtcFull(nextQ90Iso);
  const nextSpeed = safeNum(nextActiveCme?.speed, 0);

  const cmeHeadlineInfo = !hasActiveCme
    ? {
        headline: "Corridor Clear",
        pill: "All Clear",
        pillCls: "border-emerald-500/35 bg-emerald-500/12 text-emerald-300",
        takeaway:
          "No Earth-directed solar eruptions are currently in flight toward Earth.",
      }
    : cmeLevel === "SEVERE"
      ? {
          headline: "Strong CME Impact Ahead",
          pill: "Storm Alert",
          pillCls: "border-rose-500/45 bg-rose-500/15 text-rose-300",
          takeaway:
            "A fast Earth-bound eruption is approaching with elevated geomagnetic storm odds.",
        }
      : cmeLevel === "WATCH" || cmeLevel === "WARNING"
        ? {
            headline: "Solar Cloud Heading to Earth",
            pill: "Storm Watch",
            pillCls: "border-amber-500/45 bg-amber-500/15 text-amber-300",
            takeaway:
              "An Earth-bound eruption is approaching with elevated geomagnetic storm odds.",
          }
        : nextIsWindowOpen
          ? {
              headline: "Weak Glancing Arrival",
              pill: "Passing Now",
              pillCls: "border-sky-400/45 bg-sky-500/15 text-sky-300",
              takeaway: `${nextSpeed >= 500 ? "A glancing solar cloud" : "A slow solar cloud"} is passing Earth's window through ${nextQ90UtcFull}, too weak to trigger a storm.`,
            }
          : {
              headline: "Glancing Cloud Incoming",
              pill: "In Transit",
              pillCls: "border-sky-400/45 bg-sky-500/15 text-sky-300",
              takeaway: `A glancing solar cloud is approaching Earth (expected ${nextEtaUtcFull}), below storm levels.`,
            };

  const etaMs = nextEtaIso ? Date.parse(nextEtaIso) : Number.NaN;
  const q10Ms = nextQ10Iso ? Date.parse(nextQ10Iso) : Number.NaN;
  const q90Ms = nextQ90Iso ? Date.parse(nextQ90Iso) : Number.NaN;
  const snapMs = cme?.timestamp ? Date.parse(cme.timestamp) : Number.NaN;
  const refNowMs =
    Number.isFinite(etaMs) && nextEtaHrs != null && Number.isFinite(nextEtaHrs)
      ? etaMs - nextEtaHrs * 3_600_000
      : Number.isFinite(snapMs)
        ? snapMs
        : etaMs;

  // Proportional Earliest -> Expected -> Closes offsets for WINDOW OPEN
  const hasWindowBounds =
    Number.isFinite(q10Ms) && Number.isFinite(q90Ms) && q90Ms > q10Ms;
  const windowEtaPct =
    hasWindowBounds && Number.isFinite(etaMs)
      ? clamp(((etaMs - q10Ms) / (q90Ms - q10Ms)) * 100, 12, 88)
      : 50;
  const windowNowPct =
    hasWindowBounds && Number.isFinite(refNowMs)
      ? clamp(((refNowMs - q10Ms) / (q90Ms - q10Ms)) * 100, 3, 97)
      : windowEtaPct;

  // True launch -> ETA transit progress for IN TRANSIT
  const launchMs = nextActiveCme?.start_time
    ? Date.parse(nextActiveCme.start_time)
    : Number.NaN;
  const etaUsedHrs = safeNum(nextActiveCme?.eta_used_hrs, 0);
  const transitPct = !hasActiveCme
    ? 0
    : Number.isFinite(launchMs) && Number.isFinite(etaMs) && etaMs > launchMs
      ? clamp(((refNowMs - launchMs) / (etaMs - launchMs)) * 100, 4, 96)
      : etaUsedHrs > 0 && nextEtaHrs != null
        ? clamp(((etaUsedHrs - nextEtaHrs) / etaUsedHrs) * 100, 4, 96)
        : 20;

  const stormChancePct = Math.round(activeG1Prob * 100);
  const stormChanceCls =
    stormChancePct >= 50
      ? "text-rose-300"
      : stormChancePct >= 20
        ? "text-amber-300"
        : "text-emerald-300";
  const stormChanceSub =
    stormChancePct >= 50
      ? "High storm odds"
      : stormChancePct >= 20
        ? "Elevated odds"
        : "Low storm odds";
  const cmeImpactHeadline =
    !hasActiveCme || maxKp72h <= 0 ? "None" : getGImpactLabel(cmeGScale);
  const cmeImpactSub =
    !hasActiveCme || maxKp72h <= 0
      ? "No impact expected"
      : `Est. peak Kp ${maxKp72h.toFixed(1)}`;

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
      const aAct = isMobileEventActive(a) ? 1 : 0;
      const bAct = isMobileEventActive(b) ? 1 : 0;
      if (bAct !== aAct) return bAct - aAct;
      const aImp = clamp(safeNum(a.impact_probability, 0), 0, 1);
      const bImp = clamp(safeNum(b.impact_probability, 0), 0, 1);
      if (Math.abs(bImp - aImp) > 1e-6) return bImp - aImp;
      return new Date(b.start_time).getTime() - new Date(a.start_time).getTime();
    });
    return copy;
  }, [cmeEvents, sortMode]);

  const topCmes = sortedCmes.slice(0, 4);
  const extraCmes = sortedCmes.slice(4);

  const renderEruptionRow = (ev: CmeEvent) => {
    const imp = clamp(safeNum(ev.impact_probability, 0), 0, 1);
    const evSpeed = Math.round(safeNum(ev.speed, 0));
    const evPeakKp = safeNum(ev.predicted_peak_kp, 0);
    const badge = getEventStatusBadge(ev);
    const overtake = Boolean(ev.will_overtake) && imp >= 0.15;
    const isEarthDirected = imp >= 0.2;
    const isEventActive =
      badge.label === "WINDOW OPEN" || badge.label === "IN TRANSIT";

    const plainPill =
      badge.label === "WINDOW OPEN"
        ? {
            text: "Passing Now",
            cls: "border-sky-400/45 bg-sky-500/15 text-sky-300",
          }
        : badge.label === "IN TRANSIT"
          ? {
              text: "Heading to Earth",
              cls:
                evPeakKp >= 4.5 || imp >= 0.7
                  ? "border-rose-500/45 bg-rose-500/15 text-rose-300"
                  : "border-amber-400/45 bg-amber-500/15 text-amber-300",
            }
          : badge.label === "PASSED"
            ? {
                text: "Passed",
                cls: "border-white/[0.12] bg-white/[0.06] text-slate-400",
              }
            : {
                text: "Will Miss Earth",
                cls: "border-white/[0.09] bg-[#111318] text-slate-400",
              };

    const accentBarCls =
      evPeakKp >= 4.5 || imp >= 0.7
        ? "bg-rose-400"
        : badge.label === "IN TRANSIT"
          ? "bg-amber-400"
          : "bg-sky-400";

    return (
      <div key={ev.cme_id} className="py-3 first:pt-3 last:pb-1">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 text-[13px] tabular-nums">
            <strong className="font-semibold text-white">
              {fmtDateOnlyUtc(ev.start_time)} · {evSpeed} km/s
            </strong>
            <span className="ml-1.5 text-[11px] font-medium text-slate-400">
              {getSpeedCue(evSpeed)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {overtake && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/45 bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-rose-300">
                <Layers className="h-2.5 w-2.5" />
                Overtake
              </span>
            )}
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${plainPill.cls}`}
            >
              {plainPill.text}
            </span>
          </div>
        </div>

        {isEarthDirected ? (
          <div className="mt-1.5">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-slate-300 tabular-nums">
              <span className="font-medium text-white">
                {Math.round(imp * 100)}% hit chance
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">
                {badge.label === "PASSED"
                  ? "Passed Earth"
                  : badge.label === "IN TRANSIT"
                    ? `${fmtCountdown(ev.hours_to_arrival)} (${fmtUtcComma(ev.predicted_arrival_utc)})`
                    : `Expected ${fmtUtcComma(ev.predicted_arrival_utc)}`}
              </span>
              <span className="text-slate-600">·</span>
              <span
                className={
                  evPeakKp >= 5
                    ? "font-semibold text-amber-300"
                    : "font-semibold text-emerald-300"
                }
              >
                {ev.predicted_g_scale} (Kp {evPeakKp.toFixed(1)})
              </span>
            </div>

            {isEventActive && (
              <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-[#1B1F27]">
                <div
                  style={{
                    width: `${Math.round(clamp(imp * 100, 8, 100))}%`,
                  }}
                  className={`h-full rounded-full ${accentBarCls}`}
                />
              </div>
            )}
          </div>
        ) : (
          <p className="mt-1 text-[11.5px] text-slate-400 tabular-nums">
            {Math.round(imp * 100)}% chance · Expected to miss Earth
          </p>
        )}
      </div>
    );
  };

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
      ? "G4–G5"
      : peakKp >= 7
        ? "G3 Strong"
        : peakKp >= 6
          ? "G2 Mod"
          : peakKp >= 5
            ? "G1 Minor"
            : peakKp >= 4
              ? "Unsettled"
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

  const cmePlainPhrase = !hasActiveCme
    ? "Corridor Clear"
    : nextIsWindowOpen
      ? "Window Open"
      : `ETA ${fmtCountdown(nextActiveCme?.hours_to_arrival ?? cme?.next_arrival_hours)}`;

  const geoDialTone: DialTone =
    peakKp >= 7 || fusedLevel === "SEVERE"
      ? "rose"
      : peakKp >= 6
        ? "orange"
        : peakKp >= 5 || fusedLevel === "WATCH"
          ? "amber"
          : "emerald";

  const cmeDialTone: DialTone = !hasActiveCme
    ? "emerald"
    : cmeLevel === "SEVERE"
      ? "rose"
      : cmeLevel === "WARNING"
        ? "orange"
        : cmeLevel === "WATCH"
          ? "amber"
          : nextIsWindowOpen
            ? "sky"
            : "emerald";

  // Suppress stale backend CME Watch toast when corridor is clear (0 in flight)
  const effectiveToast =
    visibleToast &&
    !hasActiveCme &&
    /cme/i.test(`${visibleToast.title} ${visibleToast.message}`)
      ? null
      : visibleToast;

  return (
    <div className="min-h-screen bg-[#050608] pb-24 text-slate-100">
      {/* 1. Slim Single-Row Mobile Console Header (52px) */}
      <header className="sticky top-0 z-30 -mx-4 flex h-[52px] items-center justify-between gap-2 border-b border-white/[0.08] bg-[#050608]/92 px-3.5 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/" className="flex shrink-0 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/prism-logo.png"
              alt="PRISM"
              className="h-7 w-auto object-contain"
            />
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#111318] px-2 py-0.5 text-[10px] font-medium text-slate-300">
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
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition-all duration-200 active:scale-[0.97] ${
                    active
                      ? "bg-white/[0.08] text-white ring-1 ring-white/[0.14]"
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
            className="ops-inset inline-flex h-8 w-8 items-center justify-center rounded-lg text-sky-300 transition-all duration-200 hover:text-white active:scale-[0.97] disabled:opacity-50"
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
                  className="min-w-0 flex-1 rounded-lg border border-white/[0.12] bg-[#111318] px-2.5 py-1 text-[11px] text-white focus:border-amber-400 focus:outline-none"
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

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* 2. Unified Plain-English Verdict Banner + Simplified 2x2 Engine Matrix */}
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
            {(effectiveToast || scenarioMode !== "live") && (
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-[10px]">
                {effectiveToast ? (
                  <span className="inline-flex min-w-0 flex-1 items-center gap-1.5 text-amber-100">
                    <Bell className="h-3 w-3 shrink-0 text-amber-300" />
                    <strong className="truncate">{effectiveToast.title}</strong>
                    <button
                      type="button"
                      onClick={onDismissToast}
                      aria-label="Dismiss alert"
                      className="shrink-0 p-0.5 text-amber-200/80 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-sky-200 uppercase">
                    <Sparkles className="h-3 w-3 shrink-0 text-sky-300" />
                    <span>
                      {scenarioMode === "severe"
                        ? "Severe Sim · G4 · R3 · S3 · CME"
                        : "Watch Sim · G2 · R1 · S1 · CME"}
                    </span>
                  </span>
                )}

                {scenarioMode !== "live" && (
                  <button
                    type="button"
                    onClick={() => onChangeScenarioMode("live")}
                    className="shrink-0 rounded-md border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 text-[10px] font-semibold text-white"
                  >
                    Return Live
                  </button>
                )}
              </div>
            )}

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
            {/* Tile 1: Geomagnetic (Peak Predicted Kp in Next 6h) */}
            <button
              type="button"
              onClick={() => selectEngineTab("storm")}
              className={`ops-panel flex h-full flex-col items-center justify-between rounded-2xl p-3 text-left transition-all duration-200 active:scale-[0.985] ${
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
              <div className="mt-1">
                <SemiArcDial
                  value={peakKp}
                  min={0}
                  max={9}
                  threshold={5}
                  minLabel="0"
                  maxLabel="9"
                  gateLabel="G1"
                  tone={geoDialTone}
                  size="compact"
                  centerValue={peakKp.toFixed(1)}
                  centerUnit="PEAK KP · 6H"
                  ariaLabel={`Peak predicted Kp in next 6 hours: ${peakKp.toFixed(1)}, ${geoPlainPhrase}`}
                />
              </div>
              <div className="mt-1 flex w-full items-center justify-between gap-1 text-[9.5px] tabular-nums">
                <span className="whitespace-nowrap text-slate-400">
                  Peak in next 6h
                </span>
                <span
                  className={`shrink-0 whitespace-nowrap font-medium ${
                    peakKp >= 7
                      ? "text-rose-300"
                      : peakKp >= 6
                        ? "text-orange-300"
                        : peakKp >= 5
                          ? "text-amber-300"
                          : "text-emerald-300/90"
                  }`}
                >
                  {geoPlainPhrase}
                </span>
              </div>
            </button>

            {/* Tile 2: Solar Flare v4.0.1 (5-Step GOES Ladder + Bold 24h M+ Risk) */}
            <button
              type="button"
              onClick={() => selectEngineTab("flare")}
              className={`ops-panel flex h-full flex-col justify-between rounded-2xl p-3 text-left transition-all duration-200 active:scale-[0.985] ${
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

              <div className="my-2">
                <GoesClassLadder xrsClass={xrsBg} compact />
              </div>

              <div className="w-full tabular-nums">
                <div className="text-[19px] leading-none font-bold text-white">
                  {fmtPct(flareProb, 1)}
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">24h M+ Risk</span>
                  <span
                    className={`font-medium ${
                      flareProb >= 0.5
                        ? "text-rose-300"
                        : "text-amber-300/90"
                    }`}
                  >
                    {flarePlainPhrase}
                  </span>
                </div>
              </div>
            </button>

            {/* Tile 3: Radiation SEP v1.2 (5-Decade Log Proton Bar + S1 Gate) */}
            <button
              type="button"
              onClick={() => selectEngineTab("proton")}
              className={`ops-panel flex h-full flex-col justify-between rounded-2xl p-3 text-left transition-all duration-200 active:scale-[0.985] ${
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

              <div className="my-2">
                <ProtonLogMeter currentPfu={p10Curr} compact />
              </div>

              <div className="w-full tabular-nums">
                <div className="text-[19px] leading-none font-bold text-white">
                  {fmtPfu(p10Curr)} pfu
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">Log 0.1–10k</span>
                  <span
                    className={`font-medium ${
                      p10Curr >= 100
                        ? "text-rose-300"
                        : p10Curr >= 10
                          ? "text-amber-300"
                          : "text-indigo-300/90"
                    }`}
                  >
                    {radiationPlainPhrase}
                  </span>
                </div>
              </div>
            </button>

            {/* Tile 4: CME Arrival v1.2 (Calibrated Dial 0-100%, Watch tick 40%) */}
            <button
              type="button"
              onClick={() => selectEngineTab("cme")}
              className={`ops-panel flex h-full flex-col items-center justify-between rounded-2xl p-3 text-left transition-all duration-200 active:scale-[0.985] ${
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
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                    hasActiveCme && nextIsWindowOpen && cmeLevel === "LOW"
                      ? "border-sky-400/45 bg-sky-500/15 text-sky-300"
                      : getLevelPillClass(cmeLevel)
                  }`}
                >
                  {hasActiveCme ? (nextIsWindowOpen ? "Window" : cmeGScale) : "Clear"}
                </span>
              </div>
              <div className="mt-1">
                <SemiArcDial
                  value={activeImpactProb * 100}
                  min={0}
                  max={100}
                  threshold={40}
                  minLabel="0%"
                  maxLabel="100%"
                  gateLabel="40%"
                  tone={cmeDialTone}
                  size="compact"
                  centerValue={`${Math.round(activeImpactProb * 100)}%`}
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
                  className={`rounded-lg py-2 text-[11px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                    active
                      ? "bg-white/[0.08] text-white ring-1 ring-white/[0.14] shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* 4. Focused Engine Content Area */}
          <div key={activeTab} className="prism-panel-enter mt-3 space-y-3">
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
                    className="mt-3 flex w-full items-center justify-between border-t border-white/[0.08] pt-2.5 text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-200 active:opacity-80"
                  >
                    <span>
                      {showL1Details
                        ? "Hide L1 physics details"
                        : "Show L1 physics details"}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        showL1Details ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <div
                    className="prism-accordion"
                    data-open={showL1Details}
                    aria-hidden={!showL1Details}
                  >
                    <div>
                      <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-2.5 text-center text-[11px] tabular-nums">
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
                    </div>
                  </div>
                </div>

                <KpComparisonChart
                  comparison={kpComparison}
                  telemetryTime={telemetry?.time}
                  kpVersion={kpVersionLabel}
                />
              </>
            )}

            {activeTab === "storm" && (
              <>
                <div className="ops-panel rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] tracking-wider text-emerald-300 uppercase">
                        Geomagnetic Engine · {kpVersionLabel}
                      </span>
                      <h2 className="mt-0.5 text-lg font-bold text-white">
                        {fusedLevel} · {gScale.code} {gScale.label}
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-300 tabular-nums">
                      Peak {peakKp.toFixed(2)}
                    </span>
                  </div>

                  {/* Multi-Horizon Conformal Range Meters (+1h Hp60, +3h Kp, +6h Kp) */}
                  <div className="mt-3 space-y-2.5">
                    {kp1 != null && (
                      <ConformalKpMeter
                        label="+1h Hp60"
                        kp={kp1}
                        q10={getKpQuantile(forecast, 1, "10")}
                        q75={getKpQuantile(forecast, 1, "75")}
                        q90={getKpQuantile(forecast, 1, "90")}
                        gCode={getNoaaGCode(kp1).code}
                        isPeak={peakKpInfo.horizonHours === 1}
                      />
                    )}
                    <ConformalKpMeter
                      label="+3h Kp"
                      kp={kp3}
                      q10={getKpQuantile(forecast, 3, "10")}
                      q75={getKpQuantile(forecast, 3, "75")}
                      q90={getKpQuantile(forecast, 3, "90")}
                      gCode={getNoaaGCode(kp3).code}
                      isPeak={peakKpInfo.horizonHours === 3}
                    />
                    <ConformalKpMeter
                      label="+6h Kp"
                      kp={kp6}
                      q10={getKpQuantile(forecast, 6, "10")}
                      q75={getKpQuantile(forecast, 6, "75")}
                      q90={getKpQuantile(forecast, 6, "90")}
                      gCode={getNoaaGCode(kp6).code}
                      isPeak={peakKpInfo.horizonHours === 6}
                    />
                  </div>

                  {/* Monotonic Calibrated G1+ / G2+ / G3+ Storm Probability Pills (Next 6h) */}
                  {g1Prob6h != null && (
                    <div className="ops-inset mt-3 rounded-xl p-3">
                      <div className="mb-2 flex items-center justify-between text-[10px]">
                        <span className="font-semibold tracking-wide text-slate-400 uppercase">
                          Storm Odds · Next 6h
                        </span>
                        <span className="font-mono text-[9.5px] text-slate-500">
                          Peak +{peakKpInfo.horizonHours}h
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 tabular-nums">
                        {[
                          {
                            label: "G1+",
                            sub: "Minor",
                            prob: g1Prob6h,
                            barCls: "bg-amber-400",
                            txtCls:
                              g1Prob6h >= 0.25 ? "text-amber-300" : "text-slate-200",
                          },
                          {
                            label: "G2+",
                            sub: "Mod",
                            prob: g2Prob6h != null ? Math.min(g1Prob6h, g2Prob6h) : 0,
                            barCls: "bg-orange-400",
                            txtCls:
                              (g2Prob6h ?? 0) >= 0.15
                                ? "text-orange-300"
                                : "text-slate-200",
                          },
                          {
                            label: "G3+",
                            sub: "Strong",
                            prob:
                              g3Prob6h != null
                                ? Math.min(
                                    g2Prob6h != null ? Math.min(g1Prob6h, g2Prob6h) : g1Prob6h,
                                    g3Prob6h
                                  )
                                : 0,
                            barCls: "bg-rose-400",
                            txtCls:
                              (g3Prob6h ?? 0) >= 0.1
                                ? "text-rose-300"
                                : "text-slate-200",
                          },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="rounded-lg border border-white/[0.06] bg-[#0B0D11] px-2.5 py-2"
                          >
                            <div className="flex items-baseline justify-between gap-1">
                              <span className="font-mono text-[9.5px] font-bold text-slate-400">
                                {item.label}
                              </span>
                              <span className={`text-xs font-bold ${item.txtCls}`}>
                                {fmtPct(item.prob, item.prob < 0.01 && item.prob > 0 ? 1 : 0)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1B1F27]">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${item.barCls}`}
                                style={{
                                  width: `${item.prob > 0 ? Math.max(4, Math.round(item.prob * 100)) : 0}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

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
                  kpVersion={kpVersionLabel}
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

                  {/* Calibrated Horizontal Gate Bars (replaces duplicate dials) */}
                  <div className="mt-3 space-y-2.5">
                    <div className="ops-inset rounded-xl p-3">
                      <div className="mb-1.5 flex items-baseline justify-between text-xs tabular-nums">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">
                          24h M+ Flare Risk
                        </span>
                        <strong className="text-base font-bold text-amber-300">
                          {fmtPct(flareProb, 1)}
                        </strong>
                      </div>
                      <LinearRangeBar
                        value={flareProb * 100}
                        min={0}
                        max={100}
                        threshold={50}
                        gateLabel="Gate 50%"
                        tone={flareProb >= 0.5 ? "rose" : "amber"}
                        leftLabel="0%"
                        rightLabel="100%"
                      />
                    </div>

                    <div className="ops-inset rounded-xl p-3">
                      <div className="mb-1.5 flex items-baseline justify-between text-xs tabular-nums">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase">
                          24h X-Class Risk
                        </span>
                        <strong className="text-base font-bold text-rose-300">
                          {fmtPct(xProb, 1)}
                        </strong>
                      </div>
                      <LinearRangeBar
                        value={xProb * 100}
                        min={0}
                        max={50}
                        threshold={15}
                        gateLabel="Gate 15%"
                        tone={xProb >= 0.15 ? "rose" : "orange"}
                        leftLabel="0%"
                        rightLabel="50%"
                      />
                    </div>
                  </div>

                  <div className="ops-inset mt-2.5 rounded-xl p-3">
                    <div className="mb-2 flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-400 uppercase">
                        GOES X-Ray Floor
                      </span>
                      <span className="text-sky-300 tabular-nums">
                        SDO Vision {fmtPct(cnnProb, 1)}
                      </span>
                    </div>
                    <GoesClassLadder xrsClass={xrsBg} />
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
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-slate-400">
                      GOES ≥10 MeV Proton Flux
                    </span>
                    <strong className="text-lg font-bold text-white tabular-nums">
                      {fmtPfu(p10Curr)} pfu
                    </strong>
                  </div>

                  <div className="mt-3">
                    <ProtonLogMeter
                      currentPfu={p10Curr}
                      peakPfu={peakPfu24h}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[10.5px] text-slate-400 tabular-nums">
                    <span>24h Peak Forecast</span>
                    <strong className="font-semibold text-indigo-300">
                      {sepPredScale} ({fmtPfu(peakPfu24h)} pfu)
                    </strong>
                  </div>
                </div>

                {/* Compact 6h Onset & 24h Risk Linear Gate Meters */}
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="ops-inset rounded-xl p-3">
                    <div className="mb-2 flex items-baseline justify-between tabular-nums">
                      <span className="text-[10px] text-slate-400">
                        6h S1+ Onset
                      </span>
                      <strong className="text-sm font-bold text-white">
                        {fmtPct(s1Prob6h, 1)}
                      </strong>
                    </div>
                    <LinearRangeBar
                      value={s1Prob6h * 100}
                      min={0}
                      max={100}
                      threshold={35}
                      gateLabel="35%"
                      tone={
                        s1Prob6h >= 0.6
                          ? "rose"
                          : s1Prob6h >= 0.35
                            ? "amber"
                            : s1Prob6h >= 0.1
                              ? "indigo"
                              : "sky"
                      }
                      leftLabel="0%"
                      rightLabel="100%"
                    />
                  </div>

                  <div className="ops-inset rounded-xl p-3">
                    <div className="mb-2 flex items-baseline justify-between tabular-nums">
                      <span className="text-[10px] text-slate-400">
                        24h S1+ Risk
                      </span>
                      <strong className="text-sm font-bold text-white">
                        {fmtPct(s1Prob24h, 1)}
                      </strong>
                    </div>
                    <LinearRangeBar
                      value={s1Prob24h * 100}
                      min={0}
                      max={100}
                      threshold={35}
                      gateLabel="35%"
                      tone={
                        s1Prob24h >= 0.6
                          ? "rose"
                          : s1Prob24h >= 0.35
                            ? "amber"
                            : s1Prob24h >= 0.1
                              ? "indigo"
                              : "sky"
                      }
                      leftLabel="0%"
                      rightLabel="100%"
                    />
                  </div>
                </div>

                <div className="mt-2.5">
                  <ParkerSpiralArcBar
                    westConn={westConn}
                    label={parkerLabel}
                  />
                </div>
              </div>
            )}

            {activeTab === "cme" && (
              <div className="space-y-3">
                {/* Card 1 — Calm, Plain-English Earth Arrival Status */}
                <div className="ops-panel rounded-2xl p-4">
                  <span className="font-mono text-[10px] tracking-wider text-amber-300/80 uppercase">
                    CME Arrival Engine · CME v1.2
                  </span>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <h2 className="text-[18px] leading-snug font-bold tracking-tight text-white">
                      {cmeHeadlineInfo.headline}
                    </h2>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${cmeHeadlineInfo.pillCls}`}
                    >
                      {cmeHeadlineInfo.pill}
                    </span>
                  </div>

                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300/85">
                    {cmeHeadlineInfo.takeaway}
                  </p>

                  {/* Single Clean Arrival Timeline (Zero Duplicate Dates) */}
                  {hasActiveCme ? (
                    <div className="ops-inset mt-4 rounded-xl p-3.5">
                      {nextIsWindowOpen ? (
                        <>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[12px] text-slate-400">
                              Expected Arrival
                            </span>
                            <strong className="text-[13px] font-semibold text-white tabular-nums">
                              {nextEtaUtcFull}
                            </strong>
                          </div>

                          <div className="mt-3">
                            <div className="relative h-1.5 w-full rounded-full bg-[#1B1F27]">
                              <div
                                style={{ width: `${windowNowPct}%` }}
                                className={`h-full rounded-full transition-all duration-500 ${
                                  cmeLevel === "SEVERE"
                                    ? "bg-gradient-to-r from-rose-500/45 to-rose-400"
                                    : cmeLevel === "WATCH" || cmeLevel === "WARNING"
                                      ? "bg-gradient-to-r from-amber-500/45 to-amber-400"
                                      : "bg-gradient-to-r from-sky-500/45 to-cyan-400"
                                }`}
                              />
                              <span
                                aria-hidden="true"
                                style={{ left: `${windowEtaPct}%` }}
                                className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-white/85"
                              />
                              <span
                                aria-hidden="true"
                                style={{ left: `${windowNowPct}%` }}
                                className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${
                                  cmeLevel === "SEVERE"
                                    ? "bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.85)]"
                                    : cmeLevel === "WATCH" || cmeLevel === "WARNING"
                                      ? "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.85)]"
                                      : "bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.9)]"
                                }`}
                              />
                            </div>

                            <div className="relative mt-2.5 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                              <span>Earliest · {nextQ10Comma}</span>
                              <span>Closes · {nextQ90Comma}</span>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[12px] text-slate-400">
                              Expected Arrival
                            </span>
                            <strong className="text-[13px] font-semibold text-white tabular-nums">
                              {fmtCountdown(nextEtaHrs)} · {nextEtaUtcFull}
                            </strong>
                          </div>

                          <div className="mt-3">
                            <div className="relative h-1.5 w-full rounded-full bg-[#1B1F27]">
                              <span
                                aria-hidden="true"
                                className="absolute top-1/2 left-0 h-2 w-2 -translate-y-1/2 rounded-full bg-amber-400"
                              />
                              <span
                                aria-hidden="true"
                                style={{ left: "78%" }}
                                className="absolute -top-0.5 -bottom-0.5 w-0.5 -translate-x-1/2 rounded-full bg-white/45"
                              />
                              <div
                                style={{ width: `${transitPct}%` }}
                                className={`h-full rounded-full transition-all duration-500 ${
                                  activeImpactProb >= 0.7 || cmeLevel === "SEVERE"
                                    ? "bg-rose-400"
                                    : "bg-amber-400"
                                }`}
                              />
                              <span
                                aria-hidden="true"
                                className="absolute top-1/2 right-0 h-2 w-2 -translate-y-1/2 rounded-full bg-sky-300"
                              />
                            </div>

                            <div className="relative mt-2 flex items-center justify-between font-mono text-[9.5px] text-slate-500">
                              <span>Sun</span>
                              <span
                                style={{ left: "78%" }}
                                className="absolute -translate-x-1/2"
                              >
                                L1 Buoy
                              </span>
                              <span>Earth</span>
                            </div>

                            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                              <span>Launched {nextLaunchComma}</span>
                              <span>ETA {fmtUtcComma(nextEtaIso)}</span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#111318] px-3.5 py-2.5 text-[12px] text-slate-300">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
                      <span>Sun-to-Earth corridor is quiet</span>
                    </div>
                  )}

                  {/* Clean 2-Column Impact Strip */}
                  <div className="mt-4 grid grid-cols-2 divide-x divide-white/[0.08] border-t border-white/[0.08] pt-3.5 tabular-nums">
                    <div className="pr-3">
                      <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                        Expected Impact
                      </div>
                      <div className="mt-1 text-[16px] leading-snug font-semibold text-white">
                        {cmeImpactHeadline}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {cmeImpactSub}
                      </div>
                    </div>

                    <div className="pl-3.5">
                      <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                        Storm Chance (72h)
                      </div>
                      <div
                        className={`mt-1 text-[16px] leading-snug font-semibold ${stormChanceCls}`}
                      >
                        {stormChancePct}%
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {stormChanceSub}
                      </div>
                    </div>
                  </div>

                  {/* Collapsible Technical Details Accordion (Matches Overview Tab) */}
                  <button
                    type="button"
                    aria-expanded={showCmeDetails}
                    onClick={() => setShowCmeDetails((v) => !v)}
                    className="mt-3.5 flex w-full items-center justify-between border-t border-white/[0.08] pt-3 text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-200 active:opacity-80"
                  >
                    <span>
                      {showCmeDetails
                        ? "Hide CME physics details"
                        : "Show CME physics details"}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        showCmeDetails ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <div
                    className="prism-accordion"
                    data-open={showCmeDetails}
                    aria-hidden={!showCmeDetails}
                  >
                    <div>
                      <div className="mt-3 space-y-3 border-t border-white/[0.07] pt-3 tabular-nums">
                        <div className="grid grid-cols-3 divide-x divide-white/[0.08] text-center text-[11px]">
                          <div className="pr-2">
                            <div className="text-[9.5px] text-slate-500 uppercase">
                              7d Tracked
                            </div>
                            <div className="mt-0.5 text-sm font-semibold text-white">
                              {active7d}
                            </div>
                          </div>
                          <div className="px-2">
                            <div className="text-[9.5px] text-slate-500 uppercase">
                              7d Earth-Hit
                            </div>
                            <div
                              className={`mt-0.5 text-sm font-semibold ${
                                inTransit > 0 ? "text-amber-300" : "text-slate-300"
                              }`}
                            >
                              {earthDirected}
                            </div>
                          </div>
                          <div className="pl-2">
                            <div className="text-[9.5px] text-slate-500 uppercase">
                              {windowOpenCount > 0 ? "Active" : "In Flight"}
                            </div>
                            <div className="mt-0.5 text-sm font-semibold text-sky-300">
                              {inTransit}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="mb-1 flex justify-between text-[10px] text-slate-400">
                              <span>72h G1+</span>
                              <span
                                className={`font-semibold ${
                                  activeG1Prob >= 0.4
                                    ? "text-rose-300"
                                    : activeG1Prob >= 0.15
                                      ? "text-amber-300"
                                      : "text-emerald-300"
                                }`}
                              >
                                {fmtPct(activeG1Prob, 1)}
                              </span>
                            </div>
                            <LinearRangeBar
                              value={activeG1Prob * 100}
                              min={0}
                              max={100}
                              tone={
                                activeG1Prob >= 0.4
                                  ? "rose"
                                  : activeG1Prob >= 0.15
                                    ? "amber"
                                    : "emerald"
                              }
                            />
                          </div>
                          <div>
                            <div className="mb-1 flex justify-between text-[10px] text-slate-400">
                              <span>72h G2+</span>
                              <span
                                className={`font-semibold ${
                                  activeG2Prob >= 0.4
                                    ? "text-rose-300"
                                    : activeG2Prob >= 0.15
                                      ? "text-amber-300"
                                      : "text-emerald-300"
                                }`}
                              >
                                {fmtPct(activeG2Prob, 1)}
                              </span>
                            </div>
                            <LinearRangeBar
                              value={activeG2Prob * 100}
                              min={0}
                              max={100}
                              tone={
                                activeG2Prob >= 0.4
                                  ? "rose"
                                  : activeG2Prob >= 0.15
                                    ? "amber"
                                    : "emerald"
                              }
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-white/[0.07] pt-2.5 font-mono text-[10px] text-slate-400">
                          <span>
                            DONKI Feed:{" "}
                            <strong className="text-slate-200">
                              {String(cme?.donki_feed_status || "OK").toUpperCase()}
                            </strong>
                          </span>
                          <span className="rounded border border-white/[0.08] bg-[#111318] px-2 py-0.5 text-slate-300">
                            ElEvo-DBM + ML v1.2
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 2 — Clean, Scannable Recent Solar Eruptions */}
                {sortedCmes.length > 0 && (
                  <div className="ops-panel rounded-2xl p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-semibold text-white">
                          Recent Eruptions
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          {sortedCmes.length} in last 7 days
                        </p>
                      </div>

                      <div
                        className="ops-inset inline-flex shrink-0 rounded-lg p-0.5 text-[10px] font-semibold"
                        role="group"
                        aria-label="Eruption sort order"
                      >
                        <button
                          type="button"
                          onClick={() => setSortMode("risk")}
                          className={`rounded-md px-2 py-1 transition-all duration-200 active:scale-[0.97] ${
                            sortMode === "risk"
                              ? "bg-white/[0.08] text-white ring-1 ring-white/[0.14]"
                              : "text-slate-400"
                          }`}
                        >
                          Highest Risk
                        </button>
                        <button
                          type="button"
                          onClick={() => setSortMode("recent")}
                          className={`rounded-md px-2 py-1 transition-all duration-200 active:scale-[0.97] ${
                            sortMode === "recent"
                              ? "bg-white/[0.08] text-white ring-1 ring-white/[0.14]"
                              : "text-slate-400"
                          }`}
                        >
                          Most Recent
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                      {topCmes.map(renderEruptionRow)}
                    </div>

                    {extraCmes.length > 0 && (
                      <>
                        <div
                          className="prism-accordion"
                          data-open={showAllCmes}
                          aria-hidden={!showAllCmes}
                        >
                          <div>
                            <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
                              {extraCmes.map(renderEruptionRow)}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-expanded={showAllCmes}
                          onClick={() => setShowAllCmes((v) => !v)}
                          className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-white/[0.08] bg-[#111318] py-2 text-[11.5px] font-medium text-slate-300 transition-all duration-200 hover:border-white/[0.14] hover:text-white active:scale-[0.985]"
                        >
                          <span>
                            {showAllCmes
                              ? "Show fewer"
                              : `Show all ${sortedCmes.length} eruptions`}
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                              showAllCmes ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </>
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
