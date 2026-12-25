import { ForecastData, SystemStatusResponse } from "@/types";
import { API_BASE } from "@/lib/siteConfig";

export interface PeakPredictedKpResult {
  value: number;
  horizonHours: number;
  windowHours: 6;
}

function finiteOrNull(val: unknown): number | null {
  if (val == null || val === "") return null;
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? n : null;
}

/**
 * Returns the peak predicted geomagnetic Kp across the next 6 hours.
 * Prefers backend `peak_kp_next_6h` + `peak_horizon_hours` (Kp v3.2),
 * and falls back cleanly to max across available finite `[kp_1h, kp_3h, kp_6h]`.
 */
export function getPeakPredictedKp(
  forecast: ForecastData | null | undefined
): PeakPredictedKpResult {
  if (!forecast) {
    return { value: 0, horizonHours: 3, windowHours: 6 };
  }

  const candidates: Array<{ h: number; v: number }> = [];
  const kp1 = finiteOrNull(forecast.kp_1h);
  const kp3 = finiteOrNull(forecast.kp_3h);
  const kp6 = finiteOrNull(forecast.kp_6h);
  if (kp1 != null) candidates.push({ h: 1, v: kp1 });
  if (kp3 != null) candidates.push({ h: 3, v: kp3 });
  if (kp6 != null) candidates.push({ h: 6, v: kp6 });

  const explicitPeak = finiteOrNull(forecast.peak_kp_next_6h);
  if (explicitPeak != null) {
    const explicitH = finiteOrNull(forecast.peak_horizon_hours);
    if (explicitH === 1 || explicitH === 3 || explicitH === 6) {
      return {
        value: explicitPeak,
        horizonHours: explicitH,
        windowHours: 6,
      };
    }
    const matched = candidates.find(
      (c) => Math.abs(c.v - explicitPeak) < 0.02
    );
    return {
      value: explicitPeak,
      horizonHours: matched ? matched.h : candidates[0]?.h ?? 3,
      windowHours: 6,
    };
  }

  if (candidates.length === 0) {
    return { value: 0, horizonHours: 3, windowHours: 6 };
  }

  // Earliest horizon wins exact ties for proactive storm awareness
  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].v > best.v) {
      best = candidates[i];
    }
  }
  return {
    value: best.v,
    horizonHours: best.h,
    windowHours: 6,
  };
}

/**
 * Resolves conformal quantile fields seamlessly across backend `q*` keys
 * (`kp_3h_q10`) and optional `p*` aliases (`kp_3h_p10`).
 */
export function getKpQuantile(
  forecast: ForecastData | null | undefined,
  horizon: 1 | 3 | 6,
  bound: "10" | "75" | "90"
): number | null {
  if (!forecast) return null;
  const f = forecast as unknown as Record<string, unknown>;
  const qVal = finiteOrNull(f[`kp_${horizon}h_q${bound}`]);
  if (qVal != null) return qVal;
  return finiteOrNull(f[`kp_${horizon}h_p${bound}`]);
}

export function getKpTailProb(
  forecast: ForecastData | null | undefined,
  horizon: 1 | 3 | 6,
  scale: "g1" | "g2" | "g3"
): number | null {
  if (!forecast) return null;
  const f = forecast as unknown as Record<string, unknown>;
  return finiteOrNull(f[`kp_${horizon}h_${scale}_prob`]);
}

export function resolveKpVersionLabel(
  rawVersion?: string | null,
  forecast?: ForecastData | null
): string {
  const token = String(rawVersion || "").trim().toLowerCase();
  if (token === "v3_2" || token.includes("v3_2") || token.includes("v3.2")) {
    return "Kp v3.2";
  }
  if (token === "v2_1" || token.includes("v2_1") || token.includes("v2.1")) {
    return "Kp v2.1";
  }
  if (token === "v1" || token === "kp_v1") {
    return "Kp v1";
  }

  // Fallback inference from forecast shape when /api/status lacks model_versions
  if (forecast) {
    if (
      finiteOrNull(forecast.kp_1h) != null ||
      finiteOrNull(forecast.peak_kp_next_6h) != null ||
      String(forecast.kp_3h_model_version || "").toLowerCase().includes("v3_2")
    ) {
      return "Kp v3.2";
    }
  }
  return "Kp v2.1";
}

export async function fetchApiStatus(): Promise<SystemStatusResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/api/status`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as SystemStatusResponse;
  } catch {
    return null;
  }
}
