"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Radio, Clock, Satellite } from "lucide-react";
import { SystemStatus } from "@/types";

interface HeaderProps {
  systemStatus: SystemStatus["status"];
  telemetryTime?: string;
  lastSynced: Date | null;
  refreshing: boolean;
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

export default function Header({
  systemStatus,
  telemetryTime,
  lastSynced,
  refreshing,
  onRefresh,
}: HeaderProps) {
  const [now, setNow] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => {
      setNow(new Date());
      setCountdown((prev) => (prev <= 1 ? 60 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (lastSynced) setCountdown(60);
  }, [lastSynced]);

  const statusConfig = {
    ready: {
      dot: "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]",
      pill: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
      label: "PIPELINE ONLINE",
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
    <header className="flex flex-col gap-4 border-b border-slate-800/70 pb-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-start gap-3.5">
        <div className="relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-gradient-to-br from-sky-500/20 to-indigo-500/10 text-sky-300 shadow-[0_0_24px_-6px_rgba(56,189,248,0.5)]">
          <Radio className="h-5 w-5" />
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

      <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-800/90 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-400 tabular-nums">
          <Satellite className="h-3.5 w-3.5 text-sky-400" />
          <span>L1 OBS</span>
          <span className="font-semibold text-slate-200">{obsLabel}</span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-800/90 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-200 tabular-nums">
          <Clock className="h-3.5 w-3.5 text-emerald-400" />
          <span>{now ? formatUtcClock(now) : "Syncing UTC..."}</span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="group inline-flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-[11px] font-semibold tracking-wider text-sky-200 transition hover:border-sky-400/60 hover:bg-sky-500/20 disabled:opacity-50"
          title="Run live NOAA + SDO pipeline now"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 transition ${
              refreshing ? "animate-spin text-sky-300" : "group-hover:rotate-45"
            }`}
          />
          <span>{refreshing ? "RUNNING..." : "SYNC"}</span>
          {!refreshing && (
            <span className="rounded bg-slate-950/70 px-1.5 py-0.5 text-[10px] text-slate-400 tabular-nums">
              {countdown}s
            </span>
          )}
        </button>
      </div>
    </header>
  );
}