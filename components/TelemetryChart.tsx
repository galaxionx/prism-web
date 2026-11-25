"use client";

import { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { Layers2 } from "lucide-react";
import { HistoryPoint, MetricKey, WindowHours } from "@/types";

interface TelemetryChartProps {
  history: HistoryPoint[];
  selectedMetric: MetricKey;
  onSelectMetric: (metric: MetricKey) => void;
}

const METRICS: Record<
  MetricKey,
  {
    label: string;
    short: string;
    unit: string;
    stroke: string;
    refLine?: { y: number; label: string; color: string };
  }
> = {
  bz_gse: {
    label: "IMF Bz (GSE)",
    short: "IMF Bz",
    unit: "nT",
    stroke: "#10b981",
    refLine: { y: 0, label: "0 nT (Southward < 0)", color: "#f43f5e" },
  },
  flow_speed: {
    label: "Solar Wind Speed",
    short: "Wind Speed",
    unit: "km/s",
    stroke: "#06b6d4",
    refLine: { y: 500, label: "500 km/s HSS", color: "#f59e0b" },
  },
  bt: {
    label: "Total Magnetic Field Bt",
    short: "Total Bt",
    unit: "nT",
    stroke: "#818cf8",
  },
  p_dyn: {
    label: "Dynamic Pressure",
    short: "Pressure",
    unit: "nPa",
    stroke: "#f59e0b",
    refLine: { y: 5, label: "5 nPa Pulse", color: "#f43f5e" },
  },
};

interface TooltipPayloadItem {
  value?: number;
  dataKey?: string;
  color?: string;
  payload?: HistoryPoint & { localTimeLabel: string; utcLabel: string };
}

function CustomTelemetryTooltip({
  active,
  payload,
  singleMetric,
  dualMode,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  singleMetric: MetricKey;
  dualMode: boolean;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="min-w-[190px] rounded-xl border border-slate-700/80 bg-slate-950/95 px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1.5 text-[10px] text-slate-400 tabular-nums">
        <span>{pt.localTimeLabel}</span>
        <span>{pt.utcLabel}</span>
      </div>

      {dualMode ? (
        <div className="mt-2 space-y-1.5 tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              IMF Bz
            </span>
            <span className="font-semibold text-white">
              {Number(pt.bz_gse).toFixed(2)} nT
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-sky-300">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              Wind Speed
            </span>
            <span className="font-semibold text-white">
              {Number(pt.flow_speed).toFixed(1)} km/s
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-2 tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[11px] text-slate-400">
              {METRICS[singleMetric].short}
            </span>
            <span className="text-sm font-bold text-white">
              {Number(pt[singleMetric]).toFixed(2)} {METRICS[singleMetric].unit}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TelemetryChart({
  history,
  selectedMetric,
  onSelectMetric,
}: TelemetryChartProps) {
  const [windowHrs, setWindowHrs] = useState<WindowHours>(24);
  const [dualOverlay, setDualOverlay] = useState(false);
  const cfg = METRICS[selectedMetric];

  const chartData = useMemo(() => {
    const sliced = history.slice(-windowHrs);
    return sliced.map((pt) => {
      const d = new Date(pt.time_iso);
      const valid = !Number.isNaN(d.getTime());
      const localTimeLabel = valid
        ? d.toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })
        : pt.time_iso.slice(11, 16);
      const utcLabel = valid ? d.toISOString().slice(11, 16) + "Z" : "—";
      return { ...pt, localTimeLabel, utcLabel };
    });
  }, [history, windowHrs]);

  const stats = useMemo(() => {
    const vals = chartData
      .map((d) => Number(d[selectedMetric]))
      .filter(Number.isFinite);
    if (!vals.length) return null;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const latest = vals[vals.length - 1];
    return { min, avg, max, latest };
  }, [chartData, selectedMetric]);

  const latestTimestamp =
    chartData.length > 0
      ? chartData[chartData.length - 1].localTimeLabel
      : undefined;

  return (
    <div className="ops-panel flex flex-1 flex-col rounded-2xl p-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h3 className="text-xs font-semibold tracking-[0.14em] text-slate-200">
            SOLAR WIND TELEMETRY TRENDS
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {dualOverlay
              ? "L1 Coupling Overlay · IMF Bz (nT) vs Solar Wind Speed (km/s)"
              : `L1 OMNI-equivalent cadence · ${cfg.label} (${cfg.unit})`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDualOverlay((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold tracking-wider transition ${
              dualOverlay
                ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                : "border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200"
            }`}
            title="Compare IMF Bz and Solar Wind Speed on dual axes"
          >
            <Layers2 className="h-3.5 w-3.5" />
            <span>COUPLING DUAL</span>
          </button>

          <div className="flex gap-1 rounded-lg border border-slate-800 bg-slate-950/80 p-1">
            {([6, 12, 24] as WindowHours[]).map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => setWindowHrs(hrs)}
                className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                  windowHrs === hrs
                    ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {hrs}H
              </button>
            ))}
          </div>

          {!dualOverlay && (
            <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950/80 p-1">
              {(Object.keys(METRICS) as MetricKey[]).map((key) => {
                const active = selectedMetric === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectMetric(key)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? "bg-slate-800 text-white ring-1 ring-slate-600/80"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {METRICS[key].short}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {stats && !dualOverlay && (
        <div className="mt-3.5 flex flex-wrap gap-2 text-[11px] tabular-nums">
          <span className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1 text-slate-400">
            MIN <strong className="ml-1 text-slate-200">{stats.min.toFixed(2)}</strong>
          </span>
          <span className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1 text-slate-400">
            AVG <strong className="ml-1 text-slate-200">{stats.avg.toFixed(2)}</strong>
          </span>
          <span className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1 text-slate-400">
            PEAK <strong className="ml-1 text-slate-200">{stats.max.toFixed(2)}</strong>
          </span>
          <span className="rounded-md border border-slate-800/80 bg-slate-950/60 px-2.5 py-1 text-slate-400">
            LATEST{" "}
            <strong className="ml-1 text-white">
              {stats.latest.toFixed(2)} {cfg.unit}
            </strong>
          </span>
        </div>
      )}

      <div className="mt-4 min-h-[320px] w-full flex-1">
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-500">
            No history available yet.
          </div>
        ) : dualOverlay ? (
          <ResponsiveContainer width="100%" height="100%" minHeight={320}>
            <ComposedChart
              data={chartData}
              margin={{ top: 14, right: 8, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="grad-dual-bz" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(148, 163, 184, 0.09)"
                vertical={false}
              />
              <XAxis
                dataKey="localTimeLabel"
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={{ stroke: "rgba(148, 163, 184, 0.15)" }}
                tickLine={false}
                minTickGap={28}
              />
              <YAxis
                yAxisId="bz"
                tick={{ fill: "#34d399", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <YAxis
                yAxisId="speed"
                orientation="right"
                tick={{ fill: "#38bdf8", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={46}
              />
              <Tooltip
                content={
                  <CustomTelemetryTooltip
                    singleMetric={selectedMetric}
                    dualMode={true}
                  />
                }
              />
              <ReferenceLine
                yAxisId="bz"
                y={0}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                strokeOpacity={0.6}
              />
              {latestTimestamp && (
                <ReferenceLine
                  yAxisId="bz"
                  x={latestTimestamp}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  strokeWidth={1.3}
                />
              )}
              <Area
                yAxisId="bz"
                type="monotone"
                dataKey="bz_gse"
                stroke="#10b981"
                strokeWidth={2.2}
                fill="url(#grad-dual-bz)"
                isAnimationActive={false}
              />
              <Line
                yAxisId="speed"
                type="monotone"
                dataKey="flow_speed"
                stroke="#38bdf8"
                strokeWidth={2.2}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minHeight={320}>
            <AreaChart
              data={chartData}
              margin={{ top: 14, right: 16, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id={`grad-${selectedMetric}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="5%" stopColor={cfg.stroke} stopOpacity={0.42} />
                  <stop offset="95%" stopColor={cfg.stroke} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(148, 163, 184, 0.09)"
                vertical={false}
              />
              <XAxis
                dataKey="localTimeLabel"
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={{ stroke: "rgba(148, 163, 184, 0.15)" }}
                tickLine={false}
                minTickGap={28}
              />
              <YAxis
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                content={
                  <CustomTelemetryTooltip
                    singleMetric={selectedMetric}
                    dualMode={false}
                  />
                }
              />
              {cfg.refLine && (
                <ReferenceLine
                  y={cfg.refLine.y}
                  stroke={cfg.refLine.color}
                  strokeDasharray="4 4"
                  strokeOpacity={0.65}
                  label={{
                    value: cfg.refLine.label,
                    position: "insideTopLeft",
                    fill: cfg.refLine.color,
                    fontSize: 10,
                  }}
                />
              )}
              {latestTimestamp && (
                <ReferenceLine
                  x={latestTimestamp}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  strokeWidth={1.4}
                  label={{
                    position: "insideTopLeft",
                    value: "NOW",
                    fill: "#f43f5e",
                    fontSize: 10,
                    offset: 8,
                  }}
                />
              )}
              <Area
                type="monotone"
                dataKey={selectedMetric}
                stroke={cfg.stroke}
                strokeWidth={2.4}
                fillOpacity={1}
                fill={`url(#grad-${selectedMetric})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
