"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  Cell,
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
  telemetryTime?: string;
  kpVersion?: string;
}

interface MergedKpPoint {
  ts: number;
  localLabel: string;
  localFullLabel: string;
  utcLabel: string;
  kp1h?: number;
  kp1hQ10?: number;
  kp1hQ75?: number;
  kp1hQ90?: number;
  issue1hUtc?: string;
  kp3h?: number;
  kp3hQ10?: number;
  kp3hQ75?: number;
  kp3hQ90?: number;
  kp3hRange?: [number, number];
  kp6h?: number;
  kp6hQ10?: number;
  kp6hQ75?: number;
  kp6hQ90?: number;
  kp6hRange?: [number, number];
  issue3hUtc?: string;
  issue6hUtc?: string;
  noaaKp?: number;
  noaaType?: string;
}

interface KpTooltipPayload {
  payload?: MergedKpPoint;
}

function formatAxisTick(ts: number): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatNoaaLabel(kind?: string): string {
  if (!kind) return "NOAA Kp";
  const lower = kind.toLowerCase();
  if (lower === "observed") return "NOAA Observed";
  if (lower === "estimated") return "NOAA Estimated";
  if (lower === "predicted") return "NOAA Predicted";
  return `NOAA ${kind}`;
}

function getNoaaBarStyle(kind?: string): { fill: string; stroke: string } {
  const lower = (kind || "observed").toLowerCase();
  if (lower === "predicted") {
    return { fill: "rgba(148, 163, 184, 0.16)", stroke: "#64748b" };
  }
  if (lower === "estimated") {
    return { fill: "rgba(245, 158, 11, 0.24)", stroke: "#f59e0b" };
  }
  return { fill: "rgba(251, 191, 36, 0.48)", stroke: "#fbbf24" };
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
    <div className="min-w-[220px] rounded-xl border border-white/[0.12] bg-[#0B0D11] px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-1.5 text-[10px] text-slate-400 tabular-nums">
        <span>{pt.localFullLabel}</span>
        <span>{pt.utcLabel}</span>
      </div>
      <div className="mt-2 space-y-1.5 tabular-nums">
        {pt.kp1h != null && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-purple-300">
              <span className="h-2 w-2 rounded-full bg-purple-400" />
              PRISM +1h{" "}
              {pt.issue1hUtc && (
                <span className="text-[9px] text-slate-500">
                  (from {pt.issue1hUtc})
                </span>
              )}
            </span>
            <strong className="text-white">
              {pt.kp1h.toFixed(2)}
              {pt.kp1hQ10 != null && pt.kp1hQ90 != null && (
                <span className="ml-1.5 text-[9px] font-normal text-purple-300/80">
                  [{pt.kp1hQ10.toFixed(2)}–{pt.kp1hQ90.toFixed(2)}]
                </span>
              )}
            </strong>
          </div>
        )}
        {pt.kp3h != null && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              PRISM +3h{" "}
              {pt.issue3hUtc && (
                <span className="text-[9px] text-slate-500">
                  (from {pt.issue3hUtc})
                </span>
              )}
            </span>
            <strong className="text-white">
              {pt.kp3h.toFixed(2)}
              {pt.kp3hQ10 != null && pt.kp3hQ90 != null && (
                <span className="ml-1.5 text-[9px] font-normal text-emerald-300/80">
                  [{pt.kp3hQ10.toFixed(2)}–{pt.kp3hQ90.toFixed(2)}]
                </span>
              )}
            </strong>
          </div>
        )}
        {pt.kp6h != null && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-sky-300">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              PRISM +6h{" "}
              {pt.issue6hUtc && (
                <span className="text-[9px] text-slate-500">
                  (from {pt.issue6hUtc})
                </span>
              )}
            </span>
            <strong className="text-white">
              {pt.kp6h.toFixed(2)}
              {pt.kp6hQ10 != null && pt.kp6hQ90 != null && (
                <span className="ml-1.5 text-[9px] font-normal text-sky-300/80">
                  [{pt.kp6hQ10.toFixed(2)}–{pt.kp6hQ90.toFixed(2)}]
                </span>
              )}
            </strong>
          </div>
        )}
        {pt.noaaKp != null && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-amber-300">
              <span className="h-2 w-2 rounded-sm bg-amber-400" />
              {formatNoaaLabel(pt.noaaType)}
            </span>
            <strong className="text-white">{pt.noaaKp.toFixed(2)}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

export default function KpComparisonChart({
  comparison,
  telemetryTime,
  kpVersion,
}: KpComparisonChartProps) {
  const { merged, domainMin, domainMax, nowTs, peakNoaaObs, peakLabel, has1h } =
    useMemo(() => {
      if (!comparison) {
        return {
          merged: [] as MergedKpPoint[],
          domainMin: 0,
          domainMax: 0,
          nowTs: null as number | null,
          peakNoaaObs: null as number | null,
          peakLabel: "NOAA Obs Peak",
          has1h: false,
        };
      }

      const byHour = new Map<number, MergedKpPoint>();
      let minIssueTs: number | null = null;
      let maxIssueTs: number | null = null;
      let found1h = false;

      const ensurePoint = (targetTs: number) => {
        const d = new Date(targetTs);
        let existing = byHour.get(targetTs);
        if (!existing) {
          existing = {
            ts: targetTs,
            localLabel: formatAxisTick(targetTs),
            localFullLabel: d.toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            }),
            utcLabel: d.toISOString().slice(11, 16) + "Z",
          };
          byHour.set(targetTs, existing);
        }
        return existing;
      };

      // Optional +1h Hp60 forecast series (Kp v3.2) shifted to valid target timestamp
      for (const p of comparison.prism_1h || []) {
        const d = new Date(p.time_iso);
        if (Number.isNaN(d.getTime())) continue;
        const issueHour = Math.floor(d.getTime() / 3600_000) * 3600_000;
        if (minIssueTs == null || issueHour < minIssueTs) minIssueTs = issueHour;
        if (maxIssueTs == null || issueHour > maxIssueTs) maxIssueTs = issueHour;
        const targetTs = issueHour + 1 * 3600_000;
        const pt = ensurePoint(targetTs);
        pt.kp1h = Number(p.kp_pred);
        if (p.kp_q10 != null && p.kp_q90 != null) {
          pt.kp1hQ10 = Number(p.kp_q10);
          pt.kp1hQ90 = Number(p.kp_q90);
        }
        if (p.kp_q75 != null) pt.kp1hQ75 = Number(p.kp_q75);
        pt.issue1hUtc = new Date(issueHour).toISOString().slice(11, 16) + "Z";
        found1h = true;
      }

      // Shift issue-stamped PRISM forecasts (+3h / +6h) & conformal bounds to their valid target timestamps
      for (const p of comparison.prism_3h || []) {
        const d = new Date(p.time_iso);
        if (Number.isNaN(d.getTime())) continue;
        const issueHour = Math.floor(d.getTime() / 3600_000) * 3600_000;
        if (minIssueTs == null || issueHour < minIssueTs) minIssueTs = issueHour;
        if (maxIssueTs == null || issueHour > maxIssueTs) maxIssueTs = issueHour;
        const targetTs = issueHour + 3 * 3600_000;
        const pt = ensurePoint(targetTs);
        pt.kp3h = Number(p.kp_pred);
        if (p.kp_q10 != null && p.kp_q90 != null) {
          pt.kp3hQ10 = Number(p.kp_q10);
          pt.kp3hQ90 = Number(p.kp_q90);
          pt.kp3hRange = [pt.kp3hQ10, pt.kp3hQ90];
        }
        if (p.kp_q75 != null) pt.kp3hQ75 = Number(p.kp_q75);
        pt.issue3hUtc = new Date(issueHour).toISOString().slice(11, 16) + "Z";
      }

      for (const p of comparison.prism_6h || []) {
        const d = new Date(p.time_iso);
        if (Number.isNaN(d.getTime())) continue;
        const issueHour = Math.floor(d.getTime() / 3600_000) * 3600_000;
        if (minIssueTs == null || issueHour < minIssueTs) minIssueTs = issueHour;
        if (maxIssueTs == null || issueHour > maxIssueTs) maxIssueTs = issueHour;
        const targetTs = issueHour + 6 * 3600_000;
        const pt = ensurePoint(targetTs);
        pt.kp6h = Number(p.kp_pred);
        if (p.kp_q10 != null && p.kp_q90 != null) {
          pt.kp6hQ10 = Number(p.kp_q10);
          pt.kp6hQ90 = Number(p.kp_q90);
          pt.kp6hRange = [pt.kp6hQ10, pt.kp6hQ90];
        }
        if (p.kp_q75 != null) pt.kp6hQ75 = Number(p.kp_q75);
        pt.issue6hUtc = new Date(issueHour).toISOString().slice(11, 16) + "Z";
      }

      const predTargetTimes = Array.from(byHour.keys());
      const minWindowStart = minIssueTs ?? (predTargetTimes.length ? Math.min(...predTargetTimes) : 0);
      const maxTarget = predTargetTimes.length
        ? Math.max(...predTargetTimes)
        : Infinity;

      for (const n of comparison.noaa_kp || []) {
        const d = new Date(n.time_iso);
        if (Number.isNaN(d.getTime())) continue;
        const ts = Math.floor(d.getTime() / 3600_000) * 3600_000;
        // Restrict NOAA bars to [earliest issue/target window, latest target] so no far-future bars overhang
        if (
          predTargetTimes.length &&
          (ts < minWindowStart - 1800_000 || ts > maxTarget + 1800_000)
        ) {
          continue;
        }
        const pt = ensurePoint(ts);
        pt.noaaKp = Number(n.kp);
        pt.noaaType = n.observed || undefined;
      }

      const points = Array.from(byHour.values()).sort((a, b) => a.ts - b.ts);
      const firstTs = points.length ? points[0].ts : 0;
      const lastTs = points.length ? points[points.length - 1].ts : 0;

      let resolvedNow: number | null = maxIssueTs;
      if (telemetryTime) {
        const parsedNow = new Date(telemetryTime);
        if (!Number.isNaN(parsedNow.getTime())) {
          resolvedNow = Math.floor(parsedNow.getTime() / 3600_000) * 3600_000;
        }
      }
      if (resolvedNow != null && (resolvedNow < firstTs || resolvedNow > lastTs)) {
        resolvedNow = null;
      }

      const confirmedObs = points.filter(
        (m) => m.noaaKp != null && (m.noaaType || "observed").toLowerCase() === "observed"
      );
      const estFallback = points.filter(
        (m) => m.noaaKp != null && (m.noaaType || "").toLowerCase() !== "predicted"
      );
      const peakPool = confirmedObs.length ? confirmedObs : estFallback;
      const peakVal = peakPool.length
        ? Math.max(...peakPool.map((m) => m.noaaKp as number))
        : null;

      return {
        merged: points,
        domainMin: firstTs - 5400_000,
        domainMax: lastTs + 5400_000,
        nowTs: resolvedNow,
        peakNoaaObs: peakVal,
        peakLabel: confirmedObs.length ? "NOAA Obs Peak" : "NOAA Est Peak",
        has1h: found1h,
      };
    }, [comparison, telemetryTime]);

  const latest1h = comparison?.prism_1h?.at(-1)?.kp_pred;
  const latest3h = comparison?.prism_3h?.at(-1)?.kp_pred;
  const latest6h = comparison?.prism_6h?.at(-1)?.kp_pred;
  const versionTag = kpVersion || (has1h ? "Kp v3.2" : "Kp v2.1");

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
            <p className="mt-0.5 hidden text-[11px] text-slate-400 md:block">
              Target-aligned {versionTag}{" "}
              {has1h ? "+1h, +3h, and +6h" : "+3h and +6h"} horizons (P10–P90
              conformal ribbons) against 3h NOAA Kp bins
            </p>
          </div>
        </div>

        <div className="hidden flex-wrap items-center gap-2 text-[11px] tabular-nums md:flex">
          {has1h && (
            <span className="ops-inset inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-purple-400" />
              +1h{" "}
              <strong className="text-white">
                {latest1h != null ? latest1h.toFixed(2) : "Pending"}
              </strong>
            </span>
          )}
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
            {peakLabel}{" "}
            <strong className="text-white">
              {peakNoaaObs != null ? peakNoaaObs.toFixed(2) : "Pending"}
            </strong>
          </span>
        </div>
      </div>

      {/* Clean compact inline legend strictly on mobile (zero horizontal overflow) */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-300 md:hidden">
        {has1h && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-0.5 w-3 rounded bg-purple-400" />
            <span>PRISM +1h</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-0.5 w-3 rounded bg-emerald-400" />
          <span>PRISM +3h</span>
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-0.5 w-3 border-t-2 border-dashed border-sky-400" />
          <span>PRISM +6h</span>
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-xs border border-amber-400 bg-amber-400/45" />
          <span>NOAA Obs</span>
        </span>
      </div>

      {/* Full swatch legend frozen on desktop */}
      <div className="mt-2.5 hidden flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400 md:flex">
        {has1h && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 rounded bg-purple-400" />
            PRISM +1h (Hp60)
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded bg-emerald-400" />
          PRISM +3h Forecast
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 border-t-2 border-dashed border-sky-400" />
          PRISM +6h Forecast
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3.5 rounded-xs border border-emerald-400/50 bg-emerald-400/18" />
          +3h P10–P90 Band
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3.5 rounded-xs border border-sky-400/50 bg-sky-400/15" />
          +6h P10–P90 Band
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-amber-400 bg-amber-400/45" />
          NOAA Observed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-amber-500 bg-amber-500/25" />
          NOAA Est (Current Bin)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-slate-500 bg-slate-400/20" />
          NOAA SWPC Forecast
        </span>
      </div>

      <div className="mt-3 min-h-[240px] w-full flex-1">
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
                stroke="rgba(255, 255, 255, 0.07)"
                vertical={false}
              />
              <XAxis
                dataKey="ts"
                type="number"
                scale="time"
                domain={[domainMin, domainMax]}
                tickFormatter={formatAxisTick}
                tick={{ fill: "#64748b", fontSize: 10 }}
                axisLine={{ stroke: "rgba(255, 255, 255, 0.12)" }}
                tickLine={false}
                minTickGap={42}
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
              {nowTs != null && (
                <ReferenceLine
                  x={nowTs}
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
                type="monotone"
                dataKey="kp3hRange"
                stroke="none"
                fill="#34d399"
                fillOpacity={0.14}
                connectNulls
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="kp6hRange"
                stroke="none"
                fill="#38bdf8"
                fillOpacity={0.11}
                connectNulls
                isAnimationActive={false}
              />
              <Bar
                dataKey="noaaKp"
                barSize={12}
                radius={[3, 3, 0, 0]}
                isAnimationActive={false}
              >
                {merged.map((entry) => {
                  const style = getNoaaBarStyle(entry.noaaType);
                  return (
                    <Cell
                      key={entry.ts}
                      fill={style.fill}
                      stroke={style.stroke}
                      strokeWidth={1}
                    />
                  );
                })}
              </Bar>
              {has1h && (
                <Line
                  type="monotone"
                  dataKey="kp1h"
                  stroke="#c084fc"
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              )}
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
