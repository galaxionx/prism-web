"use client";

import { useId, useState } from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { TelemetryData, HistoryPoint, MetricKey } from "@/types";
import {
  SolarWindIcon,
  ImfCompassIcon,
  MagneticFieldIcon,
  PressurePulseIcon,
} from "@/components/SpaceIcons";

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

function buildSmoothPath(coords: { x: number; y: number }[]) {
  if (coords.length < 2) return "";
  let d = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${midX},${p0.y.toFixed(1)} ${midX},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  }
  return d;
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
      <div className="flex h-10 w-24 items-center justify-end text-[9px] text-slate-600">
        No trend
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 96;
  const h = 36;

  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w;
    const y = h - 4 - ((p.value - min) / range) * (h - 10);
    return { x, y, ...p };
  });

  const linePath = buildSmoothPath(coords);
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;
  const active = hoverIdx != null ? coords[hoverIdx] : coords[coords.length - 1];
  const isHovering = hoverIdx != null;

  return (
    <div
      className="relative flex flex-col items-end"
      onMouseLeave={() => setHoverIdx(null)}
    >
      {isHovering && active && (
        <div className="pointer-events-none absolute -top-7 right-0 z-10 whitespace-nowrap rounded-md border border-slate-700/90 bg-slate-950/95 px-2 py-0.5 text-[9px] font-semibold text-slate-100 shadow-lg tabular-nums">
          {active.value.toFixed(decimals)} {unit} at {active.timeIso.slice(11, 16)}Z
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
            <stop offset="0%" stopColor={color} stopOpacity="0.38" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill={`url(#${gradId})`} />

        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {active && (
          <>
            {isHovering && (
              <line
                x1={active.x}
                y1={0}
                x2={active.x}
                y2={h}
                stroke="rgba(226, 232, 240, 0.28)"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
            )}
            <circle
              cx={active.x}
              cy={active.y}
              r={isHovering ? "3.2" : "2.5"}
              fill="#f8fafc"
              stroke={color}
              strokeWidth="1.7"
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

  const cards = [
    {
      key: "flow_speed" as MetricKey,
      label: "Solar Wind",
      value: speed != null ? speed.toFixed(1) : "0.0",
      unit: "km/s",
      decimals: 1,
      status:
        speed == null
          ? "Awaiting"
          : speed >= 600
          ? "High Speed Stream"
          : speed >= 450
          ? "Elevated Flow"
          : "Ambient Wind",
      tone:
        speed == null
          ? "text-slate-500"
          : speed >= 600
          ? "text-rose-400"
          : speed >= 450
          ? "text-amber-300"
          : "text-emerald-400",
      accentRing: "ring-1 ring-sky-400/50 border-sky-400/40",
      iconBg: "bg-sky-500/14 text-sky-300 border-sky-400/30",
      stroke: "#38bdf8",
      series: getSeries("flow_speed"),
      Icon: SolarWindIcon,
    },
    {
      key: "bz_gse" as MetricKey,
      label: "IMF Bz GSE",
      value: bz != null ? `${bz >= 0 ? "+" : ""}${bz.toFixed(2)}` : "0.00",
      unit: "nT",
      decimals: 2,
      status:
        bz == null
          ? "Awaiting"
          : bz <= -5
          ? "Southward Coupling"
          : bz < 0
          ? "Weak Southward"
          : "Northward Shield",
      tone:
        bz == null
          ? "text-slate-500"
          : bz <= -5
          ? "text-rose-400"
          : bz < 0
          ? "text-amber-300"
          : "text-emerald-400",
      accentRing: "ring-1 ring-emerald-400/50 border-emerald-400/40",
      iconBg: "bg-emerald-500/14 text-emerald-300 border-emerald-400/30",
      stroke: "#34d399",
      series: getSeries("bz_gse"),
      Icon: ImfCompassIcon,
    },
    {
      key: "bt" as MetricKey,
      label: "Total Field Bt",
      value: bt != null ? bt.toFixed(2) : "0.00",
      unit: "nT",
      decimals: 2,
      status:
        bt == null
          ? "Awaiting"
          : bt >= 15
          ? "Strong IMF"
          : bt >= 10
          ? "Enhanced IMF"
          : "Nominal IMF",
      tone:
        bt == null
          ? "text-slate-500"
          : bt >= 15
          ? "text-rose-400"
          : bt >= 10
          ? "text-amber-300"
          : "text-indigo-400",
      accentRing: "ring-1 ring-indigo-400/50 border-indigo-400/40",
      iconBg: "bg-indigo-500/14 text-indigo-300 border-indigo-400/30",
      stroke: "#818cf8",
      series: getSeries("bt"),
      Icon: MagneticFieldIcon,
    },
    {
      key: "p_dyn" as MetricKey,
      label: "Dyn Pressure",
      value: pdyn != null ? pdyn.toFixed(2) : "0.00",
      unit: "nPa",
      decimals: 2,
      status:
        pdyn == null
          ? "Awaiting"
          : pdyn >= 5
          ? "Compression Pulse"
          : pdyn >= 2.5
          ? "Moderate Load"
          : "Low Pressure",
      tone:
        pdyn == null
          ? "text-slate-500"
          : pdyn >= 5
          ? "text-rose-400"
          : pdyn >= 2.5
          ? "text-amber-300"
          : "text-amber-400",
      accentRing: "ring-1 ring-amber-400/50 border-amber-400/40",
      iconBg: "bg-amber-500/14 text-amber-300 border-amber-400/30",
      stroke: "#fbbf24",
      series: getSeries("p_dyn"),
      Icon: PressurePulseIcon,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const { Icon } = card;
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
            className={`ops-panel ops-panel-3d ops-panel-interactive rounded-2xl p-4 text-left ${
              isSelected ? card.accentRing : ""
            }`}
            title={`Inspect ${card.label} in the chart`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wide text-slate-300">
                {card.label}
              </span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg border shadow-inner ${card.iconBg}`}
              >
                <Icon className="h-4 w-4" />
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
              <span className={`text-[10px] font-semibold ${card.tone}`}>
                {card.status}
              </span>
              {delta != null && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${
                    delta >= 0 ? "text-sky-300" : "text-rose-300"
                  }`}
                >
                  {delta >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {delta >= 0 ? "+" : ""}
                  {delta.toFixed(card.decimals)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
