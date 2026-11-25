"use client";

import { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { HistoryPoint } from "@/types";

interface TelemetryChartProps {
  history: HistoryPoint[];
}

type MetricKey = "bz_gse" | "flow_speed" | "bt" | "p_dyn";
type WindowHours = 6 | 12 | 24;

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
  },
};

export default function TelemetryChart({ history }: TelemetryChartProps) {
  const [metric, setMetric] = useState<MetricKey>("bz_gse");
  const [windowHrs, setWindowHrs] = useState<WindowHours>(24);
  const cfg = METRICS[metric];

  const chartData = useMemo(() => {
    const sliced = history.slice(-windowHrs);
    return sliced.map((pt) => {
      const d = new Date(pt.time_iso);
      const localTimeLabel = Number.isNaN(d.getTime())
        ? pt.time_iso.slice(11, 16)
        : d.toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          });
      return { ...pt, localTimeLabel };
    });
  }, [history, windowHrs]);

  const stats = useMemo(() => {
    const vals = chartData.map((d) => Number(d[metric])).filter(Number.isFinite);
    if (!vals.length) return null;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return { min, avg, max };
  }, [chartData, metric]);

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
            L1 OMNI-equivalent cadence · {cfg.label} ({cfg.unit})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950/80 p-1">
            {(Object.keys(METRICS) as MetricKey[]).map((key) => {
              const active = metric === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMetric(key)}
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
        </div>
      </div>

      {stats && (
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
        </div>
      )}

      <div className="mt-4 min-h-[320px] w-full flex-1">
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-500">
            No history available yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minHeight={320}>
            <AreaChart
              data={chartData}
              margin={{ top: 14, right: 16, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id={`grad-${metric}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={cfg.stroke} stopOpacity={0.38} />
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
                contentStyle={{
                  backgroundColor: "rgba(8, 12, 24, 0.96)",
                  border: "1px solid rgba(148, 163, 184, 0.24)",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#f8fafc",
                  boxShadow: "0 12px 30px rgba(0,0,0,0.6)",
                }}
                formatter={(value: unknown) => {
                  const num = typeof value === "number" ? value : Number(value);
                  return [
                    Number.isFinite(num) ? `${num.toFixed(2)} ${cfg.unit}` : "—",
                    cfg.label,
                  ];
                }}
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
                dataKey={metric}
                stroke={cfg.stroke}
                strokeWidth={2.4}
                fillOpacity={1}
                fill={`url(#grad-${metric})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}