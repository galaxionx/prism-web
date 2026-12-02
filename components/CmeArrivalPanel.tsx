"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Flame, Layers, ShieldCheck, Timer } from "lucide-react";
import { CmeEvent, CmeForecastResponse } from "@/types";
import ArcGauge from "@/components/ArcGauge";
import { CmeShockIcon } from "@/components/SpaceIcons";

interface CmeArrivalPanelProps {
  cme: CmeForecastResponse | null;
}

function safeNum(val: unknown, fallback = 0): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function fmtPct(prob: unknown, digits = 1): string {
  const p = clamp(safeNum(prob, 0), 0, 1) * 100;
  const rounded = Number(p.toFixed(digits));
  const clean = Math.abs(rounded) < 1e-9 ? 0 : rounded;
  return `${clean.toFixed(digits)}%`;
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
  const rounded = Number(hrs.toFixed(1));
  if (Math.abs(rounded) < 0.05) return "Now";
  if (rounded > 0) return `T-${rounded.toFixed(1)}h`;
  return `T+${Math.abs(rounded).toFixed(1)}h`;
}

function getCmeTheme(level: string) {
  switch (level.toUpperCase()) {
    case "SEVERE":
      return {
        aura: "from-rose-500/20 via-rose-500/5 to-transparent",
        badge: "border-rose-500/45 bg-rose-500/15 text-rose-300",
        bar: "bg-rose-400",
        stroke: "#f43f5e",
      };
    case "WARNING":
      return {
        aura: "from-orange-500/20 via-orange-500/5 to-transparent",
        badge: "border-orange-500/45 bg-orange-500/15 text-orange-300",
        bar: "bg-orange-400",
        stroke: "#fb923c",
      };
    case "WATCH":
      return {
        aura: "from-amber-400/18 via-amber-400/5 to-transparent",
        badge: "border-amber-500/45 bg-amber-500/15 text-amber-300",
        bar: "bg-amber-400",
        stroke: "#fbbf24",
      };
    default:
      return {
        aura: "from-emerald-400/14 via-emerald-400/3 to-transparent",
        badge: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
        bar: "bg-emerald-400",
        stroke: "#34d399",
      };
  }
}

function getDonkiBadge(status: string) {
  const s = status.toUpperCase();
  if (s === "OK") {
    return {
      label: "DONKI OK",
      cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
    };
  }
  if (s === "CACHED") {
    return {
      label: "DONKI CACHED",
      cls: "border-amber-500/35 bg-amber-500/10 text-amber-300",
    };
  }
  if (s === "DEGRADED") {
    return {
      label: "DONKI DEGRADED",
      cls: "border-rose-500/35 bg-rose-500/10 text-rose-300",
    };
  }
  return {
    label: "DONKI STANDBY",
    cls: "border-slate-700/80 bg-slate-900/90 text-slate-400",
  };
}

function getEventStatusPill(ev: CmeEvent): { label: string; cls: string } {
  const st = String(ev.status || "").toUpperCase();
  const imp = safeNum(ev.impact_probability, 0);
  const hta = safeNum(ev.hours_to_arrival, 0);

  if (st === "ARRIVED" || (hta <= 0 && imp >= 0.25)) {
    return {
      label: "PASSED",
      cls: "border-slate-600/60 bg-slate-800/70 text-slate-300",
    };
  }
  if (st === "IMMINENT" || (imp >= 0.6 && hta > 0 && hta <= 24)) {
    return {
      label: "EARTH-BOUND",
      cls: "border-rose-500/45 bg-rose-500/15 text-rose-300",
    };
  }
  if (st === "IN_TRANSIT" || imp >= 0.25) {
    return {
      label: "IN TRANSIT",
      cls: "border-amber-500/45 bg-amber-500/15 text-amber-300",
    };
  }
  if (hta <= 0) {
    return {
      label: "PASSED",
      cls: "border-slate-700/70 bg-slate-900/80 text-slate-400",
    };
  }
  if (imp >= 0.08) {
    return {
      label: "GLANCING",
      cls: "border-sky-500/35 bg-sky-500/10 text-sky-300",
    };
  }
  return {
    label: "OFF-AXIS",
    cls: "border-slate-700/70 bg-slate-900/80 text-slate-400",
  };
}

function getGScaleBadge(code: string) {
  switch (code.toUpperCase()) {
    case "G5":
    case "G4":
      return "border-rose-500/45 bg-rose-500/15 text-rose-300";
    case "G3":
      return "border-orange-500/45 bg-orange-500/15 text-orange-300";
    case "G2":
      return "border-amber-500/45 bg-amber-500/15 text-amber-300";
    case "G1":
      return "border-sky-500/40 bg-sky-500/12 text-sky-300";
    default:
      return "border-emerald-500/35 bg-emerald-500/10 text-emerald-300";
  }
}

export default function CmeArrivalPanel({ cme }: CmeArrivalPanelProps) {
  const [showAllEvents, setShowAllEvents] = useState(false);

  const alertLevel = String(cme?.alert_level || "LOW").toUpperCase();
  const theme = getCmeTheme(alertLevel);
  const donkiBadge = getDonkiBadge(String(cme?.donki_feed_status || "UNKNOWN"));

  const events = Array.isArray(cme?.events) ? cme.events : [];
  const active7d = Math.max(0, Math.round(safeNum(cme?.active_cme_count_7d, 0)));
  const earthDirectedCount = Math.max(0, Math.round(safeNum(cme?.earth_directed_count, 0)));
  const inTransitCount = Math.max(0, Math.round(safeNum(cme?.in_transit_count, 0)));

  const maxImpactProb = clamp(safeNum(cme?.max_impact_probability, 0), 0, 1);
  const maxG1Prob = clamp(safeNum(cme?.max_g1_prob_72h, 0), 0, 1);
  const maxG2Prob = clamp(safeNum(cme?.max_g2_prob_72h, 0), 0, 1);
  const maxKp72h = clamp(safeNum(cme?.max_predicted_kp_72h, 0), 0, 9);
  const gScale = String(cme?.max_predicted_g_scale || "G0");

  const nextEvent =
    (cme?.next_arrival_cme_id
      ? events.find((e) => e.cme_id === cme.next_arrival_cme_id)
      : null) ||
    events.find((e) => safeNum(e.impact_probability, 0) >= 0.25 && safeNum(e.hours_to_arrival, -99) > -2) ||
    null;

  const hasEarthDirectedArrival =
    Boolean(cme?.next_arrival_utc) &&
    (earthDirectedCount > 0 || inTransitCount > 0);

  // Closest tracked off-axis CME spotlight for quiet days
  const closestOffAxis =
    events.length > 0
      ? [...events].sort((a, b) => safeNum(b.impact_probability, 0) - safeNum(a.impact_probability, 0))[0]
      : null;

  const etaQ10 = nextEvent ? safeNum(nextEvent.eta_q10_hrs, 0) : 0;
  const etaUsed = nextEvent ? safeNum(nextEvent.eta_used_hrs, 0) : 0;
  const etaQ90 = nextEvent ? safeNum(nextEvent.eta_q90_hrs, 0) : 0;
  const corridorSpan = Math.max(1, etaQ90 - etaQ10);
  const nomCorridorPct = nextEvent
    ? clamp(((etaUsed - etaQ10) / corridorSpan) * 100, 18, 82)
    : 50;

  const visibleEvents = showAllEvents ? events : events.slice(0, 4);

  const postureHeadline =
    alertLevel === "SEVERE"
      ? nextEvent?.will_overtake
        ? "Cannibal CME chain inbound"
        : "Severe Earth-directed shock inbound"
      : alertLevel === "WARNING"
      ? "Earth-directed CME transit warning"
      : alertLevel === "WATCH"
      ? "Elevated CME impact watch"
      : earthDirectedCount > 0
      ? "Glancing CME trajectory monitored"
      : "Sun–Earth transit corridor clear";

  const kpSeverityLabel =
    earthDirectedCount === 0
      ? "Quiet (<G1)"
      : maxKp72h.toFixed(2);

  const gScaleDisplay =
    maxKp72h >= 7.5 && gScale === "G3" ? "G3/G4" : gScale;

  return (
    <section className="ops-panel ops-panel-3d relative overflow-hidden rounded-2xl p-5">
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${theme.aura}`}
      />

      {/* HEADER ROW */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/75 pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className={`rounded-lg border p-1.5 ${theme.badge}`}>
            <CmeShockIcon className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold tracking-wide text-white sm:text-base">
            CME Arrival Engine
          </h2>
          <span className="rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
            CME v1.2
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider ${theme.badge}`}
          >
            {alertLevel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
          <span className={`rounded-md border px-2 py-0.5 ${donkiBadge.cls}`}>
            {donkiBadge.label}
          </span>
          <span className="rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-0.5 text-slate-300">
            ElEvo-DBM + ML
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 ${
              cme?.carrington_27d_ready
                ? "border-sky-500/35 bg-sky-500/10 text-sky-300"
                : "border-slate-800 bg-slate-900/70 text-slate-400"
            }`}
            title={
              cme?.carrington_27d_ready
                ? "27.27-day Carrington recurrence solar wind buffer warmed up"
                : "Using trailing 24h OMNI solar wind while 27.27d buffer warms up"
            }
          >
            {cme?.carrington_27d_ready ? "27d Carr Ready" : "27d Carr Warmup"}
          </span>
        </div>
      </div>

      {/* 3-ZONE EXECUTIVE BODY */}
      <div className="relative mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* ZONE 1: EARTH-IMPACT ODDS & 7D ACTIVITY */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/70 bg-slate-950/45 p-3.5 lg:col-span-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Earth-Impact Odds
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                {postureHeadline}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {active7d > 0
                  ? `Scoring ${active7d} DONKI CME${active7d === 1 ? "" : "s"} across 7d horizon`
                  : "Awaiting live DONKI catalog telemetry"}
              </p>
            </div>

            <ArcGauge
              ratio={maxImpactProb}
              valueText={fmtPct(maxImpactProb, 1)}
              subText="PEAK IMPACT"
              strokeColor={theme.stroke}
              markerRatio={0.3}
              ticks={10}
              activePulse={alertLevel !== "LOW" || maxImpactProb >= 0.3}
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="ops-inset rounded-lg px-2.5 py-2 text-center">
              <p className="text-[9px] tracking-wider text-slate-400 uppercase">
                Active 7d CMEs
              </p>
              <p className="mt-0.5 text-base font-bold text-white tabular-nums">
                {active7d}
              </p>
            </div>
            <div className="ops-inset rounded-lg px-2.5 py-2 text-center">
              <p className="text-[9px] tracking-wider text-slate-400 uppercase">
                Earth-Directed
              </p>
              <p
                className={`mt-0.5 text-base font-bold tabular-nums ${
                  earthDirectedCount > 0 ? "text-amber-300" : "text-slate-100"
                }`}
              >
                {earthDirectedCount}
              </p>
            </div>
            <div className="ops-inset rounded-lg px-2.5 py-2 text-center">
              <p className="text-[9px] tracking-wider text-slate-400 uppercase">
                In Transit
              </p>
              <p
                className={`mt-0.5 text-base font-bold tabular-nums ${
                  inTransitCount > 0 ? "text-sky-300" : "text-slate-100"
                }`}
              >
                {inTransitCount}
              </p>
            </div>
          </div>
        </div>

        {/* ZONE 2: SHOCK ARRIVAL COUNTDOWN & CONFORMAL CORRIDOR */}
        <div className="ops-inset flex flex-col justify-between rounded-xl px-4 py-3.5 lg:col-span-5">
          {hasEarthDirectedArrival ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    <Timer className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Next Shock Arrival Corridor</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                    <span className="text-2xl font-bold tracking-tight text-white tabular-nums">
                      {fmtCountdown(cme?.next_arrival_hours)}
                    </span>
                    <span className="text-xs font-medium text-sky-200 tabular-nums">
                      {fmtUtcCompact(cme?.next_arrival_utc)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                  <span
                    className={`rounded-md border px-2 py-0.5 ${
                      nextEvent?.eta_mode === "tier2_enlil_consensus"
                        ? "border-sky-500/40 bg-sky-500/12 text-sky-200"
                        : "border-indigo-500/40 bg-indigo-500/12 text-indigo-200"
                    }`}
                  >
                    {nextEvent?.eta_mode === "tier2_enlil_consensus"
                      ? "Tier-2 ENLIL+ML"
                      : "Tier-1 Zero-ENLIL"}
                  </span>
                  {nextEvent?.will_overtake && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/45 bg-rose-500/18 px-2 py-0.5 text-rose-200">
                      <Layers className="h-3 w-3" />
                      Cannibal / Pile-Up
                    </span>
                  )}
                </div>
              </div>

              {/* P10-P90 arrival uncertainty corridor bar */}
              <div className="mt-3 rounded-lg border border-slate-800/80 bg-slate-950/65 px-3 py-2.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                  <span>
                    P10 Early:{" "}
                    <strong className="text-slate-200">
                      {fmtUtcCompact(cme?.next_arrival_q10_utc)}
                    </strong>
                  </span>
                  <span>
                    P90 Late:{" "}
                    <strong className="text-slate-200">
                      {fmtUtcCompact(cme?.next_arrival_q90_utc)}
                    </strong>
                  </span>
                </div>

                <div className="relative mt-2.5 h-2 w-full rounded-full bg-slate-800">
                  <div
                    className={`absolute top-0 bottom-0 left-[10%] right-[10%] rounded-full opacity-45 ${theme.bar}`}
                  />
                  <span
                    className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                    style={{
                      left: `${nomCorridorPct}%`,
                      backgroundColor: theme.stroke,
                    }}
                    title={`Nominal ETA: ${etaUsed.toFixed(1)}h (P10 ${etaQ10.toFixed(1)}h .. P90 ${etaQ90.toFixed(1)}h)`}
                  />
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 tabular-nums">
                  <span>
                    Transit{" "}
                    <strong className="text-slate-200">
                      {etaUsed.toFixed(1)}h
                    </strong>{" "}
                    [{etaQ10.toFixed(1)}–{etaQ90.toFixed(1)}h]
                  </span>
                  {nextEvent && (
                    <span>
                      {Math.round(safeNum(nextEvent.speed, 0)).toLocaleString()} km/s ·{" "}
                      {Math.round(safeNum(nextEvent.half_angle, 0))}&deg;{" "}
                      {nextEvent.is_halo ? "Halo" : "Cone"}
                      {nextEvent.parent_flare_class
                        ? ` · ${nextEvent.parent_flare_class} Flare`
                        : ""}
                    </span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Clear Transit Corridor</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white">
                    No Earth-Bound CMEs In Flight
                  </p>
                </div>
                <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  All-Clear
                </span>
              </div>

              {closestOffAxis ? (
                <div className="rounded-lg border border-slate-800/80 bg-slate-950/65 px-3 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-400">
                    <span>Closest Tracked Off-Axis CME</span>
                    <span className="font-mono text-slate-300">
                      {closestOffAxis.cme_id}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="font-semibold text-slate-100">
                      {Math.round(safeNum(closestOffAxis.speed, 0))} km/s ·{" "}
                      {Math.round(safeNum(closestOffAxis.half_angle, 0))}&deg; cone
                    </span>
                    <span className="text-slate-300">
                      &alpha; {safeNum(closestOffAxis.alpha, 0).toFixed(1)}&deg;
                    </span>
                    <span className="rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                      Glancing {fmtPct(closestOffAxis.impact_probability, 1)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-500 tabular-nums">
                    {closestOffAxis.eta_mode === "tier2_enlil_consensus"
                      ? `Tier-2 ENLIL+ML limb window: ${fmtCountdown(closestOffAxis.hours_to_arrival)}`
                      : `ElEvo-DBM Tier-1 trajectory passes Earth orbit ${fmtCountdown(closestOffAxis.hours_to_arrival)}`}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-800/80 bg-slate-950/65 px-3 py-2.5 text-[11px] text-slate-400">
                  No coronagraph CME events queued in the active 7-day DONKI telemetry buffer.
                </div>
              )}
            </div>
          )}
        </div>

        {/* ZONE 3: 24-72H STORM SEVERITY PREVIEW */}
        <div className="ops-inset flex flex-col justify-between rounded-xl px-4 py-3.5 lg:col-span-3">
          <div>
            <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              24–72h Storm Severity
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="text-xl font-bold text-white tabular-nums">
                {kpSeverityLabel}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${getGScaleBadge(gScale)}`}
              >
                NOAA {gScaleDisplay}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] text-slate-500">
              {earthDirectedCount > 0
                ? "Expected impact peak Kp (Tier-2 calibrated)"
                : "Peak Kp forecast inactive while corridor clear"}
            </p>
          </div>

          <div className="mt-3 space-y-2.5">
            <div>
              <div className="flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-slate-400">72h G1+ (Kp &ge; 5)</span>
                <strong className="text-slate-100">{fmtPct(maxG1Prob, 1)}</strong>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-700"
                  style={{ width: `${clamp(maxG1Prob * 100, 1.5, 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-slate-400">72h G2+ (Kp &ge; 6)</span>
                <strong className="text-slate-100">{fmtPct(maxG2Prob, 1)}</strong>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-rose-400 transition-all duration-700"
                  style={{ width: `${clamp(maxG2Prob * 100, 1.5, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* EXPANDABLE RECENT CME WATCHLIST */}
      {events.length > 0 && (
        <div className="relative mt-4 border-t border-slate-800/75 pt-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <span>Recent CME Watchlist</span>
              <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400 tabular-nums">
                Showing {visibleEvents.length} of {events.length}
              </span>
            </div>

            {events.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllEvents((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
              >
                {showAllEvents ? (
                  <>
                    <span>Collapse</span>
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <span>Show all {events.length}</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-950/55">
            <table className="w-full min-w-[780px] border-collapse text-left text-[11px] tabular-nums">
              <thead>
                <tr className="border-b border-slate-800/80 text-[10px] tracking-wider text-slate-400 uppercase">
                  <th className="px-3 py-2 font-semibold">Launch UTC</th>
                  <th className="px-3 py-2 font-semibold">Speed</th>
                  <th className="px-3 py-2 font-semibold">Half-Angle</th>
                  <th className="px-3 py-2 font-semibold">Hit Odds</th>
                  <th className="px-3 py-2 font-semibold">Arrival ETA &amp; [P10–P90]</th>
                  <th className="px-3 py-2 font-semibold">Peak Kp / G</th>
                  <th className="px-3 py-2 font-semibold">Parent Flare</th>
                  <th className="px-3 py-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {visibleEvents.map((ev) => {
                  const pill = getEventStatusPill(ev);
                  const impProb = clamp(safeNum(ev.impact_probability, 0), 0, 1);
                  const kp = clamp(safeNum(ev.predicted_peak_kp, 0), 0, 9);
                  const gCode = String(ev.predicted_g_scale || "G0");
                  const tierLabel =
                    ev.eta_mode === "tier2_enlil_consensus" ? "T2" : "T1";
                  return (
                    <tr
                      key={ev.cme_id}
                      className="transition hover:bg-slate-900/55"
                    >
                      <td className="px-3 py-2 font-medium text-white">
                        <div>{fmtUtcCompact(ev.start_time)}</div>
                        {ev.will_overtake && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-semibold text-rose-300">
                            <Layers className="h-2.5 w-2.5" />
                            Overtake · {safeNum(ev.in_flight_cnt, 0)} in flight
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-semibold text-sky-200">
                        {Math.round(safeNum(ev.speed, 0)).toLocaleString()} km/s
                      </td>
                      <td className="px-3 py-2">
                        <span>{Math.round(safeNum(ev.half_angle, 0))}&deg;</span>
                        {ev.is_halo && (
                          <span className="ml-1.5 rounded border border-amber-500/40 bg-amber-500/12 px-1 py-0.5 text-[9px] font-semibold text-amber-300">
                            Halo
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-semibold">
                        <span
                          className={
                            impProb >= 0.5
                              ? "text-rose-300"
                              : impProb >= 0.25
                              ? "text-amber-300"
                              : "text-slate-300"
                          }
                        >
                          {fmtPct(impProb, 1)}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-slate-800 px-1 py-0.5 text-[9px] font-semibold text-cyan-300">
                            {tierLabel}
                          </span>
                          <span className="font-semibold text-white">
                            {fmtCountdown(ev.hours_to_arrival)}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            ({safeNum(ev.eta_used_hrs, 0).toFixed(1)}h)
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          [{safeNum(ev.eta_q10_hrs, 0).toFixed(0)}–
                          {safeNum(ev.eta_q90_hrs, 0).toFixed(0)}h] ·{" "}
                          {fmtUtcCompact(ev.predicted_arrival_utc)}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-semibold text-white">
                          Kp {kp.toFixed(1)}
                        </span>
                        <span
                          className={`ml-1.5 rounded border px-1.5 py-0.5 text-[9px] font-bold ${getGScaleBadge(gCode)}`}
                        >
                          {gCode}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        {ev.parent_flare_class ? (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                            <Flame className="h-3 w-3" />
                            {ev.parent_flare_class}
                          </span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wide ${pill.cls}`}
                        >
                          {pill.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
