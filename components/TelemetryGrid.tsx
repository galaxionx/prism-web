"use client";

import { useId, useState } from "react";
import {
  Wind,
  Compass,
  Activity,
  Gauge,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { TelemetryData, HistoryPoint, MetricKey } from "@/types";

interface TelemetryGridProps {
  telemetry: TelemetryData | null;
  history: HistoryPoint[];
  selectedMetric: MetricKey;
  onSelectMetric: (metric: MetricKey) => void;
}

interface SparkPoint {
  value: number;
  timeIso: string;
}

function InteractiveSparkline({
  points,
  color,
  unit,
  decimals,
}: {
  points: SparkPoint[];
  color: string;
  unit: string;
  decimals: number;
}) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length < 2) {
    return (
      <div className="flex h-9 w-24 items-center justify-end text-[9px] text-slate-600">
        NO TREND
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 96;
  const h = 34;

  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w;
    const y = h - 4 - ((p.value - min) / range) * (h - 9);
    return { x, y, ...p };
  });

  const linePoints = coords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath = [
    `M 0,${h}`,
    ...coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`),
    `L ${w},${h} Z`,
  ].join(" ");

  const active = hoverIdx != null ? coords[hoverIdx] : coords[coords.length - 1];
  const isHovering = hoverIdx != null;

  return (
    <div
      className="relative flex flex-col items-end"
      onMouseLeave={() => setHoverIdx(null)}
    >
      {isHovering && active && (
        <div className="pointer-events-none -top-6 right-0 absolute z-10 whitespace-nowrap rounded border border-slate-700/90 bg-slate-950/95 px-1.5 py-0.5 text-[9px] font-medium text-slate-100 shadow-lg tabular-nums">
          {active.value.toFixed(decimals)} {unit} ·{" "}
          {active.timeIso.slice(11, 16)}Z
        </div>
      )}

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-9 w-24 overflow-visible"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
          const idx = Math.round(relX * (coords.length - 1));
          setHoverIdx(idx);
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill={`url(#${gradId})`} />

        <polyline
          fill="none"
          stroke={color}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePoints}
        />

        {active && (
          <>
            {isHovering && (
              <line
                x1={active.x}
                y1={0}
                x2={active.x}
                y2={h}
                stroke="rgba(226, 232, 240, 0.25)"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
            )}
            <circle
              cx={active.x}
              cy={active.y}
              r={isHovering ? "3" : "2.4"}
              fill="#f8fafc"
              stroke={color}
              strokeWidth="1.6"
            />
          </>
        )}
      </svg>
    </div>
  );
}

export default function TelemetryGrid({
  telemetry,
  history,
  selectedMetric,
  onSelectMetric,
}: TelemetryGridProps) {
  const speed = telemetry?.flow_speed;
  const bz = telemetry?.bz_gse;
  const bt = telemetry?.bt;
  const pdyn = telemetry?.p_dyn;

  const getSeries = (key: MetricKey): SparkPoint[] =>
    history
      .slice(-16)
      .map((h) => ({
        value: Number(h[key]),
        timeIso: h.time_iso,
      }))
      .filter((pt) => Number.isFinite(pt.value));

  const getDelta = (series: SparkPoint[]) =>
    series.length >= 2
      ? series[series.length - 1].value - series[series.length - 2].value
      : null;

  const cards: {
    key: MetricKey;
    label: string;
    value: string;
    unit: string;
    decimals: number;
    status: string;
    tone: string;
    accentRing: string;
    iconBg: string;
    stroke: string;
    series: SparkPoint[];
    icon: typeof Wind;
  }[] = [
    {
      key: "flow_speed",
      label: "SOLAR WIND",
      value: speed != null ? speed.toFixed(1) : "---",
      unit: "km/s",
      decimals: 1,
      status:
        speed == null
          ? "AWAITING"
          : speed >= 600
          ? "HIGH SPEED STREAM"
          : speed >= 450
          ? "ELEVATED FLOW"
          : "AMBIENT WIND",
      tone:
        speed == null
          ? "text-slate-500"
          : speed >= 600
          ? "text-rose-400"
          : speed >= 450
          ? "text-amber-300"
          : "text-emerald-400",
      accentRing: "ring-1 ring-sky-400/50 border-sky-400/40",
      iconBg: "bg-sky-500/12 text-sky-300 border-sky-500/30",
      stroke: "#38bdf8",
      series: getSeries("flow_speed"),
      icon: Wind,
    },
    {
      key: "bz_gse",
      label: "IMF BZ (GSE)",
      value: bz != null ? `${bz >= 0 ? "+" : ""}${bz.toFixed(2)}` : "---",
      unit: "nT",
      decimals: 2,
      status:
        bz == null
          ? "AWAITING"
          : bz <= -5
          ? "SOUTHWARD COUPLING"
          : bz < 0
          ? "WEAK SOUTHWARD"
          : "NORTHWARD SHIELD",
      tone:
        bz == null
          ? "text-slate-500"
          : bz <= -5
          ? "text-rose-400"
          : bz < 0
          ? "text-amber-300"
          : "text-emerald-400",
      accentRing: "ring-1 ring-emerald-400/50 border-emerald-400/40",
      iconBg: "bg-emerald-500/12 text-emerald-300 border-emerald-500/30",
      stroke: "#34d399",
      series: getSeries("bz_gse"),
      icon: Compass,
    },
    {
      key: "bt",
      label: "TOTAL FIELD BT",
      value: bt != null ? bt.toFixed(2) : "---",
      unit: "nT",
      decimals: 2,
      status:
        bt == null
          ? "AWAITING"
          : bt >= 15
          ? "STRONG IMF"
          : bt >= 10
          ? "ENHANCED IMF"
          : "NOMINAL IMF",
      tone:
        bt == null
          ? "text-slate-500"
          : bt >= 15
          ? "text-rose-400"
          : bt >= 10
          ? "text-amber-300"
          : "text-indigo-400",
      accentRing: "ring-1 ring-indigo-400/50 border-indigo-400/40",
      iconBg: "bg-indigo-500/12 text-indigo-300 border-indigo-500/30",
      stroke: "#818cf8",
      series: getSeries("bt"),
      icon: Activity,
    },
    {
      key: "p_dyn",
      label: "DYN PRESSURE",
      value: pdyn != null ? pdyn.toFixed(2) : "---",
      unit: "nPa",
      decimals: 2,
      status:
        pdyn == null
          ? "AWAITING"
          : pdyn >= 5
          ? "COMPRESSION PULSE"
          : pdyn >= 2.5
          ? "MODERATE LOAD"
          : "LOW PRESSURE",
      tone:
        pdyn == null
          ? "text-slate-500"
          : pdyn >= 5
          ? "text-rose-400"
          : pdyn >= 2.5
          ? "text-amber-300"
          : "text-amber-400",
      accentRing: "ring-1 ring-amber-400/50 border-amber-400/40",
      iconBg: "bg-amber-500/12 text-amber-300 border-amber-500/30",
      stroke: "#fbbf24",
      series: getSeries("p_dyn"),
      icon: Gauge,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const delta = getDelta(card.series);
        const isSelected = selectedMetric === card.key;

        return (
          <div
            key={card.key}
            role="button"
            tabIndex={0}
            onClick={() => onSelectMetric(card.key)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectMetric(card.key);
              }
            }}
            className={`ops-panel ops-panel-interactive rounded-2xl p-4 text-left ${
              isSelected ? card.accentRing : ""
            }`}
            title={`Inspect ${card.label} in the telemetry chart below`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-[0.14em] text-slate-400">
                {card.label}
              </span>
              <span className={`rounded-md border p-1 ${card.iconBg}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="mt-2.5 flex items-end justify-between gap-2">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-white tabular-nums">
                  {card.value}
                </span>
                <span className="text-[11px] text-slate-400">{card.unit}</span>
              </div>
              <InteractiveSparkline
                points={card.series}
                color={card.stroke}
                unit={card.unit}
                decimals={card.decimals}
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-800/70 pt-2">
              <span className={`text-[9px] font-semibold tracking-wider ${card.tone}`}>
                {card.status}
              </span>
              {delta != null && (
                <span
                  className={`inline-flex items-center gap-0.5 text-[10px] font-medium tabular-nums ${
                    delta >= 0 ? "text-slate-300" : "text-slate-400"
                  }`}
                >
                  {delta >= 0 ? (
                    <TrendingUp className="h-3 w-3 text-sky-400" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-rose-400" />
                  )}
                  {delta >= 0 ? "+" : ""}
                  {delta.toFixed(1)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
