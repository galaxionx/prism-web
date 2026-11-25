"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Clock, Satellite, Pause, Play } from "lucide-react";
import { PollIntervalSec, ScenarioMode, SystemStatus } from "@/types";
import { PrismLogoIcon } from "@/components/SpaceIcons";

interface HeaderProps {
  systemStatus: SystemStatus["status"];
  telemetryTime?: string;
  lastSynced: Date | null;
  refreshing: boolean;
  autoPoll: boolean;
  onToggleAutoPoll: () => void;
  pollIntervalSec: PollIntervalSec;
  onChangePollInterval: (sec: PollIntervalSec) => void;
  scenarioMode: ScenarioMode;
  onChangeScenarioMode: (mode: ScenarioMode) => void;
  onRefresh: () => void;
}

function formatUtcClock(date: Date) {
  return (
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: "UTC",
    }).format(date) + " UTC"
  );
}

const POLL_OPTIONS: PollIntervalSec[] = [15, 30, 60];

const SCENARIO_OPTIONS: { id: ScenarioMode; label: string; dot: string }[] = [
  { id: "live", label: "Live", dot: "bg-emerald-400" },
  { id: "watch", label: "Watch", dot: "bg-amber-400" },
  { id: "severe", label: "Severe", dot: "bg-rose-500" },
];

export default function Header({
  systemStatus,
  telemetryTime,
  lastSynced,
  refreshing,
  autoPoll,
  onToggleAutoPoll,
  pollIntervalSec,
  onChangePollInterval,
  scenarioMode,
  onChangeScenarioMode,
  onRefresh,
}: HeaderProps) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const initial = setTimeout(() => setNow(new Date()), 0);
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);

  const countdown = (() => {
    if (!now || !lastSynced) return pollIntervalSec;
    const elapsedSec = Math.floor((now.getTime() - lastSynced.getTime()) / 1000);
    const rem = pollIntervalSec - (elapsedSec % pollIntervalSec);
    return rem <= 0 ? pollIntervalSec : rem;
  })();

  const progressRatio = autoPoll ? countdown / pollIntervalSec : 0;
  const ringRadius = 6.5;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const cycleCadence = () => {
    const idx = POLL_OPTIONS.indexOf(pollIntervalSec);
    onChangePollInterval(POLL_OPTIONS[(idx + 1) % POLL_OPTIONS.length]);
  };

  const statusConfig = {
    ready: {
      dot: "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]",
      pill: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
      label: scenarioMode === "live" ? "Online" : "Simulated",
    },
    updating: {
      dot: "bg-amber-400 animate-pulse",
      pill: "border-amber-500/35 bg-amber-500/10 text-amber-300",
      label: "Ingesting",
    },
    offline: {
      dot: "bg-rose-500",
      pill: "border-rose-500/35 bg-rose-500/10 text-rose-300",
      label: "Offline",
    },
  }[systemStatus];

  const obsLabel = telemetryTime
    ? new Date(telemetryTime).toISOString().slice(11, 16) + "Z"
    : "Pending";

  return (
    <header className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 xl:flex-row xl:items-center xl:justify-between">
      {/* Brand Identity */}
      <div className="flex items-center gap-3.5">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-slate-950 shadow-[0_8px_24px_-8px_rgba(56,189,248,0.5)]">
          <PrismLogoIcon className="h-6 w-6" />
          {systemStatus === "ready" && (
            <span className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-xl border border-sky-400/35" />
          )}
        </div>

        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="bg-gradient-to-r from-white via-slate-100 to-sky-200 bg-clip-text text-lg font-bold tracking-[0.14em] text-transparent">
              PRISM
            </h1>
            <span className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium tracking-wider text-slate-300">
              Space Weather Command
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${statusConfig.pill}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusConfig.dot}`} />
              {statusConfig.label}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Dual Engine TCN Geomagnetic &amp; SDO Multi-Spectral Flare Observatory
          </p>
        </div>
      </div>

      {/* Unified Single-Row Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Scenario Switcher */}
        <div
          className="ops-inset flex items-center gap-0.5 rounded-lg p-1"
          title="Switch between Live API data and storm scenario previews"
        >
          {SCENARIO_OPTIONS.map((opt) => {
            const active = scenarioMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeScenarioMode(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? "bg-slate-800 text-white shadow-sm ring-1 ring-slate-600/80"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${opt.dot}`} />
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* L1 Obs + Live UTC Pill */}
        <div className="ops-inset hidden items-center rounded-lg text-[11px] tabular-nums sm:inline-flex">
          <div className="flex items-center gap-1.5 px-3 py-1.5 text-slate-400">
            <Satellite className="h-3.5 w-3.5 text-sky-400" />
            <span>L1</span>
            <strong className="font-semibold text-slate-200">{obsLabel}</strong>
          </div>
          <div className="h-4 w-px bg-slate-800" />
          <div className="flex items-center gap-1.5 px-3 py-1.5 text-slate-200">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>{now ? formatUtcClock(now) : "Syncing UTC"}</span>
          </div>
        </div>

        {/* Combined Auto-Poll + Sync Button */}
        <div className="ops-inset flex items-center rounded-lg p-1">
          <button
            type="button"
            onClick={onToggleAutoPoll}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition ${
              autoPoll
                ? "text-emerald-300 hover:bg-emerald-500/10"
                : "text-slate-400 hover:text-slate-200"
            }`}
            title={autoPoll ? "Pause automatic polling" : "Resume automatic polling"}
          >
            {autoPoll ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{autoPoll ? "Auto" : "Paused"}</span>
          </button>

          <button
            type="button"
            onClick={cycleCadence}
            className="rounded-md px-1.5 py-1 text-[10px] font-semibold text-sky-300 tabular-nums transition hover:bg-slate-800"
            title="Click to cycle auto-refresh interval (15s, 30s, 60s)"
          >
            {pollIntervalSec}s
          </button>

          <div className="mx-1 h-4 w-px bg-slate-800" />

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="group inline-flex items-center gap-1.5 rounded-md bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 ring-1 ring-sky-400/35 transition hover:bg-sky-500/25 disabled:opacity-50"
            title="Run live NOAA and SDO pipeline now"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 transition ${
                refreshing ? "animate-spin text-sky-300" : "group-hover:rotate-45"
              }`}
            />
            <span>{refreshing ? "Running" : "Sync"}</span>
            {!refreshing && autoPoll && scenarioMode === "live" && (
              <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 -rotate-90">
                <circle
                  cx="9"
                  cy="9"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(148,163,184,0.2)"
                  strokeWidth="2"
                />
                <circle
                  cx="9"
                  cy="9"
                  r={ringRadius}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: "stroke-dashoffset 400ms linear" }}
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
