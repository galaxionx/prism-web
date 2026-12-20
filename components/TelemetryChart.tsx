"use client";

import { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { BarChart3, AreaChart as AreaIcon, Layers2 } from "lucide-react";
import { HistoryPoint, MetricKey, WindowHours } from "@/types";

interface TelemetryChartProps {
  history: HistoryPoint[];
  selectedMetric: MetricKey;
  onSelectMetric: (metric: MetricKey) => void;
}

type ChartMode = "area" | "bars" | "dual";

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
    label: "IMF Bz GSE",
    short: "IMF Bz",
    unit: "nT",
    stroke: "#10b981",
    refLine: { y: 0, label: "0 nT Southward Gate", color: "#f43f5e" },
  },
  flow_speed: {
    label: "Solar Wind Speed",
    short: "Wind Speed",
    unit: "km/s",
    stroke: "#06b6d4",
    refLine: { y: 500, label: "500 km/s High Speed", color: "#f59e0b" },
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

function formatTimeTick(ts: number): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function computeMetricDomain(
  metric: MetricKey,
  vals: number[]
): [number, number] {
  if (!vals.length) return [0, 1];
  const min = Math.min(...vals);
  const max = Math.max(...vals);

  if (metric === "bz_gse") {
    const lo = Math.floor(Math.min(-1, min - 0.5));
    const hi = Math.ceil(Math.max(1, max + 0.5));
    return [lo, hi];
  }
  if (metric === "flow_speed") {
    const lo = Math.max(0, Math.floor((min - 15) / 10) * 10);
    const hi = Math.ceil((max + 15) / 10) * 10;
    return [lo, Math.max(lo + 20, hi)];
  }
  if (metric === "bt") {
    const lo = Math.max(0, Math.floor((min - 0.5) * 2) / 2);
    const hi = Math.ceil((max + 0.5) * 2) / 2;
    return [lo, Math.max(lo + 1, hi)];
  }
  const hi = Math.max(1.5, Math.ceil((max + 0.25) * 2) / 2);
  return [0, hi];
}

interface TooltipPayloadItem {
  value?: number;
  dataKey?: string;
  color?: string;
  payload?: HistoryPoint & {
    ts: number;
    localTimeLabel: string;
    utcLabel: string;
  };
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
    <div className="min-w-[190px] rounded-xl border border-white/[0.12] bg-[#0B0D11] px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-1.5 text-[10px] text-slate-400 tabular-nums">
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
  const [chartMode, setChartMode] = useState<ChartMode>("area");
  const cfg = METRICS[selectedMetric];

  const chartData = useMemo(() => {
    const sliced = history.slice(-windowHrs);
    return sliced.map((pt, idx) => {
      const d = new Date(pt.time_iso);
      const valid = !Number.isNaN(d.getTime());
      const ts = valid ? d.getTime() : idx * 3600_000;
      const localTimeLabel = valid
        ? formatTimeTick(ts)
        : pt.time_iso.slice(11, 16);
      const utcLabel = valid ? d.toISOString().slice(11, 16) + "Z" : "Pending";
      return { ...pt, ts, localTimeLabel, utcLabel };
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

  const metricDomain = useMemo(() => {
    const vals = chartData
      .map((d) => Number(d[selectedMetric]))
      .filter(Number.isFinite);
    return computeMetricDomain(selectedMetric, vals);
  }, [chartData, selectedMetric]);

  const dualDomains = useMemo(() => {
    const bzVals = chartData.map((d) => Number(d.bz_gse)).filter(Number.isFinite);
    const speedVals = chartData
      .map((d) => Number(d.flow_speed))
      .filter(Number.isFinite);
    return {
      bz: computeMetricDomain("bz_gse", bzVals),
      speed: computeMetricDomain("flow_speed", speedVals),
    };
  }, [chartData]);

  const bzZeroOffset = useMemo(() => {
    const [lo, hi] = selectedMetric === "bz_gse" ? metricDomain : dualDomains.bz;
    if (hi <= 0) return 0;
    if (lo >= 0) return 1;
    return hi / (hi - lo);
  }, [selectedMetric, metricDomain, dualDomains.bz]);

  const showRefLine =
    cfg.refLine != null &&
    cfg.refLine.y >= metricDomain[0] &&
    cfg.refLine.y <= metricDomain[1];

  const latestTs =
    chartData.length > 0 ? chartData[chartData.length - 1].ts : undefined;

  return (
    <div className="ops-panel ops-panel-3d flex flex-1 flex-col rounded-2xl p-5">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
              Solar Wind Telemetry
            </h3>
            <span className="rounded border border-white/[0.08] bg-[#111318] px-2 py-0.5 text-[10px] font-medium text-slate-400">
              {chartMode === "dual"
                ? "Bz & Wind Coupling"
                : `${cfg.label} (${cfg.unit})`}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            L1 active spacecraft OMNI cadence time series
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chart Mode Switcher */}
          <div className="ops-inset flex gap-0.5 rounded-lg p-1">
            {(
              [
                { id: "area", label: "Area", Icon: AreaIcon },
                { id: "bars", label: "Bars", Icon: BarChart3 },
                { id: "dual", label: "Dual", Icon: Layers2 },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setChartMode(id)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                  chartMode === id
                    ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Window Hours */}
          <div className="ops-inset flex gap-0.5 rounded-lg p-1">
            {([6, 12, 24] as WindowHours[]).map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => setWindowHrs(hrs)}
                className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                  windowHrs === hrs
                    ? "bg-white/[0.08] text-white ring-1 ring-white/[0.14]"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                {hrs}H
              </button>
            ))}
          </div>

          {chartMode !== "dual" && (
            <div className="ops-inset flex flex-wrap gap-0.5 rounded-lg p-1">
              {(Object.keys(METRICS) as MetricKey[]).map((key) => {
                const active = selectedMetric === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectMetric(key)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? "bg-white/[0.08] text-white ring-1 ring-white/[0.14]"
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

      {stats && chartMode !== "dual" && (
        <div className="mt-3.5 flex flex-wrap gap-2 text-[11px] tabular-nums">
          <span className="ops-inset rounded-md px-2.5 py-1 text-slate-400">
            Min <strong className="ml-1 text-slate-200">{stats.min.toFixed(2)}</strong>
          </span>
          <span className="ops-inset rounded-md px-2.5 py-1 text-slate-400">
            Avg <strong className="ml-1 text-slate-200">{stats.avg.toFixed(2)}</strong>
          </span>
          <span className="ops-inset rounded-md px-2.5 py-1 text-slate-400">
            Peak <strong className="ml-1 text-slate-200">{stats.max.toFixed(2)}</strong>
          </span>
          <span className="ops-inset rounded-md px-2.5 py-1 text-slate-400">
            Latest{" "}
            <strong className="ml-1 text-white">
              {stats.latest.toFixed(2)} {cfg.unit}
            </strong>
          </span>
        </div>
      )}

      <div className="mt-4 min-h-[300px] w-full flex-1">
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-500">
            No history available yet.
          </div>
        ) : chartMode === "dual" ? (
          <ResponsiveContainer width="100%" height="100%" minHeight={300}>
            <ComposedChart
              data={chartData}
              margin={{ top: 18, right: 16, left: -12, bottom: 2 }}
            >
              <defs>
                <linearGradient id="grad-dual-bz" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.36} />
                  <stop offset={bzZeroOffset} stopColor="#10b981" stopOpacity={0.04} />
                  <stop offset={bzZeroOffset} stopColor="#f43f5e" stopOpacity={0.06} />
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.32} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255, 255, 255, 0.07)"
                vertical={false}
              />
              <XAxis
                dataKey="ts"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(v) => formatTimeTick(Number(v))}
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={{ stroke: "rgba(255, 255, 255, 0.12)" }}
                tickLine={false}
                minTickGap={34}
              />
              <YAxis
                yAxisId="bz"
                domain={dualDomains.bz}
                tick={{ fill: "#34d399", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <YAxis
                yAxisId="speed"
                orientation="right"
                domain={dualDomains.speed}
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
              {latestTs != null && (
                <ReferenceLine
                  yAxisId="bz"
                  x={latestTs}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  strokeWidth={1.3}
                  label={{
                    position: "insideTopRight",
                    value: "NOW",
                    fill: "#f43f5e",
                    fontSize: 10,
                    offset: 6,
                  }}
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
        ) : chartMode === "bars" ? (
          <ResponsiveContainer width="100%" height="100%" minHeight={300}>
            <BarChart
              data={chartData}
              margin={{ top: 18, right: 28, left: -12, bottom: 2 }}
            >
              <defs>
                <linearGradient
                  id={`bar-${selectedMetric}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={cfg.stroke} stopOpacity={0.95} />
                  <stop offset="100%" stopColor={cfg.stroke} stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255, 255, 255, 0.07)"
                vertical={false}
              />
              <XAxis
                dataKey="ts"
                tickFormatter={(v) => formatTimeTick(Number(v))}
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={{ stroke: "rgba(255, 255, 255, 0.12)" }}
                tickLine={false}
                minTickGap={34}
              />
              <YAxis
                domain={metricDomain}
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
              {showRefLine && cfg.refLine && (
                <ReferenceLine
                  y={cfg.refLine.y}
                  stroke={cfg.refLine.color}
                  strokeDasharray="4 4"
                  strokeOpacity={0.65}
                  label={{
                    value: cfg.refLine.label,
                    position: "insideBottomLeft",
                    fill: cfg.refLine.color,
                    fontSize: 10,
                    dy: -4,
                  }}
                />
              )}
              {latestTs != null && (
                <ReferenceLine
                  x={latestTs}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  strokeWidth={1.4}
                  label={{
                    position: "insideTopRight",
                    value: "NOW",
                    fill: "#f43f5e",
                    fontSize: 10,
                    offset: 6,
                  }}
                />
              )}
              <Bar
                dataKey={selectedMetric}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              >
                {chartData.map((entry) => {
                  const isSouthward =
                    selectedMetric === "bz_gse" && Number(entry.bz_gse) < 0;
                  return (
                    <Cell
                      key={entry.ts}
                      fill={
                        isSouthward
                          ? "rgba(244, 63, 94, 0.72)"
                          : `url(#bar-${selectedMetric})`
                      }
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minHeight={300}>
            <AreaChart
              data={chartData}
              margin={{ top: 18, right: 28, left: -12, bottom: 2 }}
            >
              <defs>
                {selectedMetric === "bz_gse" ? (
                  <linearGradient id="grad-bz_gse" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.44} />
                    <stop offset={bzZeroOffset} stopColor="#10b981" stopOpacity={0.05} />
                    <stop offset={bzZeroOffset} stopColor="#f43f5e" stopOpacity={0.08} />
                    <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.38} />
                  </linearGradient>
                ) : (
                  <linearGradient
                    id={`grad-${selectedMetric}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor={cfg.stroke} stopOpacity={0.44} />
                    <stop offset="95%" stopColor={cfg.stroke} stopOpacity={0.02} />
                  </linearGradient>
                )}
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255, 255, 255, 0.07)"
                vertical={false}
              />
              <XAxis
                dataKey="ts"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(v) => formatTimeTick(Number(v))}
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={{ stroke: "rgba(255, 255, 255, 0.12)" }}
                tickLine={false}
                minTickGap={34}
              />
              <YAxis
                domain={metricDomain}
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
              {showRefLine && cfg.refLine && (
                <ReferenceLine
                  y={cfg.refLine.y}
                  stroke={cfg.refLine.color}
                  strokeDasharray="4 4"
                  strokeOpacity={0.65}
                  label={{
                    value: cfg.refLine.label,
                    position: "insideBottomLeft",
                    fill: cfg.refLine.color,
                    fontSize: 10,
                    dy: -4,
                  }}
                />
              )}
              {latestTs != null && (
                <ReferenceLine
                  x={latestTs}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  strokeWidth={1.4}
                  label={{
                    position: "insideTopRight",
                    value: "NOW",
                    fill: "#f43f5e",
                    fontSize: 10,
                    offset: 6,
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
