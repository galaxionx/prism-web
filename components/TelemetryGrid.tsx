"use client";

import { Wind, Compass, Activity, Gauge, TrendingUp, TrendingDown } from "lucide-react";
import { TelemetryData, HistoryPoint } from "@/types";

interface TelemetryGridProps {
  telemetry: TelemetryData | null;
  history: HistoryPoint[];
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 84;
  const h = 24;

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-6 w-20 overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export default function TelemetryGrid({ telemetry, history }: TelemetryGridProps) {
  const speed = telemetry?.flow_speed;
  const bz = telemetry?.bz_gse;
  const bt = telemetry?.bt;
  const pdyn = telemetry?.p_dyn;

  const getSeries = (key: keyof Pick<HistoryPoint, "flow_speed" | "bz_gse" | "bt" | "p_dyn">) =>
    history.slice(-12).map((h) => Number(h[key])).filter((n) => Number.isFinite(n));

  const getDelta = (series: number[]) =>
    series.length >= 2 ? series[series.length - 1] - series[series.length - 2] : null;

  const cards = [
    {
      label: "SOLAR WIND",
      value: speed != null ? speed.toFixed(1) : "---",
      unit: "km/s",
      status:
        speed == null ? "AWAITING" : speed >= 600 ? "HIGH SPEED STREAM" : speed >= 450 ? "ELEVATED FLOW" : "AMBIENT WIND",
      tone:
        speed == null ? "text-slate-500" : speed >= 600 ? "text-rose-400" : speed >= 450 ? "text-amber-300" : "text-emerald-400",
      stroke: "#38bdf8",
      series: getSeries("flow_speed"),
      icon: Wind,
    },
    {
      label: "IMF BZ (GSE)",
      value: bz != null ? `${bz >= 0 ? "+" : ""}${bz.toFixed(2)}` : "---",
      unit: "nT",
      status:
        bz == null ? "AWAITING" : bz <= -5 ? "SOUTHWARD COUPLING" : bz < 0 ? "WEAK SOUTHWARD" : "NORTHWARD SHIELD",
      tone:
        bz == null ? "text-slate-500" : bz <= -5 ? "text-rose-400" : bz < 0 ? "text-amber-300" : "text-emerald-400",
      stroke: "#34d399",
      series: getSeries("bz_gse"),
      icon: Compass,
    },
    {
      label: "TOTAL FIELD BT",
      value: bt != null ? bt.toFixed(2) : "---",
      unit: "nT",
      status:
        bt == null ? "AWAITING" : bt >= 15 ? "STRONG IMF" : bt >= 10 ? "ENHANCED IMF" : "NOMINAL IMF",
      tone:
        bt == null ? "text-slate-500" : bt >= 15 ? "text-rose-400" : bt >= 10 ? "text-amber-300" : "text-indigo-400",
      stroke: "#818cf8",
      series: getSeries("bt"),
      icon: Activity,
    },
    {
      label: "DYN PRESSURE",
      value: pdyn != null ? pdyn.toFixed(2) : "---",
      unit: "nPa",
      status:
        pdyn == null ? "AWAITING" : pdyn >= 5 ? "COMPRESSION PULSE" : pdyn >= 2.5 ? "MODERATE LOAD" : "LOW PRESSURE",
      tone:
        pdyn == null ? "text-slate-500" : pdyn >= 5 ? "text-rose-400" : pdyn >= 2.5 ? "text-amber-300" : "text-amber-400",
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
        return (
          <div key={card.label} className="ops-panel rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-[0.14em] text-slate-400">
                {card.label}
              </span>
              <Icon className="h-3.5 w-3.5 text-slate-500" />
            </div>

            <div className="mt-2.5 flex items-end justify-between gap-2">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-white tabular-nums">
                  {card.value}
                </span>
                <span className="text-[11px] text-slate-400">{card.unit}</span>
              </div>
              <Sparkline data={card.series} color={card.stroke} />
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