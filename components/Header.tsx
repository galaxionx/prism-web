"use client";

import { useEffect, useState } from "react";
import {
  RefreshCw,
  Radio,
  Clock,
  Satellite,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import { PollIntervalSec, ScenarioMode, SystemStatus } from "@/types";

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
  { id: "live", label: "LIVE", dot: "bg-emerald-400" },
  { id: "watch", label: "G2 WATCH", dot: "bg-amber-400" },
  { id: "severe", label: "G4 SEVERE", dot: "bg-rose-500" },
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
  const ringRadius = 7;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const statusConfig = {
    ready: {
      dot: "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]",
      pill: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
      label: scenarioMode === "live" ? "PIPELINE ONLINE" : "SIMULATION ACTIVE",
    },
    updating: {
      dot: "bg-amber-400 animate-pulse",
      pill: "border-amber-500/35 bg-amber-500/10 text-amber-300",
      label: "INGESTING LIVE FEEDS",
    },
    offline: {
      dot: "bg-rose-500",
      pill: "border-rose-500/35 bg-rose-500/10 text-rose-300",
      label: "API OFFLINE",
    },
  }[systemStatus];

  const obsLabel = telemetryTime
    ? new Date(telemetryTime).toISOString().slice(11, 16) + "Z"
    : "—";

  return (
    <header className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex items-start gap-3.5">
        <div className="relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-slate-900 text-sky-300 shadow-[0_0_28px_-6px_rgba(56,189,248,0.55)]">
          <Radio className="h-5 w-5" />
          {systemStatus === "ready" && (
            <span className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-xl border border-sky-400/40" />
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="bg-gradient-to-r from-white via-slate-100 to-sky-200 bg-clip-text text-lg font-bold tracking-[0.16em] text-transparent sm:text-xl">
              PRISM <span className="text-slate-600">/</span> SPACE WEATHER OPS
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider ${statusConfig.pill}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusConfig.dot}`} />
              {statusConfig.label}
            </span>
          </div>
          <p className="mt-1 text-[11px] tracking-[0.14em] text-slate-400">
            DUAL-ENGINE TCN GEOMAGNETIC &amp; SDO v2.5 MULTI-SPECTRAL SOLAR FLARE COMMAND
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 self-start xl:self-auto">
        {/* Scenario Simulator Switcher */}
        <div
          className="flex items-center gap-1 rounded-lg border border-slate-800/90 bg-slate-950/80 p-1"
          title="Switch between Live API feed and dynamic storm scenario previews"
        >
          <Sparkles className="mx-1.5 h-3 w-3 text-sky-400" />
          {SCENARIO_OPTIONS.map((opt) => {
            const active = scenarioMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeScenarioMode(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold tracking-wider transition ${
                  active
                    ? "bg-slate-800 text-white ring-1 ring-slate-600/80"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${opt.dot}`} />
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-800/90 bg-slate-950/75 px-3 py-2 text-[11px] text-slate-400 tabular-nums">
          <Satellite className="h-3.5 w-3.5 text-sky-400" />
          <span>L1 OBS</span>
          <span className="font-semibold text-slate-200">{obsLabel}</span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-800/90 bg-slate-950/75 px-3 py-2 text-[11px] text-slate-200 tabular-nums">
          <Clock className="h-3.5 w-3.5 text-emerald-400" />
          <span>{now ? formatUtcClock(now) : "Syncing UTC..."}</span>
        </div>

        {/* Auto-Poll Controls */}
        <div className="flex items-center gap-1 rounded-lg border border-slate-800/90 bg-slate-950/80 p-1">
          <button
            type="button"
            onClick={onToggleAutoPoll}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold tracking-wider transition ${
              autoPoll
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-slate-900 text-slate-400 hover:text-slate-200"
            }`}
            title={autoPoll ? "Pause automatic polling" : "Resume automatic polling"}
          >
            {autoPoll ? (
              <Pause className="h-3 w-3" />
            ) : (
              <Play className="h-3 w-3" />
            )}
            <span>{autoPoll ? "AUTO" : "PAUSED"}</span>
          </button>

          {POLL_OPTIONS.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => onChangePollInterval(sec)}
              className={`rounded-md px-1.5 py-1 text-[10px] font-semibold tabular-nums transition ${
                pollIntervalSec === sec
                  ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40"
                  : "text-slate-500 hover:text-slate-300"
              }`}
              title={`Poll every ${sec} seconds`}
            >
              {sec}s
            </button>
          ))}
        </div>

        {/* Sync Button with Circular Progress */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="group inline-flex items-center gap-2 rounded-lg border border-sky-500/35 bg-sky-500/12 px-3.5 py-2 text-[11px] font-semibold tracking-wider text-sky-200 transition hover:border-sky-400/65 hover:bg-sky-500/22 disabled:opacity-50"
          title="Run live NOAA + SDO pipeline now"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 transition ${
              refreshing ? "animate-spin text-sky-300" : "group-hover:rotate-45"
            }`}
          />
          <span>{refreshing ? "RUNNING..." : "SYNC"}</span>
          {!refreshing && autoPoll && scenarioMode === "live" && (
            <span className="inline-flex items-center gap-1 rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-slate-300 tabular-nums">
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
              {countdown}s
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
