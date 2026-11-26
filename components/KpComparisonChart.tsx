"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { KpComparisonData } from "@/types";
import { GeomagneticShieldIcon } from "@/components/SpaceIcons";

interface KpComparisonChartProps {
  comparison: KpComparisonData | null;
}

interface MergedKpPoint {
  ts: number;
  localLabel: string;
  utcLabel: string;
  kp3h?: number;
  kp6h?: number;
  noaaKp?: number;
  noaaType?: string;
}

interface KpTooltipPayload {
  payload?: MergedKpPoint;
}

function KpTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: KpTooltipPayload[];
}) {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="min-w-[195px] rounded-xl border border-slate-700/80 bg-slate-950/95 px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1.5 text-[10px] text-slate-400 tabular-nums">
        <span>{pt.localLabel}</span>
        <span>{pt.utcLabel}</span>
      </div>
      <div className="mt-2 space-y-1.5 tabular-nums">
        {pt.kp3h != null && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              PRISM +3h
            </span>
            <strong className="text-white">{pt.kp3h.toFixed(2)}</strong>
          </div>
        )}
        {pt.kp6h != null && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-sky-300">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              PRISM +6h
            </span>
            <strong className="text-white">{pt.kp6h.toFixed(2)}</strong>
          </div>
        )}
        {pt.noaaKp != null && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-amber-300">
              <span className="h-2 w-2 rounded-sm bg-amber-400" />
              NOAA {pt.noaaType || "Kp"}
            </span>
            <strong className="text-white">{pt.noaaKp.toFixed(2)}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

export default function KpComparisonChart({ comparison }: KpComparisonChartProps) {
  const merged = useMemo<MergedKpPoint[]>(() => {
    if (!comparison) return [];
    const byHour = new Map<number, MergedKpPoint>();

    const ensurePoint = (iso: string) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return null;
      const ts = Math.floor(d.getTime() / 3600_000) * 3600_000;
      let existing = byHour.get(ts);
      if (!existing) {
        existing = {
          ts,
          localLabel: d.toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }),
          utcLabel: d.toISOString().slice(11, 16) + "Z",
        };
        byHour.set(ts, existing);
      }
      return existing;
    };

    for (const p of comparison.prism_3h || []) {
      const pt = ensurePoint(p.time_iso);
      if (pt) pt.kp3h = Number(p.kp_pred);
    }
    for (const p of comparison.prism_6h || []) {
      const pt = ensurePoint(p.time_iso);
      if (pt) pt.kp6h = Number(p.kp_pred);
    }

    const predTimes = Array.from(byHour.keys());
    const minTs = predTimes.length ? Math.min(...predTimes) - 6 * 3600_000 : 0;
    const maxTs = predTimes.length ? Math.max(...predTimes) + 9 * 3600_000 : Infinity;

    for (const n of comparison.noaa_kp || []) {
      const d = new Date(n.time_iso);
      if (Number.isNaN(d.getTime())) continue;
      const ts = Math.floor(d.getTime() / 3600_000) * 3600_000;
      if (predTimes.length && (ts < minTs || ts > maxTs)) continue;
      const pt = ensurePoint(n.time_iso);
      if (pt) {
        pt.noaaKp = Number(n.kp);
        pt.noaaType = n.observed || undefined;
      }
    }

    return Array.from(byHour.values()).sort((a, b) => a.ts - b.ts);
  }, [comparison]);

  const latest3h = comparison?.prism_3h?.at(-1)?.kp_pred;
  const latest6h = comparison?.prism_6h?.at(-1)?.kp_pred;
  const peakNoaa = useMemo(() => {
    const vals = merged.map((m) => m.noaaKp).filter((v): v is number => v != null);
    return vals.length ? Math.max(...vals) : null;
  }, [merged]);

  return (
    <div className="ops-panel ops-panel-3d flex h-full flex-col rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/12 text-emerald-300">
            <GeomagneticShieldIcon className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
              Kp Forecast vs NOAA Observations
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Sliding window TCN predictions against official 3h NOAA Kp bins
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
          <span className="ops-inset inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            +3h{" "}
            <strong className="text-white">
              {latest3h != null ? latest3h.toFixed(2) : "Pending"}
            </strong>
          </span>
          <span className="ops-inset inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-slate-300">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            +6h{" "}
            <strong className="text-white">
              {latest6h != null ? latest6h.toFixed(2) : "Pending"}
            </strong>
          </span>
          <span className="ops-inset inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-slate-300">
            <span className="h-2 w-2 rounded-sm bg-amber-400" />
            NOAA Peak{" "}
            <strong className="text-white">
              {peakNoaa != null ? peakNoaa.toFixed(2) : "Pending"}
            </strong>
          </span>
        </div>
      </div>

      <div className="mt-4 min-h-[250px] w-full flex-1">
        {merged.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-500">
            Run Sync to populate multi-hour Kp predictions.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minHeight={250}>
            <ComposedChart
              data={merged}
              margin={{ top: 14, right: 18, left: -16, bottom: 2 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(148, 163, 184, 0.08)"
                vertical={false}
              />
              <XAxis
                dataKey="localLabel"
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={{ stroke: "rgba(148, 163, 184, 0.15)" }}
                tickLine={false}
                minTickGap={28}
              />
              <YAxis
                domain={[0, 9]}
                ticks={[0, 2, 4, 5, 7, 9]}
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip content={<KpTooltip />} />
              <ReferenceLine
                y={5}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                strokeOpacity={0.65}
                label={{
                  value: "G1 Storm (Kp 5)",
                  position: "insideTopLeft",
                  fill: "#f59e0b",
                  fontSize: 10,
                }}
              />
              <ReferenceLine
                y={7}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                strokeOpacity={0.55}
                label={{
                  value: "G3 Strong (Kp 7)",
                  position: "insideTopLeft",
                  fill: "#f43f5e",
                  fontSize: 10,
                }}
              />
              <Bar
                dataKey="noaaKp"
                fill="rgba(251, 191, 36, 0.35)"
                stroke="#fbbf24"
                strokeWidth={1}
                barSize={10}
                radius={[3, 3, 0, 0]}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="kp3h"
                stroke="#34d399"
                strokeWidth={2.4}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="kp6h"
                stroke="#38bdf8"
                strokeWidth={2}
                strokeDasharray="4 3"
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
