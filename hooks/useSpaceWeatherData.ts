"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { API_BASE as CONFIGURED_API_BASE } from "@/lib/siteConfig";
import {
  AlertData,
  TelemetryData,
  HistoryPoint,
  ForecastData,
  FlareData,
  FlareDetailsData,
  KpComparisonData,
  SyncProgress,
  SystemStatus,
  PollIntervalSec,
  ScenarioMode,
} from "@/types";

export const API_BASE = CONFIGURED_API_BASE;
const SYNC_KEY_STORAGE = "prism_operator_sync_key";

function readSessionSyncKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(SYNC_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

function buildScenarioData(mode: Exclude<ScenarioMode, "live">): {
  alertData: AlertData;
  telemetry: TelemetryData;
  history: HistoryPoint[];
  forecast: ForecastData;
  flare: FlareData;
  kpComparison: KpComparisonData;
  flareDetails: FlareDetailsData;
} {
  const now = Date.now();
  const isSevere = mode === "severe";

  const history: HistoryPoint[] = Array.from({ length: 24 }, (_, idx) => {
    const t = new Date(now - (23 - idx) * 3600_000).toISOString();
    const wave = Math.sin(idx * 0.45);
    const ramp = idx > 14 ? (idx - 14) / 9 : 0;

    if (isSevere) {
      return {
        time_iso: t,
        flow_speed: Number((480 + ramp * 290 + wave * 24).toFixed(1)),
        bz_gse: Number((1.2 - ramp * 18.5 + wave * 1.9).toFixed(2)),
        bt: Number((8.4 + ramp * 16.2 + Math.abs(wave) * 1.8).toFixed(2)),
        p_dyn: Number((2.1 + ramp * 9.4 + Math.abs(wave) * 0.9).toFixed(2)),
      };
    }

    return {
      time_iso: t,
      flow_speed: Number((410 + ramp * 145 + wave * 18).toFixed(1)),
      bz_gse: Number((0.6 - ramp * 8.2 + wave * 1.4).toFixed(2)),
      bt: Number((6.2 + ramp * 6.5 + Math.abs(wave) * 1.1).toFixed(2)),
      p_dyn: Number((1.5 + ramp * 2.8 + Math.abs(wave) * 0.4).toFixed(2)),
    };
  });

  const latest = history[history.length - 1];

  const prism_3h = history.map((pt, idx) => {
    const ramp = idx > 12 ? (idx - 12) / 11 : 0;
    const base = isSevere ? 2.8 + ramp * 4.6 : 2.1 + ramp * 3.0;
    return {
      time_iso: pt.time_iso,
      kp_pred: Number(Math.min(9, Math.max(0, base + Math.sin(idx * 0.4) * 0.35)).toFixed(2)),
    };
  });

  const prism_6h = history.map((pt, idx) => {
    const ramp = idx > 11 ? (idx - 11) / 12 : 0;
    const base = isSevere ? 3.2 + ramp * 5.0 : 2.4 + ramp * 3.4;
    return {
      time_iso: pt.time_iso,
      kp_pred: Number(Math.min(9, Math.max(0, base + Math.cos(idx * 0.35) * 0.3)).toFixed(2)),
    };
  });

  // Scenario NOAA 3h bins cover [now - 20h, now + 6h] to match shifted target timestamps
  const anchorHour = Math.floor(now / 3600_000) * 3600_000;
  const noaaOffsets = [-18, -15, -12, -9, -6, -3, 0, 3, 6];
  const noaa_kp = noaaOffsets.map((offsetHr, idx) => {
    const targetMs = anchorHour + offsetHr * 3600_000;
    const refIdx = Math.min(prism_3h.length - 1, Math.max(0, idx * 3));
    const val = Math.max(0.33, prism_3h[refIdx].kp_pred - 0.35);
    return {
      time_iso: new Date(targetMs).toISOString(),
      kp: Number(val.toFixed(2)),
      observed: offsetHr < 0 ? "observed" : offsetHr === 0 ? "estimated" : "predicted",
      noaa_scale: val >= 7 ? "G3" : val >= 5 ? "G1" : null,
    };
  });

  if (isSevere) {
    const flare: FlareData = {
      timestamp: latest.time_iso,
      flare_probability: 0.784,
      cnn_vision_probability: 0.692,
      risk_level: "HIGH (X-Class Potential)",
      high_threshold: 0.555,
      mx_flares_24h: 3,
      mx_flares_72h: 7,
      bz_p995: 0.91,
      pil_shear_max: 0.96,
      goes_feed_status: "OK",
      model_version: "v2.5-hybrid-calibrated",
    };

    return {
      alertData: {
        time: latest.time_iso,
        storm_alert_fused: "SEVERE",
        alert_lead_category_3h: "SHORT_LEAD",
        lead_category_6h: "MEDIUM_LEAD",
      },
      telemetry: {
        time: latest.time_iso,
        flow_speed: latest.flow_speed,
        bz_gse: latest.bz_gse,
        p_dyn: latest.p_dyn,
        bt: latest.bt,
        proton_density: 16.4,
        by_gsm: -4.2,
      },
      history,
      forecast: { kp_3h: 7.4, kp_6h: 8.2 },
      flare,
      kpComparison: {
        prism_3h,
        prism_6h,
        noaa_kp,
        fused_alerts: [{ time_iso: latest.time_iso, storm_alert_fused: "SEVERE" }],
      },
      flareDetails: {
        ...flare,
        holdout_metrics: { roc_auc: 0.8097, tss: 0.5471 },
        physics: {
          euv_p99: 0.89,
          euv_p995: 0.94,
          bz_p995: 0.91,
          pil_max: 0.96,
          pil_p998: 0.92,
        },
        persistence: {
          mx_cnt_24h: 3,
          mx_cnt_72h: 7,
          x_cnt_72h: 2,
          decay_recency: 0.88,
          max_score_24h: 2.24,
        },
        contributions: {
          bz_p995: 0.74,
          euv_p995: 0.58,
          decay_recency: 0.52,
          mx_cnt_72h: 0.44,
          pil_sum_log: 0.36,
        },
        recent_events: [
          {
            begin_time: new Date(now - 2 * 3600_000).toISOString(),
            class_type: "X1.7",
            is_x: true,
            score: 2.23,
          },
          {
            begin_time: new Date(now - 9 * 3600_000).toISOString(),
            class_type: "M6.4",
            is_x: false,
            score: 1.81,
          },
          {
            begin_time: new Date(now - 19 * 3600_000).toISOString(),
            class_type: "M3.2",
            is_x: false,
            score: 1.51,
          },
        ],
      },
    };
  }

  const flare: FlareData = {
    timestamp: latest.time_iso,
    flare_probability: 0.428,
    cnn_vision_probability: 0.365,
    risk_level: "ELEVATED (M-Class Watch)",
    high_threshold: 0.555,
    mx_flares_24h: 1,
    mx_flares_72h: 3,
    bz_p995: 0.76,
    pil_shear_max: 0.84,
    goes_feed_status: "OK",
    model_version: "v2.5-hybrid-calibrated",
  };

  return {
    alertData: {
      time: latest.time_iso,
      storm_alert_fused: "WATCH",
      alert_lead_category_3h: "MEDIUM_LEAD",
      lead_category_6h: "SHORT_LEAD",
    },
    telemetry: {
      time: latest.time_iso,
      flow_speed: latest.flow_speed,
      bz_gse: latest.bz_gse,
      p_dyn: latest.p_dyn,
      bt: latest.bt,
      proton_density: 8.6,
      by_gsm: 2.1,
    },
    history,
    forecast: { kp_3h: 5.1, kp_6h: 5.8 },
    flare,
    kpComparison: {
      prism_3h,
      prism_6h,
      noaa_kp,
      fused_alerts: [{ time_iso: latest.time_iso, storm_alert_fused: "WATCH" }],
    },
    flareDetails: {
      ...flare,
      holdout_metrics: { roc_auc: 0.8097, tss: 0.5471 },
      physics: {
        euv_p99: 0.78,
        euv_p995: 0.83,
        bz_p995: 0.76,
        pil_max: 0.84,
        pil_p998: 0.81,
      },
      persistence: {
        mx_cnt_24h: 1,
        mx_cnt_72h: 3,
        x_cnt_72h: 0,
        decay_recency: 0.61,
        max_score_24h: 1.38,
      },
      contributions: {
        bz_p995: 0.34,
        decay_recency: 0.28,
        euv_p995: 0.22,
        mx_cnt_72h: 0.16,
        pil_sum_log: 0.14,
      },
      recent_events: [
        {
          begin_time: new Date(now - 7 * 3600_000).toISOString(),
          class_type: "M2.4",
          is_x: false,
          score: 1.38,
        },
        {
          begin_time: new Date(now - 38 * 3600_000).toISOString(),
          class_type: "M1.3",
          is_x: false,
          score: 1.11,
        },
      ],
    },
  };
}

export function useSpaceWeatherData() {
  const [alertData, setAlertData] = useState<AlertData | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [flare, setFlare] = useState<FlareData | null>(null);
  const [kpComparison, setKpComparison] = useState<KpComparisonData | null>(null);
  const [flareDetails, setFlareDetails] = useState<FlareDetailsData | null>(null);
  const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncAuthRequired, setSyncAuthRequired] = useState(false);
  const [syncToken, setSyncTokenState] = useState("");
  const [systemStatus, setSystemStatus] =
    useState<SystemStatus["status"]>("ready");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [imgVersion, setImgVersion] = useState<number>(() => Date.now());

  const [autoPoll, setAutoPoll] = useState(true);
  const [pollIntervalSec, setPollIntervalSec] = useState<PollIntervalSec>(60);
  const [scenarioMode, setScenarioMode] = useState<ScenarioMode>("live");
  const isMountedRef = useRef(true);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    const hydrateTimer = setTimeout(() => {
      const saved = readSessionSyncKey();
      if (saved && isMountedRef.current) {
        setSyncTokenState(saved);
      }
    }, 0);
    return () => {
      isMountedRef.current = false;
      clearTimeout(hydrateTimer);
      eventSourceRef.current?.close();
    };
  }, []);

  const fetchData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [
        alertRes,
        telemRes,
        histRes,
        forecastRes,
        flareRes,
        statusRes,
        compRes,
        detailsRes,
      ] = await Promise.all([
        fetch(`${API_BASE}/api/alerts`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/telemetry`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/history`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/forecast`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/flare`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/status`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/kp/comparison`, { cache: "no-store" }).catch(() => null),
        fetch(`${API_BASE}/api/flare/details`, { cache: "no-store" }).catch(() => null),
      ]);

      const [
        alertJson,
        telemJson,
        histJson,
        forecastJson,
        flareJson,
        statusJson,
        compJson,
        detailsJson,
      ] = await Promise.all([
        alertRes.json(),
        telemRes.json(),
        histRes.json(),
        forecastRes.json(),
        flareRes.json(),
        statusRes.json(),
        compRes && compRes.ok ? compRes.json() : Promise.resolve(null),
        detailsRes && detailsRes.ok ? detailsRes.json() : Promise.resolve(null),
      ]);

      if (!isMountedRef.current) return;

      setAlertData(alertJson.latest_alert ?? null);
      setTelemetry(telemJson.telemetry ?? null);
      setHistory(Array.isArray(histJson.history) ? histJson.history : []);
      setForecast(forecastJson ?? null);
      setFlare(flareJson ?? null);
      if (compJson) setKpComparison(compJson);
      if (detailsJson) setFlareDetails(detailsJson);
      setSystemStatus(statusJson?.status === "updating" ? "updating" : "ready");
      setError(null);
      setLastSynced(new Date());
      setImgVersion(Date.now());
    } catch (err) {
      if (!isMountedRef.current) return;
      console.error("Data synchronization error:", err);
      setSystemStatus("offline");
      const isLocal =
        API_BASE.includes("localhost") || API_BASE.includes("127.0.0.1");
      if (isLocal) {
        setError(
          `Unable to reach local Space Weather API (${API_BASE}). Start the backend with uvicorn api:app --reload.`
        );
      } else {
        const originHint =
          typeof window !== "undefined" ? window.location.origin : "this site";
        setError(
          `Unable to reach Space Weather API (${API_BASE}). Confirm Render is live and PRISM_ALLOWED_ORIGINS allows ${originHint}.`
        );
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const saveSyncToken = useCallback((token: string) => {
    const cleaned = token.trim();
    setSyncTokenState(cleaned);
    if (typeof window !== "undefined") {
      try {
        if (cleaned) {
          window.sessionStorage.setItem(SYNC_KEY_STORAGE, cleaned);
        } else {
          window.sessionStorage.removeItem(SYNC_KEY_STORAGE);
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
    if (cleaned) {
      setSyncNotice(null);
    }
  }, []);

  const triggerSync = useCallback(async (overrideToken?: string) => {
    if (scenarioMode !== "live") {
      setLastSynced(new Date());
      return;
    }
    setRefreshing(true);
    setSyncNotice(null);
    setSystemStatus("updating");
    setSyncProgress({
      running: true,
      status: "running",
      step: 0,
      total_steps: 10,
      current_step: "starting",
      error: null,
      last_completed_at: null,
    });

    try {
      const candidateToken = typeof overrideToken === "string" ? overrideToken : syncToken;
      const effectiveToken = candidateToken.trim();
      const headers: Record<string, string> = {};
      if (effectiveToken) {
        headers["X-API-Key"] = effectiveToken;
      }

      const syncRes = await fetch(`${API_BASE}/api/sync`, {
        method: "POST",
        headers,
      });

      if (!syncRes.ok) {
        const body = await syncRes.json().catch(() => null);
        const detail =
          body && typeof body.detail === "string" ? body.detail : null;

        if (syncRes.status === 401 || syncRes.status === 403) {
          setSyncAuthRequired(true);
          setSyncNotice(
            detail || "Operator sync token required to trigger live pipeline sync."
          );
        } else if (syncRes.status === 429) {
          setSyncNotice(
            detail || "Pipeline sync cooldown active. Retry in a moment."
          );
        } else {
          setSyncNotice(detail || `Sync request rejected (${syncRes.status}).`);
        }
        setSystemStatus("ready");
        setRefreshing(false);
        setSyncProgress(null);
        return;
      }

      setSyncAuthRequired(false);
      setSyncNotice(null);

      const syncBody = await syncRes.json().catch(() => null);
      const initialWorkerStatus =
        syncBody && typeof syncBody.ml_worker_status === "string"
          ? syncBody.ml_worker_status
          : null;

      eventSourceRef.current?.close();

      let workerRefreshScheduled = false;
      const scheduleWorkerRefresh = (statusValue?: string | null, errText?: string | null) => {
        if (statusValue === "missing_config") {
          setSyncNotice(
            "Fast telemetry synced (4 steps). Add PRISM_GH_REPO & PRISM_GH_DISPATCH_TOKEN on Render to auto-trigger the GitHub ML worker on Sync."
          );
        } else if (statusValue === "failed") {
          setSyncNotice(
            errText
              ? `Fast telemetry synced, but GitHub ML worker dispatch failed (${errText}).`
              : "Fast telemetry synced, but GitHub ML worker dispatch failed."
          );
        } else if (statusValue === "dispatched" || statusValue === "dispatching") {
          setSyncNotice(
            "Fast telemetry synced — GitHub Keras ML worker dispatched (~50s); refreshing forecasts automatically."
          );
          if (!workerRefreshScheduled) {
            workerRefreshScheduled = true;
            setTimeout(() => {
              if (isMountedRef.current) {
                void fetchData();
              }
            }, 55_000);
          }
        }
      };

      await new Promise<void>((resolve) => {
        if (typeof EventSource === "undefined") {
          scheduleWorkerRefresh(initialWorkerStatus, null);
          resolve();
          return;
        }

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          es.close();
          if (eventSourceRef.current === es) {
            eventSourceRef.current = null;
          }
          resolve();
        };

        const es = new EventSource(`${API_BASE}/api/sync/stream`);
        eventSourceRef.current = es;

        const fallbackTimer = setTimeout(finish, 95_000);

        es.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data) as SyncProgress;
            if (!isMountedRef.current) {
              clearTimeout(fallbackTimer);
              finish();
              return;
            }
            setSyncProgress(payload);
            if (!payload.running && (payload.status === "ready" || payload.status === "error")) {
              if (payload.status === "ready") {
                scheduleWorkerRefresh(
                  payload.ml_worker_status ?? initialWorkerStatus,
                  payload.ml_worker_error ?? null
                );
              }
              clearTimeout(fallbackTimer);
              finish();
            }
          } catch {
            // Ignore malformed chunk
          }
        };

        es.onerror = async () => {
          clearTimeout(fallbackTimer);
          es.close();
          if (eventSourceRef.current === es) {
            eventSourceRef.current = null;
          }
          // Fallback status polling if SSE stream closes early
          for (let i = 0; i < 30; i++) {
            await new Promise((r) => setTimeout(r, 2500));
            if (!isMountedRef.current) break;
            try {
              const res = await fetch(`${API_BASE}/api/status`, { cache: "no-store" });
              const json = await res.json();
              if (json?.status === "ready") break;
            } catch {
              break;
            }
          }
          finish();
        };
      });

      await fetchData(true);
      if (isMountedRef.current) {
        setSyncProgress(null);
      }
    } catch (err) {
      console.error("Manual sync failed:", err);
      if (isMountedRef.current) {
        setSystemStatus("offline");
        setRefreshing(false);
        setSyncProgress(null);
      }
    }
  }, [fetchData, scenarioMode, syncToken]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void fetchData(false);
    }, 0);

    if (!autoPoll || scenarioMode !== "live") {
      return () => clearTimeout(initialTimer);
    }

    const interval = setInterval(() => {
      void fetchData(false);
    }, pollIntervalSec * 1000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [fetchData, autoPoll, pollIntervalSec, scenarioMode]);

  const scenarioSnapshot = useMemo(() => {
    if (scenarioMode === "live") return null;
    return buildScenarioData(scenarioMode);
  }, [scenarioMode]);

  return {
    alertData: scenarioSnapshot ? scenarioSnapshot.alertData : alertData,
    telemetry: scenarioSnapshot ? scenarioSnapshot.telemetry : telemetry,
    history: scenarioSnapshot ? scenarioSnapshot.history : history,
    forecast: scenarioSnapshot ? scenarioSnapshot.forecast : forecast,
    flare: scenarioSnapshot ? scenarioSnapshot.flare : flare,
    kpComparison: scenarioSnapshot ? scenarioSnapshot.kpComparison : kpComparison,
    flareDetails: scenarioSnapshot ? scenarioSnapshot.flareDetails : flareDetails,
    syncProgress,
    syncNotice,
    dismissSyncNotice: () => setSyncNotice(null),
    syncAuthRequired,
    syncToken,
    setSyncToken: saveSyncToken,
    systemStatus: scenarioSnapshot ? "ready" : systemStatus,
    loading: scenarioSnapshot ? false : loading,
    refreshing,
    error: scenarioSnapshot ? null : error,
    lastSynced,
    imgVersion,
    autoPoll,
    setAutoPoll,
    pollIntervalSec,
    setPollIntervalSec,
    scenarioMode,
    setScenarioMode,
    refetch: () => triggerSync(),
    unlockAndSync: (token: string) => triggerSync(token),
  };
}
